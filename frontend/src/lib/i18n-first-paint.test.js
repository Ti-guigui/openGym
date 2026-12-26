// @vitest-environment happy-dom
import { describe, it, expect, vi } from 'vitest'

// The French steps are 2 MB: the app's texts must not wait for them (App.jsx holds the first
// screen until the language is in).
const gate = vi.hoisted(() => { let open; const wait = new Promise(r => { open = r }); return { wait, open } })
vi.mock('../instr/fr.js', async () => { await gate.wait; return { default: { '0001': ['Étape'] } } })

describe('setLang', () => {
  it('shows the texts before the exercise steps have loaded, then adds the steps', async () => {
    const { setLang, getLang, t, instrFor } = await import('./i18n.js')
    const done = setLang('fr')
    await vi.waitFor(() => expect(getLang()).toBe('fr'), { timeout: 15000 })
    expect(t('Exercises')).toBe('Exercices')
    gate.open()
    await done
    expect(instrFor({ id: '0001' })).toEqual(['Étape'])
  }, 20000)
  it('keeps the language picked last when two load at once', async () => {
    const { setLang, getLang } = await import('./i18n.js')
    await Promise.all([setLang('de'), setLang('es')])
    expect(getLang()).toBe('es')
  }, 20000)
})
