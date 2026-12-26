import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { countFiles, verdict, MAX_FILES, WARN_FILES } from '../../../scripts/check-pages-files.mjs'

it('counts the files of a build, folders included but not counted', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pages-files-'))
  try {
    mkdirSync(join(dir, 'a/b'), { recursive: true })
    for (const f of ['index.html', 'a/1.js', 'a/b/2.js']) writeFileSync(join(dir, f), '')
    expect(countFiles(dir)).toBe(3)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

it('takes the limit itself, warns before it and refuses past it', () => {
  expect(verdict(WARN_FILES - 1)).toBe('ok')
  expect(verdict(WARN_FILES)).toBe('near')
  expect(verdict(MAX_FILES)).toBe('near')
  expect(verdict(MAX_FILES + 1)).toBe('over')
})
