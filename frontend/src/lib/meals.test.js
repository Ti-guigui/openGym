import { describe, expect, it } from 'vitest'
import { readMeal, mealsOn, withMeal, mealTotals, leftOf, slotAt, mealSuggestions, MEAL_KCAL_MAX, MEAL_NAME_MAX } from './meals.js'
import { mergeStates, STAMPED_MAPS } from './sync-merge.js'
import { stampPut, STAMPED_MAPS as API_STAMPED_MAPS } from '../../../api/sync-stamps.js'

const D = '2026-12-26'
const meal = (over = {}) => ({ d: D, slot: 'lunch', name: 'Poulet, riz', kcal: 520, p: 42, ...over })

describe('meals', () => {
  it('reads an entry back clean, and nothing from a removed, empty or broken one', () => {
    expect(readMeal(meal({ kcal: '519.6', p: -3, slot: 'brunch', name: '  Riz  ' }))).toEqual({ d: D, slot: 'snack', name: 'Riz', kcal: 520, p: 0 })
    expect(readMeal(meal({ kcal: 1e9, name: 'x'.repeat(200) }))).toMatchObject({ kcal: MEAL_KCAL_MAX, name: 'x'.repeat(MEAL_NAME_MAX) })
    for (const junk of [null, 'x', [], { _ts: 5 }, meal({ d: 'today' }), meal({ kcal: 0, p: 0 }), meal({ kcal: 'x', p: null })]) expect(readMeal(junk)).toBe(null)
    expect(mealsOn({ meals: [] }, D)).toEqual([])
    expect(mealsOn(null, D)).toEqual([])
  })

  it('adds, changes and removes a meal, each stamped', () => {
    let map = withMeal(undefined, 'a', meal(), 1)
    map = withMeal(map, 'b', meal({ slot: 'breakfast', kcal: 300, p: 20 }), 2)
    expect(mealsOn({ meals: map }, D).map(m => m.id)).toEqual(['b', 'a'])
    map = withMeal(map, 'a', meal({ kcal: 600 }), 3)
    expect(map.a).toMatchObject({ kcal: 600, _ts: 3 })
    map = withMeal(map, 'a', null, 4)
    expect(map.a).toEqual({ _ts: 4 })
    expect(mealsOn({ meals: map }, D).map(m => m.id)).toEqual(['b'])
  })

  it('totals only the day asked for, and says what is left, below zero once passed', () => {
    const S = { meals: { a: meal(), b: meal({ kcal: 300, p: 20 }), c: meal({ d: '2026-12-25' }) } }
    const eaten = mealTotals(mealsOn(S, D))
    expect(eaten).toEqual({ kcal: 820, p: 62 })
    expect(leftOf({ target: 2000, protein: 150 }, eaten)).toEqual({ kcal: 1180, p: 88 })
    expect(leftOf({ target: 800, protein: 60 }, eaten)).toEqual({ kcal: -20, p: -2 })
  })

  it('guesses the slot from the hour', () => {
    const at = (h, m = 0) => slotAt(new Date(2026, 11, 26, h, m))
    expect([at(8), at(12, 30), at(16), at(20), at(2)]).toEqual(['breakfast', 'lunch', 'snack', 'dinner', 'snack'])
  })

  it('suggests your latest meals first, then the app’s foods once something is typed', () => {
    const S = { meals: { a: meal({ name: 'Pâtes au thon', _ts: 1 }), b: meal({ name: 'Pizza', _ts: 3 }), c: meal({ name: 'pizza', kcal: 900, _ts: 2 }) } }
    expect(mealSuggestions(S).map(m => m.name)).toEqual(['Pizza', 'Pâtes au thon'])
    expect(mealSuggestions({}, '')).toEqual([])
    expect(mealSuggestions(S, 'PATES')[0].name).toBe('Pâtes au thon')
    expect(mealSuggestions({}, 'salmon')[0]).toEqual({ name: 'Salmon (130 g)', kcal: 260, p: 26 })
    expect(mealSuggestions({}, 'chicken rice').map(m => m.name)).toEqual(['Chicken, rice, broccoli'])
    expect(mealSuggestions({}, 'a', 3)).toHaveLength(3)
  })
})

describe('meals across devices', () => {
  const doc = (ts, meals) => ({ _ts: ts, unit: 'kg', workouts: [], routines: [], bodyweight: [], meals })
  const ids = S => mealsOn(S, D).map(m => m.id)

  it('is a map merged per entry, on the device and on the server', () => {
    expect(STAMPED_MAPS).toContain('meals')
    expect(API_STAMPED_MAPS).toEqual(STAMPED_MAPS)
  })
  it('keeps the meals both devices logged, and the later version of the same one', () => {
    const phone = doc(30, withMeal({ x: { ...meal(), _ts: 10 } }, 'phone', meal(), 30))
    const laptop = doc(20, withMeal(withMeal({ x: { ...meal(), _ts: 10 } }, 'laptop', meal(), 15), 'x', meal({ kcal: 700 }), 20))
    for (const m of [mergeStates(phone, laptop), mergeStates(laptop, phone)]) {
      expect(ids(m).sort()).toEqual(['laptop', 'phone', 'x'])
      expect(m.meals.x.kcal).toBe(700)
    }
  })
  it('keeps a removed meal removed against a copy that still has it', () => {
    const had = { x: { ...meal(), _ts: 10 } }
    const a = doc(20, withMeal(had, 'x', null, 20)), b = doc(30, withMeal(had, 'y', meal(), 30))
    expect(ids(mergeStates(a, b))).toEqual(['y'])
    expect(ids(mergeStates(b, a))).toEqual(['y'])
  })
  it('is not lost to a writer that never knew it', () => {
    const cur = doc(10, { x: { ...meal(), _ts: 10 } })
    const old = doc(20); delete old.meals
    stampPut(cur, old, { overRead: true, now: 20 })
    expect(ids(old)).toEqual(['x'])
  })
})
