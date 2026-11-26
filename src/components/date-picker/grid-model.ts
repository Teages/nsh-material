/**
 * Date Picker's month-grid model: the shown month, the active day, the grid's focus flags, the nav
 * reads and the nodes the layers ref. Every member is a closure over the same props and token reads;
 * placement math stays out.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DatePicker,DatePickerDialog}.kt
 */

import type { ViewRef } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { DatePickerTokenContract } from './tokens'
import type { PickerGridProps } from './types'

import { effect, setAccessibilityFocus, signal, untracked } from 'nsh'
import {
  clampMonthIndex,
  isSelectableISO,
  monthIndexOf,
  normalizeISO,
  parseISODate,
  todayISO,
} from '../../foundation/calendar'
import { datePickerGridTokens } from './data'
import { calendarFirstEnabled, calendarNearestEnabled } from './keyboard'

export function createPickerGridModel(
  props: PickerGridProps,
  tokens: ComponentTokenTree<DatePickerTokenContract>,
) {
  // nsh looks a context up once: the caller binds `tokens` in the component body, so the model
  // takes it as an argument rather than looking anything up itself.
  const grid = datePickerGridTokens(props.mode, tokens)
  const today = todayISO() // local date when the grid mounted
  const selected = () => normalizeISO(props.value)
  const isEnabled = (iso: string) =>
    isSelectableISO(iso, props.min, props.max, props.disabledDates)
  // The dialog's opening focus lands on the first interactive element (the audited Dialog ruling).
  const navPrevHost: { node: ViewRef | undefined } = { node: undefined }
  let focusedOnce = false
  effect(() => {
    if (!props.focusOnMount || focusedOnce || navPrevHost.node === undefined)
      return
    focusedOnce = true
    setAccessibilityFocus(navPrevHost.node)
  })
  const start = () => props.startWeekday ?? 0

  // Shown month, seeded from the selection (or today) and clamped into [min, max]; navigating never
  // touches the selection.
  const initialIndex = clampMonthIndex(
    monthIndexOf(selected() ?? todayISO()),
    normalizeISO(props.min),
    normalizeISO(props.max),
  )
  const shown = signal({
    y: Math.floor(initialIndex / 12),
    m: ((initialIndex % 12) + 12) % 12,
  })

  // Follow external `value`/`min`/`max` so the shown month corrects; `untracked` keeps this effect's
  // dependencies to the three props (writing a tracked signal would re-run it forever).
  effect(() => {
    const v = normalizeISO(props.value)
    const d = v === undefined
      ? null
      : parseISODate(v)
    const target
      = d === null
        ? untracked(() => shown().y * 12 + shown().m)
        : d.getFullYear() * 12 + d.getMonth()
    const idx = clampMonthIndex(target, normalizeISO(props.min), normalizeISO(props.max))
    const y = Math.floor(idx / 12)
    const m = ((idx % 12) + 12) % 12
    const cur = untracked(() => shown())
    if (cur.y !== y || cur.m !== m)
      shown.set({ y, m })
  })

  const shownIndex = () => shown().y * 12 + shown().m

  const navBounds = () => ({
    min: props.min,
    max: props.max,
    disabledDates: props.disabledDates,
  })
  const firstEnabledISO = (y: number, m: number) =>
    calendarFirstEnabled(navBounds(), y, m)
  const nearestEnabledISO = (y: number, m: number, day: number) =>
    calendarNearestEnabled(navBounds(), y, m, day)

  const seedActive = (): string | undefined => {
    const sel = selected()
    if (
      sel !== undefined
      && monthIndexOf(sel) === shownIndex()
      && isEnabled(sel)
    ) {
      return sel
    }
    return firstEnabledISO(shown().y, shown().m)
  }
  const activeISO = signal<string | undefined>(seedActive())
  const gridFocused = signal(false)
  const pendingFocus = signal<string | undefined>(undefined)
  const nodes: Record<string, ViewRef | undefined> = {}
  let lastActiveKey = ''

  // Follow external changes while the focus is outside the grid; inside, the user's keys own the day.
  effect(() => {
    const key = [
      shown().y,
      shown().m,
      selected() ?? '',
      normalizeISO(props.min) ?? '',
      normalizeISO(props.max) ?? '',
      props.disabledDates?.join(',') ?? '',
    ].join('|')
    if (key === lastActiveKey)
      return
    lastActiveKey = key
    if (gridFocused())
      return
    const next = seedActive()
    if (next !== untracked(() => activeISO()))
      activeISO.set(next)
  })

  const focusISO = (iso: string) => {
    const node = nodes[iso]
    if (node !== undefined) {
      node.focus()
      return
    }
    pendingFocus.set(iso)
  }

  const shownIndexAfter = (delta: number) =>
    clampMonthIndex(shownIndex() + delta, normalizeISO(props.min), normalizeISO(props.max))

  const showIndex = (idx: number, day: number) => {
    const y = Math.floor(idx / 12)
    const m = ((idx % 12) + 12) % 12
    shown.set({ y, m })
    const iso = nearestEnabledISO(y, m, day)
    if (iso !== undefined)
      activeISO.set(iso)
  }

  const stepMonth = (delta: number) => {
    const base = parseISODate(activeISO() ?? selected() ?? todayISO())
    const day = base === null
      ? 1
      : base.getDate()
    showIndex(shownIndexAfter(delta), day)
  }

  const atStart = () => {
    const lo = normalizeISO(props.min)
    return lo !== undefined && shownIndex() <= monthIndexOf(lo)
  }
  const atEnd = () => {
    const hi = normalizeISO(props.max)
    return hi !== undefined && shownIndex() >= monthIndexOf(hi)
  }

  return {
    props,
    ...grid,
    today,
    selected,
    isEnabled,
    start,
    navPrevHost,
    shown,
    shownIndex,
    navBounds,
    activeISO,
    gridFocused,
    pendingFocus,
    nodes,
    focusISO,
    showIndex,
    stepMonth,
    atStart,
    atEnd,
  }
}

export type PickerGridModel = ReturnType<typeof createPickerGridModel>
