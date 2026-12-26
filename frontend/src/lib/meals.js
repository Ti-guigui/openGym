// The food diary (Ti Guigui FIT, components/FoodDiary.jsx): what was eaten, one entry per meal, and
// what is left of the day's target (lib/nutrition.js dailyTarget). Pure helpers.
//
//   S.meals = { '<id>': { d: '2026-12-26', slot: 'lunch', name: 'Poulet, riz', kcal: 520, p: 42, _ts }, … }
//
// `p` is protein in grams. Each meal carries the time it was last written (lib/sync-merge.js
// STAMPED_MAPS), so two devices that each logged a meal keep both, and the same meal keeps its
// later version. Taking one away is a stamped empty entry, never a deleted key, or the other
// device's copy would bring it back.
//
// The target already counts training (the activity factor), so workouts add nothing to what is left.
import { FOOD_GROUPS, MEALS, SLOTS, pick } from './food-ideas.js'

export const MEAL_NAME_MAX = 80
export const MEAL_KCAL_MAX = 5000
export const MEAL_P_MAX = 500

const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v)
const ISO = /^\d{4}-\d{2}-\d{2}$/
const whole = (v, max) => {
  const n = Math.round(Number(v))
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), max) : 0
}

/** One stored entry read back, or null for a removed, empty or broken one. */
export function readMeal(entry) {
  if (!isMap(entry) || !ISO.test(String(entry.d || ''))) return null
  const kcal = whole(entry.kcal, MEAL_KCAL_MAX), p = whole(entry.p, MEAL_P_MAX)
  if (!kcal && !p) return null
  return {
    d: entry.d,
    slot: SLOTS.includes(entry.slot) ? entry.slot : 'snack',
    name: typeof entry.name === 'string' ? entry.name.trim().slice(0, MEAL_NAME_MAX) : '',
    kcal, p,
  }
}

const allMeals = S => Object.entries(isMap(S?.meals) ? S.meals : {}).flatMap(([id, e]) => {
  const m = readMeal(e)
  return m ? [{ id, ...m, _ts: Number(e._ts) || 0 }] : []
})

/** The meals of day `iso`, breakfast first. Ids start with their time, so a slot keeps its order when one is edited. */
export const mealsOn = (S, iso) => allMeals(S).filter(m => m.d === iso)
  .sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot) || (a.id < b.id ? -1 : 1))

/** S.meals with `id` set to `meal`, stamped `now`. Null (or an unusable one) removes it. */
export function withMeal(map, id, meal, now = Date.now()) {
  const clean = meal ? readMeal(meal) : null
  return { ...(isMap(map) ? map : {}), [id]: clean ? { ...clean, _ts: now } : { _ts: now } }
}

export const mealTotals = meals => meals.reduce((a, m) => ({ kcal: a.kcal + m.kcal, p: a.p + m.p }), { kcal: 0, p: 0 })

/** What is left of `target` (dailyTarget) after `eaten` (mealTotals): below zero once it is passed. */
export const leftOf = (target, eaten) => ({ kcal: target.target - eaten.kcal, p: target.protein - eaten.p })

/** The slot a meal logged at this hour most likely is. */
export function slotAt(date = new Date()) {
  const h = date.getHours() + date.getMinutes() / 60
  return h >= 4 && h < 11 ? 'breakfast' : h >= 11 && h < 15 ? 'lunch' : h >= 18.5 && h < 23 ? 'dinner' : 'snack'
}

const fold = s => String(s).toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/\p{M}/gu, '')

/**
 * Meals to fill the form with, as [{ name, kcal, p }]: your own latest ones, then, once something
 * is typed, the app's foods and meal ideas (lib/food-ideas.js). Every word typed has to match.
 */
export function mealSuggestions(S, query = '', count = 6) {
  const words = fold(query).split(/\s+/).filter(Boolean)
  const own = allMeals(S).filter(m => m.name).sort((a, b) => b._ts - a._ts)
  const known = words.length ? [
    ...FOOD_GROUPS.flatMap(g => g.foods.map(f => ({ name: `${pick(f)} (${f.portion})`, kcal: f.kcal, p: f.p }))),
    ...MEALS.map(m => ({ name: pick(m.name), kcal: m.kcal, p: m.p })),
  ] : []
  const seen = new Set(), out = []
  for (const { name, kcal, p } of [...own, ...known]) {
    const key = fold(name)
    if (seen.has(key) || !words.every(w => key.includes(w))) continue
    seen.add(key)
    out.push({ name, kcal, p })
    if (out.length >= count) break
  }
  return out
}
