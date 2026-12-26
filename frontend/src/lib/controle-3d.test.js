import { describe, expect, it } from 'vitest'
import { DOUTEUX, avisDe, lireAvis, listeControle, noter, texteACorriger } from './controle-3d.js'
import { EXIDX } from './exercises.js'
import { anim3dOf } from './mannequin3d.js'

const a = EXIDX['9066'], b = EXIDX['5984'], d = EXIDX[DOUTEUX[0]]
const exs = [a, b, d]

describe('contrôle des animations 3D', () => {
  it('garde un avis, et l’oublie quand on l’enlève', () => {
    const x = noter({}, a, 'bon')
    expect(avisDe(x, a)).toBe('bon')
    expect(avisDe(noter(x, a, null), a)).toBe(null)
  })
  it('redemande un avis quand l’exercice a changé d’animation', () => {
    expect(avisDe({ [a.id]: { v: 'bon', a: 'une-ancienne' } }, a)).toBe(null)
    expect(avisDe({ [a.id]: { v: 'corriger', a: 'une-ancienne' } }, a)).toBe('corriger')
  })
  it('montre d’abord les fiches douteuses, sans celles déjà vues', () => {
    expect(listeControle(exs, {}).map(e => e.id)).toEqual([d.id, a.id, b.id])
    expect(listeControle(exs, noter({}, d, 'bon')).map(e => e.id)).toEqual([a.id, b.id])
    expect(listeControle(exs, noter({}, b, 'corriger'), { filtre: 'corriger' })).toEqual([b])
  })
  it('écrit la liste à corriger avec les remarques', () => {
    expect(texteACorriger(exs, noter({}, a, 'corriger', ' tête coupée ')))
      .toBe(`Animations 3D à corriger (1) :\n- ${a.id} ${a.n} [${anim3dOf(a)}] : tête coupée`)
    expect(texteACorriger(exs, {})).toBe('')
  })
  it('ignore un stockage illisible', () => {
    expect(lireAvis('{')).toEqual({})
    expect(lireAvis('{"1":{"v":"x"},"2":{"v":"bon"}}')).toEqual({ 2: { v: 'bon' } })
  })
  it('ne cite que des exercices animés', () => {
    expect(DOUTEUX.filter(id => !anim3dOf(EXIDX[id]))).toEqual([])
  })
})
