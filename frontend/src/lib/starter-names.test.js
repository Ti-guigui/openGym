// @vitest-environment happy-dom
// A starter plan's routines are named in the language on screen when the plan is added.
import { afterEach, describe, expect, it } from 'vitest'
import { setLang } from './i18n.js'
import { STARTER_PLANS } from '../../../api/coach/core/starter-plans.js'
import { buildStarterPlan, routineName } from './starter.js'

afterEach(() => setLang('en'))

describe('starter routine names', () => {
  it('stay as the catalogue writes them in English', () => {
    for (const { routines } of Object.values(STARTER_PLANS)) {
      for (const [, name] of routines) expect(routineName(name)).toBe(name)
    }
  })

  it('are French in French, apart from 5×5', async () => {
    await setLang('fr')
    expect(buildStarterPlan('ppl').routines.map(r => r.name)).toEqual(['Séance poussée', 'Séance tirage', 'Séance jambes'])
    expect(buildStarterPlan('upper-lower').routines.map(r => r.name)).toEqual(['Haut du corps A', 'Bas du corps A', 'Haut du corps B', 'Bas du corps B'])
    for (const { routines } of Object.values(STARTER_PLANS)) {
      for (const [, name] of routines) if (!name.startsWith('5×5')) expect(routineName(name), name).not.toBe(name)
    }
  })

  it('leaves an unknown name alone', () => {
    expect(routineName('Monday A')).toBe('Monday A')
    expect(routineName('constructor')).toBe('constructor')
  })
})
