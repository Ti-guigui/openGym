#!/usr/bin/env node
// Counts the files of a built app before it goes to Cloudflare Pages, whose free plan takes at
// most 20,000 per site (https://developers.cloudflare.com/pages/platform/limits/):
//
//   node scripts/check-pages-files.mjs frontend/dist
//
// Close to the limit it warns; past it, it exits with an error, before a deploy that would fail.
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

export const MAX_FILES = 20000
export const WARN_FILES = 19000

export function countFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true })
    .reduce((n, e) => n + (e.isDirectory() ? countFiles(path.join(dir, e.name)) : 1), 0)
}

export const verdict = n => (n > MAX_FILES ? 'over' : n >= WARN_FILES ? 'near' : 'ok')

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const dir = path.resolve(process.argv[2] || 'frontend/dist')
  if (!fs.existsSync(dir)) { console.error('no built app in ' + dir); process.exit(1) }
  const n = countFiles(dir)
  const said = `${n} files, Cloudflare Pages (free) takes ${MAX_FILES}`
  const v = verdict(n)
  if (v === 'over') { console.error(`ERROR: ${said}. Do not publish: remove ${n - MAX_FILES} files first.`); process.exit(1) }
  if (v === 'near') console.warn(`WARNING: ${said}. Only ${MAX_FILES - n} left.`)
  else console.log(`ok: ${said}, ${MAX_FILES - n} left`)
}
