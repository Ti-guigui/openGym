// Drives functions/api/[[path]].js (Ti Guigui FIT's Cloudflare Pages server) without Cloudflare:
// D1 is SQLite, so an in-memory node:sqlite database with the real migrations stands in for it.
import fs from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { onRequest } from '../../functions/api/[[path]].js'

const MIGRATIONS = new URL('../../migrations/', import.meta.url)
export const ORIGIN = 'https://fit.test'
export const PASSWORD = 'une phrase assez longue'

function fakeD1(sqlite) {
  const statement = (sql, args = []) => ({
    bind: (...a) => statement(sql, a),
    first: async () => sqlite.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: sqlite.prepare(sql).all(...args) }),
    run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...args).changes) } })
  })
  return {
    prepare: sql => statement(sql),
    // All or nothing, as D1 does.
    batch: async list => {
      sqlite.exec('BEGIN')
      try {
        const out = []
        for (const s of list) out.push(await s.run())
        sqlite.exec('COMMIT')
        return out
      } catch (e) { sqlite.exec('ROLLBACK'); throw e }
    }
  }
}

/** A server with an empty database. `env` adds variables, `skip` leaves out a migration file. */
export function makeServer({ env = {}, skip = [] } = {}) {
  const sqlite = new DatabaseSync(':memory:')
  sqlite.exec('PRAGMA foreign_keys = ON')
  for (const f of fs.readdirSync(MIGRATIONS).filter(f => f.endsWith('.sql') && !skip.includes(f)).sort()) sqlite.exec(fs.readFileSync(new URL(f, MIGRATIONS), 'utf8'))
  const vars = { DB: fakeD1(sqlite), ...env }

  /** One device: keeps its cookie between calls, as a browser does. */
  function device({ ip = '203.0.113.1', cookie = '' } = {}) {
    const d = {
      cookie,
      async call(method, path, body, { origin = ORIGIN } = {}) {
        const headers = { 'CF-Connecting-IP': ip }
        if (d.cookie) headers.Cookie = d.cookie
        if (method !== 'GET' && origin) headers.Origin = origin
        const res = await onRequest({ env: vars, request: new Request(ORIGIN + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }) })
        const set = res.headers.get('Set-Cookie')
        if (set) d.cookie = /Max-Age=0/.test(set) ? '' : set.split(';')[0]
        return { status: res.status, body: await res.json(), headers: res.headers }
      },
      get: path => d.call('GET', path),
      post: (path, body = {}, opts) => d.call('POST', path, body, opts),
      put: (path, body) => d.call('PUT', path, body),
      register: (name, password = PASSWORD) => d.post('/api/register/password', { name, password }),
      login: (name, password = PASSWORD) => d.post('/api/login/password', { name, password })
    }
    return d
  }
  return { sqlite, env: vars, device }
}
