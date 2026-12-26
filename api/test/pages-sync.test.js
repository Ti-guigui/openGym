// Ti Guigui FIT's account server on Cloudflare Pages (functions/api/[[path]].js): syncing the profile.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeServer } from './pages-helpers.mjs'

async function twoDevices() {
  const s = makeServer(), a = s.device(), b = s.device()
  await a.register('Léa')
  await b.login('Léa')
  return { s, a, b }
}
const workout = id => ({ id, start: 1, entries: [] })

test('data needs an account, and a new one is empty', async () => {
  const s = makeServer(), d = s.device()
  assert.equal((await d.get('/api/data')).status, 401)
  assert.equal((await d.get('/api/data/rev')).status, 401)
  assert.equal((await d.put('/api/data', { state: { workouts: [] } })).status, 401)
  await d.register('Léa')
  assert.deepEqual((await d.get('/api/data')).body, { state: null, rev: 0 })
})

test('what one device saves, the other reads; the workout in progress stays behind', async () => {
  const { a, b } = await twoDevices()
  const put = await a.put('/api/data', { state: { workouts: [workout('w1')], routines: [], active: { id: 'x' } }, baseRev: 0 })
  assert.equal(put.status, 200)
  const got = (await b.get('/api/data')).body
  assert.deepEqual(got.state.workouts.map(w => w.id), ['w1'])
  assert.equal(got.state.active, undefined)
  assert.deepEqual((await b.get('/api/data/rev')).body, { rev: got.rev, wid: put.body.wid })
})

test('a device that missed a write gets a 409 with the current profile, and nothing is lost', async () => {
  const { a, b } = await twoDevices()
  await a.put('/api/data', { state: { workouts: [workout('w1')] }, baseRev: 0 })
  const late = await b.put('/api/data', { state: { workouts: [workout('w2')] }, baseRev: 0 })
  assert.equal(late.status, 409)
  assert.deepEqual(late.body.state.workouts.map(w => w.id), ['w1'])
  const retry = await b.put('/api/data', { state: { ...late.body.state, workouts: [workout('w1'), workout('w2')] }, baseRev: late.body.rev })
  assert.equal(retry.status, 200)
  assert.deepEqual((await a.get('/api/data')).body.state.workouts.map(w => w.id).sort(), ['w1', 'w2'])
})

test('two writes sent together: one is saved, the other gets a 409', async () => {
  const { a, b } = await twoDevices()
  const base = async () => (await a.get('/api/data')).body.rev
  for (let round = 0; round < 2; round++) {
    const baseRev = await base()
    const all = await Promise.all([a, b].map((d, i) => d.put('/api/data', { state: { workouts: [workout(`r${round}-${i}`)] }, baseRev })))
    assert.deepEqual(all.map(r => r.status).sort(), [200, 409])
  }
})

test('one account never sees another one’s data', async () => {
  const s = makeServer(), a = s.device(), b = s.device()
  await a.register('Léa')
  await b.register('Tom')
  await a.put('/api/data', { state: { workouts: [workout('w1')] }, baseRev: 0 })
  assert.equal((await b.get('/api/data')).body.state, null)
})

test('an unusable or oversized profile is refused and the saved one kept', async () => {
  const { a } = await twoDevices()
  await a.put('/api/data', { state: { workouts: [workout('w1')] }, baseRev: 0 })
  const { rev } = (await a.get('/api/data')).body
  for (const state of [undefined, 'x', {}, [], { workouts: 'x' }]) assert.equal((await a.put('/api/data', { state, baseRev: rev })).status, 400)
  const big = await a.put('/api/data', { state: { workouts: [], notes: 'x'.repeat(1900000) }, baseRev: rev })
  assert.equal(big.status, 413)
  assert.equal((await a.get('/api/data')).body.rev, rev)
})
