// Ti Guigui FIT's account server on Cloudflare Pages (functions/api/[[path]].js): accounts and sign-in.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeServer, PASSWORD } from './pages-helpers.mjs'

const NEXT = 'une autre phrase bien longue'

test('signing up opens a session and stores neither the password nor the session token', async () => {
  const s = makeServer(), d = s.device()
  const r = await d.register('  Léa ')
  assert.equal(r.status, 200)
  assert.equal(r.body.user.name, 'Léa')
  assert.equal(r.body.user.admin, false)
  for (const flag of ['HttpOnly', 'Secure', 'SameSite=Lax']) assert.match(r.headers.get('Set-Cookie'), new RegExp(flag))
  assert.equal((await d.get('/api/me')).body.user.id, r.body.user.id)
  assert.match(s.sqlite.prepare('SELECT pw FROM users').get().pw, /^pbkdf2\$/)
  assert.ok(!d.cookie.includes(s.sqlite.prepare('SELECT hash FROM sessions').get().hash))
})

test('a sign-up needs a free name and an acceptable password', async () => {
  const s = makeServer(), d = s.device()
  assert.equal((await d.register('  ')).body.code, 'missing')
  assert.equal((await d.register('Léa', 'court')).body.code, 'too-short')
  assert.equal((await d.register('Léa', 'x'.repeat(300))).body.code, 'too-long')
  assert.equal((await d.register('Léa')).status, 200)
  const again = await s.device().register('LÉA')
  assert.equal(again.status, 409)
  assert.equal(again.body.code, 'name-taken')
})

test('signing in works from another device; a wrong password and an unknown name read the same', async () => {
  const s = makeServer()
  await s.device().register('Léa')
  const d = s.device()
  const wrong = await d.login('Léa', 'pas le bon du tout'), unknown = await d.login('Personne')
  assert.equal(wrong.status, 401)
  assert.equal(unknown.status, 401)
  assert.deepEqual(wrong.body, unknown.body)
  assert.equal((await d.get('/api/me')).status, 401)
  assert.equal((await d.login('léa')).status, 200)
  assert.equal((await d.get('/api/me')).status, 200)
})

test('ten wrong passwords lock the account for a while, even for the right one', async () => {
  const s = makeServer(), d = s.device()
  await s.device().register('Léa')
  for (let i = 0; i < 10; i++) assert.equal((await d.login('Léa', 'pas le bon du tout')).status, 401)
  const r = await d.login('Léa')
  assert.equal(r.status, 429)
  assert.equal(r.body.code, 'locked')
  assert.ok(r.body.retryAfter > 0 && r.body.retryAfter <= 900)
  s.sqlite.exec('UPDATE users SET locked_until = 1')
  assert.equal((await d.login('Léa')).status, 200)
})

test('an expired or made-up session is refused', async () => {
  const s = makeServer(), d = s.device()
  await d.register('Léa')
  s.sqlite.exec('UPDATE sessions SET exp = 1')
  assert.equal((await d.get('/api/me')).status, 401)
  assert.equal((await s.device({ cookie: '__Host-tgf_session=' + 'a'.repeat(64) }).get('/api/me')).status, 401)
})

test('signing out ends this session; signing out everywhere ends them all', async () => {
  const s = makeServer(), a = s.device(), b = s.device()
  await a.register('Léa')
  await b.login('Léa')
  const old = s.device({ cookie: a.cookie })
  await a.post('/api/logout')
  assert.equal((await old.get('/api/me')).status, 401)
  assert.equal((await b.get('/api/me')).status, 200)
  const kept = s.device({ cookie: b.cookie })
  await b.post('/api/logout/all')
  assert.equal((await kept.get('/api/me')).status, 401)
})

test('changing the password needs the current one and signs the other devices out', async () => {
  const s = makeServer(), a = s.device(), b = s.device()
  await a.register('Léa')
  await b.login('Léa')
  assert.equal((await a.post('/api/account/password', { next: NEXT })).body.code, 'current-required')
  assert.equal((await a.post('/api/account/password', { current: 'pas le bon du tout', next: NEXT })).body.code, 'current-wrong')
  assert.equal((await a.post('/api/account/password', { current: PASSWORD, next: NEXT })).status, 200)
  assert.equal((await a.get('/api/me')).status, 200)
  assert.equal((await b.get('/api/me')).status, 401)
  assert.equal((await b.login('Léa')).status, 401)
  assert.equal((await b.login('Léa', NEXT)).status, 200)
})

test('only an admin lists accounts and hands out a reset code, which works once', async () => {
  const s = makeServer(), admin = s.device(), lea = s.device()
  await admin.register('Chef')
  const { user } = (await lea.register('Léa')).body
  assert.equal((await s.device().get('/api/admin/users')).status, 401)
  assert.equal((await lea.get('/api/admin/users')).status, 403)
  assert.equal((await lea.post('/api/admin/user/password-reset', { id: user.id })).status, 403)
  s.sqlite.exec("UPDATE users SET admin = 1 WHERE name = 'Chef'")
  const list = (await admin.get('/api/admin/users')).body.users
  assert.deepEqual(list.map(u => u.name).sort(), ['Chef', 'Léa'])
  assert.ok(!JSON.stringify(list).includes('pbkdf2'))
  const { code } = (await admin.post('/api/admin/user/password-reset', { id: user.id })).body
  const d = s.device()
  assert.equal((await d.post('/api/login/password-reset', { name: 'Léa', code: 'FAUX-CODE', next: NEXT })).body.code, 'reset-invalid')
  assert.equal((await d.post('/api/login/password-reset', { name: 'Léa', code, next: NEXT })).status, 200)
  assert.equal((await d.post('/api/login/password-reset', { name: 'Léa', code, next: NEXT })).status, 401)
  assert.equal((await lea.get('/api/me')).status, 401)
  assert.equal((await d.login('Léa', NEXT)).status, 200)
})

test('deleting the account asks for the name and the password, then leaves nothing', async () => {
  const s = makeServer(), d = s.device()
  await d.register('Léa')
  await d.put('/api/data', { state: { workouts: [] }, baseRev: 0 })
  assert.equal((await d.post('/api/account/delete', { name: 'Lea', current: PASSWORD })).body.code, 'confirm-name')
  assert.equal((await d.post('/api/account/delete', { name: 'Léa', current: 'pas le bon du tout' })).body.code, 'current-wrong')
  assert.equal((await d.post('/api/account/delete', { name: 'Léa', current: PASSWORD })).status, 200)
  for (const t of ['users', 'sessions', 'states']) assert.equal(s.sqlite.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n, 0, t)
})

test('a write from another site is refused, and an unknown route is a 404', async () => {
  const s = makeServer(), d = s.device()
  const body = { name: 'Léa', password: PASSWORD }
  assert.equal((await d.post('/api/register/password', body, { origin: 'https://evil.test' })).status, 403)
  assert.equal((await d.post('/api/register/password', body, { origin: null })).status, 403)
  assert.equal((await d.get('/api/nope')).status, 404)
})
