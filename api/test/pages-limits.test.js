// Ti Guigui FIT's account server on Cloudflare Pages: the limits on sign-ups and on the AI coach
// (functions/lib/limits.js).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeServer } from './pages-helpers.mjs'
import { addressOf, capOf, secondsLeft, take, taken, SIGNUPS_PER_ADDRESS, AI_PER_DAY } from '../../functions/lib/limits.js'

const ask = d => d.post('/api/ai/chat', { messages: [{ role: 'user', content: 'Salut' }], context: '' })
const model = (run = async () => ({ response: 'Bonjour' })) => ({ run })
const NOON = Date.UTC(2026, 11, 26, 12)

test('an IPv6 visitor is counted by /64, however the address is written', () => {
  assert.equal(addressOf('203.0.113.1'), '203.0.113.1')
  assert.equal(addressOf('2001:db8:1:2:3:4:5:6'), '2001:db8:1:2::/64')
  assert.equal(addressOf('2001:0DB8:1:2::9'), '2001:db8:1:2::/64')
  assert.equal(addressOf('2001:db8::1'), '2001:db8:0:0::/64')
  assert.equal(addressOf(null), '')
})

test('a setting that is not a usable number falls back to the default', () => {
  assert.equal(capOf('7', 5), 7)
  for (const v of [undefined, '', '0', '-3', 'abc', '1e9']) assert.equal(capOf(v, 5), 5)
})

test('counters start again the next day', async () => {
  const { env } = makeServer()
  assert.equal(secondsLeft(NOON), 12 * 3600)
  assert.equal(await take(env.DB, 'k', 1, NOON), true)
  assert.equal(await take(env.DB, 'k', 1, NOON), false)
  assert.equal(await taken(env.DB, 'k', NOON), 1)
  assert.equal(await take(env.DB, 'k', 1, NOON + 86400000), true)
})

test('one address opens a few accounts a day, then waits; others and existing accounts do not', async () => {
  const s = makeServer()
  for (let i = 0; i < SIGNUPS_PER_ADDRESS; i++) assert.equal((await s.device().register('compte ' + i)).status, 200)
  const r = await s.device().register('un de trop')
  assert.equal(r.status, 429)
  assert.equal(r.body.code, 'signup-limit')
  assert.ok(r.body.retryAfter > 0 && r.body.retryAfter <= 86400)
  assert.equal(r.headers.get('Retry-After'), String(r.body.retryAfter))
  assert.equal((await s.device({ ip: '198.51.100.7' }).register('ailleurs')).status, 200)
  const old = s.device()
  assert.equal((await old.login('compte 0')).status, 200)
  assert.equal((await old.put('/api/data', { state: { workouts: [] }, baseRev: 0 })).status, 200)
})

test('refused sign-ups do not count, and the address is never stored', async () => {
  const s = makeServer({ env: { SIGNUPS_PER_ADDRESS: '2' } })
  await s.device().register('Léa')
  for (let i = 0; i < 5; i++) {
    assert.equal((await s.device().register('Léa')).status, 409)
    assert.equal((await s.device().register('Tom', 'court')).status, 400)
  }
  assert.equal((await s.device().register('Tom')).status, 200)
  assert.ok(!JSON.stringify(s.sqlite.prepare('SELECT * FROM limits').all()).includes('203.0.113.1'))
})

test('the whole app has a sign-up limit too, and requests sent together cannot pass it', async () => {
  const s = makeServer({ env: { SIGNUPS_PER_DAY: '3' } })
  const all = await Promise.all(Array.from({ length: 8 }, (_, i) => s.device({ ip: '198.51.100.' + i }).register('compte ' + i)))
  assert.equal(all.filter(r => r.status === 200).length, 3)
  assert.equal(all.filter(r => r.status === 429).length, 5)
  // A sign-up the app's limit refused gives its address the count back.
  assert.equal(s.sqlite.prepare("SELECT COALESCE(SUM(n), 0) AS n FROM limits WHERE key LIKE 'signup|%|%'").get().n, 3)
})

test('the counters of past days are dropped at the next sign-up', async () => {
  const s = makeServer()
  await s.device().register('Léa')
  s.sqlite.exec("INSERT INTO limits (key, n, exp) VALUES ('old', 1, 1)")
  await s.device().register('Tom')
  assert.equal(s.sqlite.prepare("SELECT COUNT(*) AS n FROM limits WHERE key = 'old'").get().n, 0)
})

test('the coach needs an account', async () => {
  const s = makeServer({ env: { AI: model() } })
  assert.equal((await ask(s.device())).status, 401)
  assert.deepEqual((await s.device().get('/api/ai/status')).body, { available: true, provider: 'workers', signedIn: false, cap: 20, left: 0 })
})

test('questions sent together cannot pass the person’s daily limit', async () => {
  let calls = 0
  const s = makeServer({ env: { AI_DAILY: '3', AI: model(async () => { calls++; await new Promise(r => setTimeout(r, 5)); return { response: 'Bonjour' } }) } })
  const d = s.device()
  await d.register('Léa')
  const all = await Promise.all(Array.from({ length: 8 }, () => ask(d)))
  assert.equal(calls, 3)
  assert.deepEqual(all.filter(r => r.status === 200).map(r => r.body.left).sort(), [0, 1, 2])
  assert.ok(all.filter(r => r.status !== 200).every(r => r.status === 429 && r.body.code === 'limit'))
  assert.equal((await d.get('/api/ai/status')).body.left, 0)
})

test('the app’s daily total stops the coach for everyone, without using up anyone’s own count', async () => {
  const s = makeServer({ env: { AI_DAILY_TOTAL: '2', AI: model() } }), a = s.device(), b = s.device()
  await a.register('Léa')
  const { user } = (await b.register('Tom')).body
  assert.equal((await ask(a)).status, 200)
  assert.equal((await a.get('/api/ai/status')).body.left, 1)
  assert.equal((await ask(a)).status, 200)
  assert.equal((await ask(b)).body.code, 'limit')
  assert.equal(s.sqlite.prepare('SELECT n FROM ai_usage WHERE uid = ?').get(user.id).n, 0)
  assert.equal((await b.get('/api/ai/status')).body.left, 0)
})

test('a question the model could not take is given back', async () => {
  const s = makeServer({ env: { AI: model(async () => { throw new Error('down') }) } }), d = s.device()
  await d.register('Léa')
  assert.equal((await ask(d)).status, 502)
  assert.equal((await d.get('/api/ai/status')).body.left, 20)
  assert.equal(await taken(s.env.DB, 'ai'), 0)
})

test('Claude as the coach: an answer counts, a refusal by the service does not', async t => {
  const s = makeServer({ env: { AI_PROVIDER: 'anthropic', ANTHROPIC_API_KEY: 'k' } }), d = s.device()
  await d.register('Léa')
  let answer
  t.mock.method(globalThis, 'fetch', async () => answer())
  answer = () => { throw new Error('network') }
  assert.equal((await ask(d)).body.code, 'unreachable')
  answer = () => Response.json({ error: { type: 'overloaded_error' } }, { status: 529 })
  assert.equal((await ask(d)).body.code, 'busy')
  assert.equal((await d.get('/api/ai/status')).body.left, 20)
  answer = () => Response.json({ content: [{ type: 'text', text: 'Bonjour' }] })
  assert.deepEqual((await ask(d)).body, { text: 'Bonjour', truncated: false, left: 19 })
})

test('before the migration is applied, sign-ups and the coach still work', async () => {
  const s = makeServer({ env: { AI: model() }, skip: ['0004_limites.sql'] }), d = s.device()
  assert.equal((await d.register('Léa')).status, 200)
  assert.equal((await ask(d)).status, 200)
  assert.equal((await d.get('/api/ai/status')).body.left, 19)
  assert.ok(AI_PER_DAY >= 20)
})
