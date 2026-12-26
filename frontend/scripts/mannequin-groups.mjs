// Splits the 3D player's animation table (public/mannequin/exercices.js, several MB) into small
// groups a build serves on demand. public/mannequin/ stays a plain copy of the Atelier's files
// (scripts/sync-mannequin.mjs), nothing generated is committed, and the split is redone on every
// build, so it can never lag behind the animations.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const GROUP_SIZE = 40
const LOADER = fileURLToPath(new URL('./mannequin-on-demand.js', import.meta.url))
// What the split replaces: the corrections in all but the first are already applied to the table once
// exercices.js has run.
export const SOURCES = ['exercices.js', 'recalage.js', 'ecarts.js', 'arcs.js', 'cadrages.js']

const slug = s => String(s || 'autres').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')

// The woman's key frames are often the man's: the player falls back to those when they are absent.
const withoutRepeat = o => {
  if (!o?.clesFemme || JSON.stringify(o.clesFemme) !== JSON.stringify(o.cles)) return o
  const { clesFemme, ...rest } = o
  return rest
}
const slim = ex => {
  const out = withoutRepeat(ex)
  return ex.erreur ? { ...out, erreur: withoutRepeat(ex.erreur) } : out
}

/** { group name: { id: animation } }: by main muscle, then in id order so that variants of one
 *  movement (curl-…, squat-…) sit together, GROUP_SIZE at a time. */
export function groupAnimations(exercices, size = GROUP_SIZE) {
  const byMuscle = {}
  for (const id of Object.keys(exercices).sort()) (byMuscle[slug(exercices[id].muscles?.p?.[0])] ??= []).push(id)
  const groups = {}
  for (const [muscle, ids] of Object.entries(byMuscle)) {
    for (let i = 0; i < ids.length; i += size) {
      groups[`${muscle}-${i / size + 1}`] = Object.fromEntries(ids.slice(i, i + size).map(id => [id, slim(exercices[id])]))
    }
  }
  return groups
}

// Positions are in cm and angles in degrees: four decimals are far below anything visible.
const round = (_, v) => typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v

/** Rewrites the copied player in `dir` (a build's mannequin/ folder) to load its animations by group. */
export async function splitMannequin(dir) {
  const { EXERCICES } = await import(/* @vite-ignore */ pathToFileURL(path.join(dir, 'exercices.js')).href)
  const groups = groupAnimations(EXERCICES)
  const out = path.join(dir, 'animations')
  fs.rmSync(out, { recursive: true, force: true })
  fs.mkdirSync(out)
  for (const [name, animations] of Object.entries(groups)) fs.writeFileSync(path.join(out, name + '.json'), JSON.stringify(animations, round))
  fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify(Object.fromEntries(Object.entries(groups).map(([name, a]) => [name, Object.keys(a)]))))
  for (const f of SOURCES) fs.rmSync(path.join(dir, f), { force: true })
  fs.copyFileSync(LOADER, path.join(dir, 'exercices.js'))
}
