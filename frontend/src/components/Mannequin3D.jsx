import { useEffect, useRef } from 'react'
import { useStore } from '../store/useStore.js'
import { EXIDX } from '../lib/exercises.js'
import { keepPlanAnims } from '../lib/mannequin-offline.js'

// The Atelier's 3D exercise player (public/mannequin/, scripts/sync-mannequin.mjs). It builds its
// own controls inside the <figure>, so React only hands it an empty host and never touches the
// inside. three.js and the bodies (~2.4 MB) load on the first 3D exercise only; the service worker
// keeps them for offline use like any other file it has fetched. The animations themselves come in
// groups, each loaded with the first exercise that needs it (scripts/mannequin-groups.mjs).
const base = () => new URL('mannequin/', document.baseURI).href
let player = null
function loadPlayer() {
  if (!player) {
    const css = document.createElement('link')
    css.rel = 'stylesheet'; css.href = base() + 'mannequin.css'
    document.head.append(css)
    player = import(/* @vite-ignore */ base() + 'lecteur.js')
    player.catch(() => { player = null })
  }
  return player
}

// In a build, mannequin/exercices.js is the on-demand loader; on the dev server it is the whole
// table, which has nothing left to load.
const loadAnim = anim => import(/* @vite-ignore */ base() + 'exercices.js').then(m => m.chargerAnimation?.(anim))

export default function Mannequin3D({ anim, label }) {
  const host = useRef(null)
  useEffect(() => {
    const fig = document.createElement('figure')
    fig.className = 'mq'
    fig.dataset.ex = anim
    const poster = document.createElement('img')    // what shows until (or without) WebGL
    poster.className = 'mq-poster'; poster.alt = label || ''; poster.decoding = 'async'
    poster.src = base() + 'affiches/' + anim + '.webp'
    fig.append(poster)
    host.current.append(fig)
    let alive = true
    Promise.all([loadPlayer(), loadAnim(anim)]).then(([m]) => {
      if (alive) m.brancher(fig)
      keepPlanAnims(useStore.getState().S, EXIDX, loadAnim)
    }).catch(() => {})
    return () => { alive = false; fig.remove() }
  }, [anim, label])
  return <div ref={host} className="mq-host" />
}
