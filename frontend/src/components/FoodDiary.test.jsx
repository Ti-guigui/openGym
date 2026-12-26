// @vitest-environment happy-dom
// The food diary on the Nutrition screen (lib/meals.js): add, change and remove a meal, on the real store.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
const { useStore } = await import('../store/useStore.js')
const { useUI } = await import('../store/useUI.js')
const { mealsOn } = await import('../lib/meals.js')
const { todayISO, isoOf } = await import('../lib/format.js')
const { default: FoodDiary, mealSheet } = await import('./FoodDiary.jsx')
const { default: NutritionCard } = await import('./NutritionCard.jsx')

const TARGET = { target: 2000, protein: 150 }
const S = () => useStore.getState().S
const today = () => mealsOn(S(), todayISO())
let host, root, sheet, close, toast
// The diary, and the sheet it opens beside it.
function Screen({ target }) {
  const st = useStore(s => s.S)
  return <><div id="diary"><FoodDiary S={st} target={target} /></div><div id="sheet">{sheet}</div></>
}
const draw = (target = TARGET) => act(() => root.render(<Screen target={target} />))
const text = () => host.querySelector('#diary').textContent
const button = label => [...host.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') || b.textContent).trim() === label)
const press = label => { const b = button(label); if (!b) throw new Error('no button ' + label); act(() => b.click()); draw() }
const type = (el, value) => act(() => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, value)
  el.dispatchEvent(new Event('input', { bubbles: true }))
})
const field = label => host.querySelector(`#sheet input[aria-label="${label}"]`)

beforeEach(() => {
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host)
  sheet = null
  close = vi.fn(() => { sheet = null })
  toast = vi.fn()
  useUI.setState({ openSheet: render => { sheet = render(close) }, toast })
  act(() => useStore.getState().update(s => { s.meals = {} }))
  draw()
})
afterEach(() => { act(() => root.unmount()); host.remove() })

const log = (name, kcal, p) => {
  press('Add a meal')
  type(field('What did you eat?'), name)
  type(field('Calories (kcal)'), String(kcal))
  type(field('Protein (g)'), String(p))
  press('Save')
}

describe('FoodDiary', () => {
  it('adds a meal and takes it off the target', () => {
    expect(text()).toContain('2,000 kcal left')
    log('Chicken wrap', 650, 45)
    expect(today()).toMatchObject([{ name: 'Chicken wrap', kcal: 650, p: 45 }])
    expect(text()).toContain('1,350 kcal left')
    expect(text()).toContain('105 g protein left')
    expect(text()).toContain('Chicken wrap')
  })
  it('will not save a meal with no calories and no protein', () => {
    press('Add a meal')
    expect(button('Save').disabled).toBe(true)
  })
  it('changes a meal', () => {
    log('Pizza', 900, 30)
    act(() => host.querySelector('.nut-log-row').click()); draw()
    expect(field('What did you eat?').value).toBe('Pizza')
    type(field('Calories (kcal)'), '2100')
    press('Save')
    expect(today()).toMatchObject([{ name: 'Pizza', kcal: 2100, p: 30 }])
    expect(text()).toContain('100 kcal over')
  })
  it('removes a meal, and Undo puts it back', () => {
    log('Pizza', 900, 30)
    const [had] = today()
    act(() => mealSheet({ id: had.id })); draw()
    press('Pizza: Remove')
    expect(today()).toEqual([])
    expect(text()).toContain('Nothing logged yet')
    act(() => toast.mock.lastCall[1].onAction()); draw()
    expect(today()).toMatchObject([{ id: had.id, name: 'Pizza', kcal: 900, p: 30 }])
  })
  it('fills the form from a food of the app', () => {
    press('Add a meal')
    type(field('What did you eat?'), 'salmon')
    act(() => host.querySelector('.nut-ideas .chip').click())
    press('Save')
    expect(today()).toMatchObject([{ name: 'Salmon (130 g)', kcal: 260, p: 26 }])
  })
  it('logs on the day shown, never after today', () => {
    expect(button('Next day').disabled).toBe(true)
    press('Previous day')
    expect(text()).toContain('Yesterday')
    log('Soup', 200, 5)
    expect(today()).toEqual([])
    const y = new Date(); y.setDate(y.getDate() - 1)
    expect(mealsOn(S(), isoOf(y))).toHaveLength(1)
    press('Next day')
    expect(text()).toContain('Today')
  })
  it('still totals the day without a target', () => {
    log('Soup', 200, 5)
    draw(null)
    expect(text()).toContain('200 kcal · 5 g protein')
    expect(text()).toContain('Fill in your profile below')
  })
})

describe('NutritionCard', () => {
  it('shows what is left once a meal is logged today', () => {
    const base = { heightCm: 180, birthYear: 1995, sex: 'male', bodyweight: [{ d: todayISO(), w: 80, t: Date.now() }], workouts: [] }
    const card = st => { act(() => root.render(<MemoryRouter><NutritionCard S={st} /></MemoryRouter>)); return host.textContent }
    expect(card(base)).not.toContain('left')
    expect(card({ ...base, meals: { a: { d: todayISO(), slot: 'lunch', name: 'Rice', kcal: 500, p: 60 } } })).toMatch(/kcal left · 100 g protein left/)
  })
})
