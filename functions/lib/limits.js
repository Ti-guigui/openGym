// Ti Guigui FIT on Cloudflare Pages: daily counters in D1 (table limits, migrations/0004_limites.sql)
// that cap new accounts and the AI coach's total use. Days are UTC, like the coach's own count.
// Tests: api/test/pages-limits.test.js.

const DAY_MS = 86400000

export const SIGNUPS_PER_ADDRESS = 5
export const SIGNUPS_PER_DAY = 50
export const AI_PER_DAY = 100

/** A whole number from 1 to 100000 out of an environment variable, else the default. */
export const capOf = (v, fallback) => {
  const n = Math.round(Number(v))
  return n >= 1 && n <= 100000 ? n : fallback
}

export const dayOf = now => new Date(now).toISOString().slice(0, 10)
const endOfDay = now => (Math.floor(now / DAY_MS) + 1) * DAY_MS
/** Seconds until the counters start again. */
export const secondsLeft = now => Math.max(1, Math.ceil((endOfDay(now) - now) / 1000))

/**
 * What one visitor is counted as: the IPv4 address, or the /64 of an IPv6 one (what one household is
 * given, so a fresh address in it is not a fresh start). '' without an address (local dev).
 */
export function addressOf(ip) {
  const raw = String(ip || '').trim().toLowerCase()
  if (!raw.includes(':')) return raw
  const [head, tail] = raw.split('::')
  const left = head ? head.split(':') : []
  if (tail !== undefined) {
    const right = tail ? tail.split(':') : []
    while (left.length + right.length < 8) left.push('0')
    left.push(...right)
  }
  return left.slice(0, 4).map(g => g.replace(/^0+(?=.)/, '')).join(':') + '::/64'
}

// The migration is applied by hand, so the code can be live before the table is. Then these limits
// are off rather than every sign-up and question failing.
async function orOff(run, off) {
  try { return await run() } catch (e) {
    if (!/no such table/i.test(String(e?.message || e))) throw e
    console.log('limits off: apply migrations/0004_limites.sql')
    return off
  }
}

/** Count one more for `key` today. False, and nothing counted, when `cap` is already reached. */
export const take = (db, key, cap, now = Date.now()) => orOff(async () => {
  // One statement, so requests sent together cannot all pass on the same count.
  const r = await db.prepare('INSERT INTO limits (key, n, exp) VALUES (?, 1, ?) ON CONFLICT (key) DO UPDATE SET n = n + 1 WHERE n < ?')
    .bind(`${key}|${dayOf(now)}`, endOfDay(now), cap).run()
  return r.meta.changes > 0
}, true)

/** Take one back: what it was counted for did not happen. */
export const giveBack = (db, key, now = Date.now()) => orOff(() =>
  db.prepare('UPDATE limits SET n = n - 1 WHERE key = ? AND n > 0').bind(`${key}|${dayOf(now)}`).run(), null)

/** How many are counted for `key` today. */
export const taken = (db, key, now = Date.now()) => orOff(async () =>
  (await db.prepare('SELECT n FROM limits WHERE key = ?').bind(`${key}|${dayOf(now)}`).first())?.n || 0, 0)

/** Drop the counters of past days. */
export const sweep = (db, now = Date.now()) => orOff(() =>
  db.prepare('DELETE FROM limits WHERE exp <= ?').bind(now).run(), null)
