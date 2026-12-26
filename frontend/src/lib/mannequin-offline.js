// The 3D animations arrive by group, on demand. In the app installed on the home screen, once one
// has been shown, the groups of the plan's other exercises are fetched too, so that a workout
// opened without a network still has its animations (the service worker keeps what it serves).
// A browser tab only ever loads what it shows; see media-prefetch.js for the same rule on 2D media.
import { anim3dOf } from './mannequin3d.js'
import { installedApp, prefetchAllowed } from './media-prefetch.js'

/** The 3D animations of the exercises in the plan and the active session, each once. */
export function planAnims(S, index) {
  const ids = [...(S?.routines || []).flatMap(r => r?.ex || []), ...(S?.active?.entries || [])].map(e => e?.id)
  return [...new Set(ids.map(id => anim3dOf(index[id])).filter(Boolean))]
}

/** Loads them one at a time; stops at the first failure or when the connection stops qualifying. */
export async function keepPlanAnims(S, index, load, allowed = () => installedApp() && prefetchAllowed()) {
  for (const anim of planAnims(S, index)) {
    if (!allowed()) return
    try { await load(anim) } catch { return }
  }
}
