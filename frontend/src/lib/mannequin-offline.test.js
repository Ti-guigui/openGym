import { describe, expect, it, vi } from 'vitest'
import { keepPlanAnims, planAnims } from './mannequin-offline.js'
import { ANIM_3D } from './mannequin3d.js'

const [a, b] = Object.keys(ANIM_3D).filter((id, i, all) => all.findIndex(x => ANIM_3D[x] === ANIM_3D[id]) === i)
const index = { [a]: { id: a }, [b]: { id: b }, own: { id: 'own', custom: true } }
const S = { routines: [{ ex: [{ id: a }, { id: 'own' }, { id: a }] }, {}], active: { entries: [{ id: b }, { id: 'gone' }] } }

describe("the plan's 3D animations offline", () => {
  it('lists the plan and the active session once each, without custom or unknown exercises', () => {
    expect(planAnims(S, index)).toEqual([ANIM_3D[a], ANIM_3D[b]])
    expect(planAnims(undefined, index)).toEqual([])
  })
  it('loads nothing when not allowed (a browser tab, metered data)', async () => {
    const load = vi.fn()
    await keepPlanAnims(S, index, load, () => false)
    expect(load).not.toHaveBeenCalled()
  })
  it('loads each one, and stops at the first failure', async () => {
    const load = vi.fn(async () => {})
    await keepPlanAnims(S, index, load, () => true)
    expect(load.mock.calls.flat()).toEqual([ANIM_3D[a], ANIM_3D[b]])
    const down = vi.fn(async () => { throw new Error('offline') })
    await keepPlanAnims(S, index, down, () => true)
    expect(down).toHaveBeenCalledTimes(1)
  })
})
