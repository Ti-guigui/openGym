import { useRef, useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { t } from '../lib/i18n.js'
import { fmtDate, fmtNum, isoOf, todayISO, uid } from '../lib/format.js'
import { nameIn } from '../lib/a11y-name.js'
import { useSheetKeyboard } from '../lib/use-sheet-keyboard.js'
import { SLOTS, SLOT_NAME, pick } from '../lib/food-ideas.js'
import {
  mealsOn, withMeal, mealTotals, leftOf, slotAt, mealSuggestions, readMeal, MEAL_NAME_MAX, MEAL_KCAL_MAX, MEAL_P_MAX,
} from '../lib/meals.js'
import CardHead from './CardHead.jsx'
import DateField from './DateField.jsx'
import Icon from './Icon.jsx'
import { Button, Stepper } from './ui.jsx'

// The food diary (Ti Guigui FIT, lib/meals.js) at the top of views/Nutrition.jsx: the meals of a
// day, and the calories and protein left of the day's target. A meal opens in a sheet to change or
// remove it.

const kcalLeft = n => (n < 0 ? t('{0} kcal over', fmtNum(-n)) : t('{0} kcal left', fmtNum(n)))
const proteinLeft = n => (n > 0 ? t('{0} g protein left', fmtNum(n)) : t('Protein reached'))
/** "1 240 kcal left · 60 g protein left", also on the Home card. */
export const leftText = left => kcalLeft(left.kcal) + ' · ' + proteinLeft(left.p)

const shift = (iso, n) => {
  const d = new Date(iso + 'T12:00:00')
  d.setDate(d.getDate() + n)
  return isoOf(d)
}

export default function FoodDiary({ S, target }) {
  const [picked, setPicked] = useState(null)   // null follows today, past midnight too
  const today = todayISO()
  const day = picked || today
  const go = n => { const d = shift(day, n); setPicked(d >= today ? null : d) }
  const meals = mealsOn(S, day)
  const eaten = mealTotals(meals)
  const left = target ? leftOf(target, eaten) : null
  const when = day === today ? t('Today') : day === shift(today, -1) ? t('Yesterday') : fmtDate(day, true)

  return <section className="card nut-diary">
    <CardHead icon="utensils" tint="var(--grey)" title={t('Food diary')} sub={when}
      action={<span className="row nut-days">
        <Button size="sm" variant="ghost" icon="chevronLeft" aria-label={t('Previous day')} onClick={() => go(-1)} />
        <Button size="sm" variant="ghost" icon="chevronRight" aria-label={t('Next day')} disabled={day === today} onClick={() => go(1)} />
      </span>} />
    {target ? <div className="nut-left" aria-live="polite">
      <Left text={kcalLeft(left.kcal)} over={left.kcal < 0} sub={t('{0} of {1} kcal', fmtNum(eaten.kcal), fmtNum(target.target))}
        share={eaten.kcal / target.target} color="var(--grey)" />
      <Left text={proteinLeft(left.p)} sub={t('{0} of {1} g', fmtNum(eaten.p), fmtNum(target.protein))}
        share={eaten.p / target.protein} color="var(--acc)" />
    </div> : <div className="small dim" style={{ marginTop: 10 }}>
      {eaten.kcal || eaten.p ? <b className="nut-sum">{fmtNum(eaten.kcal)} kcal · {t('{0} g protein', fmtNum(eaten.p))}</b> : null}
      {t('Fill in your profile below to see what is left to eat.')}</div>}

    {meals.length > 0 ? <div className="nut-log">
      {SLOTS.filter(s => meals.some(m => m.slot === s)).map(s => <div key={s}>
        <div className="nut-slot">{pick(SLOT_NAME[s])}</div>
        {meals.filter(m => m.slot === s).map(m => <button key={m.id} type="button" className="nut-food nut-log-row" onClick={() => mealSheet({ id: m.id })}>
          <span className="nut-log-name">{m.name || pick(SLOT_NAME[s])}</span>
          <span className="dim nut-food-n">{fmtNum(m.kcal)} kcal · {t('{0} g protein', fmtNum(m.p))}</span>
          <Icon name="chevronRight" className="chev" />
        </button>)}
      </div>)}
    </div> : <div className="small dim nut-log-none">{t('Nothing logged yet')}</div>}
    <Button variant="tinted" icon="plus" onClick={() => mealSheet({ day })}>{t('Add a meal')}</Button>
  </section>
}

function Left({ text, sub, share, color, over = false }) {
  return <div className="nut-macro">
    <b className={'nut-left-n' + (over ? ' over' : '')}>{text}</b>
    <div className="nut-track"><span style={{ width: Math.min(100, Math.max(0, share * 100)) + '%', background: over ? 'var(--orange)' : color }} /></div>
    <div className="small dim">{sub}</div>
  </div>
}

function MealForm({ id, day, from, close }) {
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const toast = useUI(s => s.toast)
  // What the sheet opened with, so Undo puts back that meal.
  const [had] = useState(() => (id ? readMeal(S.meals?.[id]) : null))
  const start = had || from || {}
  const [slot, setSlot] = useState(start.slot || slotAt())
  const [name, setName] = useState(start.name || '')
  const [kcal, setKcal] = useState(start.kcal || 0)
  const [p, setP] = useState(start.p || 0)
  const [d, setD] = useState(had?.d || day || todayISO())
  const [typed, setTyped] = useState(false)
  const nameRef = useRef(null)
  const onNameFocus = useSheetKeyboard(nameRef)
  const ideas = had && !typed ? [] : mealSuggestions(S, typed ? name : '').filter(m => m.name !== name)
  const meal = { d, slot, name, kcal, p }
  const ok = !!readMeal(meal) && d <= todayISO()

  const save = () => {
    if (!ok) return
    update(s => { s.meals = withMeal(s.meals, id || 'm' + uid(), meal) })
    close()
    toast(t('Saved'))
  }
  const remove = () => {
    update(s => { s.meals = withMeal(s.meals, id, null) })
    close()
    toast(t('Meal removed'), { action: t('Undo'), onAction: () => update(s => { s.meals = withMeal(s.meals, id, had) }) })
  }
  const fill = m => { setName(m.name); setKcal(m.kcal); setP(m.p); setTyped(false) }

  return <div className="nut-form">
    <h3>{had ? t('Edit meal') : t('Add a meal')}</h3>
    <div className="chips fit nut-chips" role="radiogroup" aria-label={t('Meal')}>
      {SLOTS.map(s => <button key={s} type="button" role="radio" aria-checked={slot === s} className={'chip nocap' + (slot === s ? ' on' : '')}
        onClick={() => setSlot(s)}>{pick(SLOT_NAME[s])}</button>)}
    </div>
    <input ref={nameRef} className="input" type="text" maxLength={MEAL_NAME_MAX} value={name} aria-label={t('What did you eat?')}
      placeholder={t('What did you eat?')} onFocus={onNameFocus} onChange={e => { setName(e.target.value); setTyped(true) }} />
    {ideas.length > 0 && <div className="chips fit nut-chips nut-ideas" role="group" aria-label={t('Suggestions')}>
      {ideas.map(m => <button key={m.name} type="button" className="chip nocap" onClick={() => fill(m)}>
        {m.name} <span className="dim">{fmtNum(m.kcal)} kcal</span></button>)}
    </div>}
    <div className="row cfgrow nut-form-n">
      <Stepper label={t('Calories (kcal)')} value={kcal} step={10} max={MEAL_KCAL_MAX} decimal={false} onChange={setKcal} />
      <Stepper label={t('Protein (g)')} value={p} step={1} max={MEAL_P_MAX} decimal={false} onChange={setP} />
    </div>
    <label className="measure-date">
      <span>{t('Date')}</span>
      <DateField value={d} max={todayISO()} onChange={setD} label={t('Date')} />
    </label>
    <Button variant="primary" icon="check" onClick={save} disabled={!ok}>{t('Save')}</Button>
    {had && <Button variant="ghost" icon="trash" aria-label={nameIn(name, t('Remove'))} onClick={remove}>{t('Remove')}</Button>}
  </div>
}

/** Log a meal (on `day`, else today; `from` fills the form), or open the one with `id`. */
export const mealSheet = ({ id = null, day = null, from = null } = {}) =>
  useUI.getState().openSheet(close => <MealForm id={id} day={day} from={from} close={close} />)
