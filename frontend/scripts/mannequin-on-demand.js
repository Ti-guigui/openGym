// Takes the place of mannequin/exercices.js in a build (scripts/mannequin-groups.mjs writes it).
// Same export, but the table starts empty: chargerAnimation(id) fetches the one group that holds
// the animation and adds it. The player (lecteur.js) reads EXERCICES[id] as it always did, so an
// animation has to be loaded before its figure is given to brancher().
export const EXERCICES = {}

const files = new Map()
const get = name => {
  if (!files.has(name)) {
    const wait = fetch(new URL('animations/' + name + '.json', import.meta.url)).then(res => {
      if (!res.ok) throw new Error('mannequin: ' + name + ' ' + res.status)
      return res.json()
    })
    // A failed download is not kept: the next exercise opened tries again.
    wait.catch(() => files.delete(name))
    files.set(name, wait)
  }
  return files.get(name)
}

export async function chargerAnimation(id) {
  if (EXERCICES[id]) return
  const index = await get('index')
  const group = Object.keys(index).find(g => index[g].includes(id))
  if (!group) throw new Error('mannequin: no animation ' + id)
  Object.assign(EXERCICES, await get(group))
}
