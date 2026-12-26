import { anim3dOf } from './mannequin3d.js'
import { normalizeStr } from './exercises.js'

// Ti Guigui FIT : le contrôle à l'œil des animations 3D (views/Controle3D.jsx). Chaque avis est
// gardé sur l'appareil : { [exercice]: { v: 'bon' | 'corriger', a: animation vue, n: remarque } }.
// Un exercice relié depuis à une autre animation redevient à contrôler.
export const CLE = 'mq:controle'

// Fiches dont le texte laisse un doute sur le mouvement ou l'appareil : à regarder en premier.
export const DOUTEUX = ['3637', '10729', '5990', '2331', '1856', '2276', '2314', '1960', '4812', '4386', '5516', '2463', '1164',
  '5965', '5986', '5974', '0628', '0565', '11283', '2286', '6601', '6768', '4557', '12018', '5147', '2745']

export function lireAvis(brut) {
  let o
  try { o = JSON.parse(brut || '{}') } catch { return {} }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return {}
  return Object.fromEntries(Object.entries(o).filter(([, x]) => x && (x.v === 'bon' || x.v === 'corriger')))
}

export const avisDe = (avis, ex) => {
  const x = avis[ex.id]
  return !x || (x.v === 'bon' && x.a !== anim3dOf(ex)) ? null : x.v
}

export function noter(avis, ex, v, n = '') {
  const suite = { ...avis }
  if (v) suite[ex.id] = { v, a: anim3dOf(ex), ...(n.trim() ? { n: n.trim() } : {}) }
  else delete suite[ex.id]
  return suite
}

// filtre : 'reste' (sans avis, les douteux d'abord), 'douteux', 'corriger' ou 'bon'
export function listeControle(exs, avis, { filtre = 'reste', bp = '', q = '', nom = e => e.n } = {}) {
  const mots = normalizeStr(q).split(/\s+/).filter(Boolean)
  const l = exs.filter(e => anim3dOf(e) && (!bp || e.bp === bp) && (filtre === 'douteux' ? DOUTEUX.includes(e.id)
    : filtre === 'reste' ? !avisDe(avis, e) : avisDe(avis, e) === filtre)
    && (!mots.length || mots.every(m => normalizeStr(nom(e) + ' ' + e.n + ' ' + e.id).includes(m))))
  if (filtre !== 'reste') return l
  const rang = new Map(DOUTEUX.map((id, i) => [id, i]))
  return [...l].sort((a, b) => (rang.get(a.id) ?? 1e6) - (rang.get(b.id) ?? 1e6))
}

// Le texte à coller dans la conversation avec Claude.
export function texteACorriger(exs, avis, nom = e => e.n) {
  const l = exs.filter(e => avisDe(avis, e) === 'corriger')
  return l.length ? 'Animations 3D à corriger (' + l.length + ') :\n' + l.map(e => `- ${e.id} ${nom(e)} [${avis[e.id].a}]${avis[e.id].n ? ' : ' + avis[e.id].n : ''}`).join('\n') : ''
}
