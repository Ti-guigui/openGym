import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterEach, beforeAll, afterAll, describe, expect, it, vi } from 'vitest'
import { groupAnimations, splitMannequin } from './mannequin-groups.mjs'

const source = new URL('../public/mannequin/', import.meta.url)
let tmp, dir, whole

beforeAll(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mannequin-'))
  dir = path.join(tmp, 'mannequin')
  fs.mkdirSync(dir)
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}')
  for (const f of ['exercices.js', 'recalage.js', 'ecarts.js']) fs.copyFileSync(new URL(f, source), path.join(dir, f))
  whole = (await import(/* @vite-ignore */ new URL('exercices.js', source).href)).EXERCICES
  await splitMannequin(dir)
}, 60000)
afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }))
afterEach(() => vi.unstubAllGlobals())

const read = name => JSON.parse(fs.readFileSync(path.join(dir, 'animations', name + '.json'), 'utf8'))

// Same shape and texts, numbers within the rounding; undefined and absent mean the same.
function differs(a, b, at = '') {
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) > 1e-4 ? at : null
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return a === b ? null : at
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const d = differs(a[k], b[k], at + '.' + k)
    if (d) return d
  }
  return null
}
// What the player shows for each body: the woman's key frames, or the man's without them.
const played = ex => {
  const both = o => o && { ...o, clesFemme: o.clesFemme || o.cles }
  return { ...both(ex), erreur: both(ex.erreur) }
}

// The loader as the browser runs it, a fresh module each time, with fetch reading the split files.
let n = 0
async function loader({ fail = () => false } = {}) {
  const asked = []
  vi.stubGlobal('fetch', async url => {
    const name = path.basename(new URL(url).pathname, '.json')
    asked.push(name)
    return fail(name) ? { ok: false, status: 503 } : { ok: true, json: async () => read(name) }
  })
  const m = await import(/* @vite-ignore */ pathToFileURL(path.join(dir, 'exercices.js')).href + '?' + ++n)
  return { ...m, asked }
}

describe('3D animations by group', () => {
  it('keeps every animation, each in one group, as the player would show it', () => {
    const index = read('index')
    const ids = Object.values(index).flat()
    expect(ids.slice().sort()).toEqual(Object.keys(whole).sort())
    for (const [group, list] of Object.entries(index)) {
      const animations = read(group)
      expect(Object.keys(animations)).toEqual(list)
      for (const id of list) expect(differs(played(whole[id]), played(animations[id]), id)).toBe(null)
    }
  }, 60000)

  it('removes the full table from the build', () => {
    expect(fs.existsSync(path.join(dir, 'recalage.js'))).toBe(false)
    expect(fs.existsSync(path.join(dir, 'ecarts.js'))).toBe(false)
    expect(fs.statSync(path.join(dir, 'exercices.js')).size).toBeLessThan(5000)
  })

  it('loads the index and one group for the first animation, nothing for the next of that group', async () => {
    const { EXERCICES, chargerAnimation, asked } = await loader()
    const [group, ids] = Object.entries(read('index')).find(([, list]) => list.includes('squat'))
    await chargerAnimation('squat')
    expect(asked).toEqual(['index', group])
    expect(Object.keys(EXERCICES)).toEqual(ids)
    await chargerAnimation(ids.find(id => id !== 'squat'))
    expect(asked).toHaveLength(2)
  })

  it('tries again after a failed download, and refuses an unknown animation', async () => {
    let down = true
    const { EXERCICES, chargerAnimation } = await loader({ fail: () => down })
    await expect(chargerAnimation('squat')).rejects.toThrow()
    down = false
    await chargerAnimation('squat')
    expect(EXERCICES.squat).toBeTruthy()
    await expect(chargerAnimation('nope')).rejects.toThrow('nope')
  })

  it('groups by main muscle, in id order, with a name for animations that have none', () => {
    const cles = [{ t: 0 }]
    const groups = groupAnimations({
      b: { muscles: { p: ['fléchisseurs de hanche'] }, cles, clesFemme: [{ t: 0 }] },
      c: { muscles: { p: [] }, cles },
      a: { muscles: { p: ['fléchisseurs de hanche'] }, cles, clesFemme: [{ t: 0.5 }] },
    }, 1)
    expect(Object.keys(groups)).toEqual(['flechisseurs-de-hanche-1', 'flechisseurs-de-hanche-2', 'autres-1'])
    expect(groups['flechisseurs-de-hanche-1'].a.clesFemme).toEqual([{ t: 0.5 }])
    expect(groups['flechisseurs-de-hanche-2'].b.clesFemme).toBeUndefined()
  })
})
