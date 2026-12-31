/**
 * DateRangePicker's reactive read model: the shown month, the active day, the grid's focus flags, the
 * range state machine's day-press path and the reads over props and tokens the layers compose with.
 * Every member is a closure over the same props object; placement math stays out.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DateRangePicker,DatePicker}.kt
 */

import type { Signal, ViewRef } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { DateRangePickerTokenContract } from './tokens'
import type { DateRangePickerProps } from './types'

import { computed, signal, untracked } from 'nsh'
import {
  clampMonthIndex,
  isSelectableISO,
  monthIndexOf,
  normalizeISO,
  parseISODate,
  todayISO,
} from '../../foundation/calendar'
import { minTouchTarget } from '../../foundation/style'
import {
  calendarFirstEnabled,
  calendarNearestEnabled,
  monthIndexOfDate,
} from '../date-picker'
import { nextRangeOnDayPress } from './geometry'

export function createDateRangePickerModel(
  props: DateRangePickerProps,
  tokens: ComponentTokenTree<DateRangePickerTokenContract>,
) {
  // nsh looks a context up once: the caller binds `tokens` in the component body, so the model
  // takes it as an argument rather than looking anything up itself.
  const today = todayISO() // local date when the picker mounted
  const startWeekday = () => props.startWeekday ?? 0
  const startDate = () => normalizeISO(props.start)
  const endDate = () => normalizeISO(props.end)
  /**
   * The day cell's box: the `date.container` token (40dp, the circle drawn inside it) raised to the
   * 48dp accessibility minimum — androidx's grid sizes every item to `RecommendedSizeForAccessibility`
   * and draws the container inside. The root width, the blank slots, the weekday cells and the
   * in-range band's pitch all read it.
   */
  const cellWidth = () => Math.max(tokens.date.container.width(), minTouchTarget)
  const cellHeight = () => Math.max(tokens.date.container.height(), minTouchTarget)

  // Shown month, anchored on the range (end, else start, else today) and clamped into [min, max];
  // navigating never touches the selection.
  const initialIndex = clampMonthIndex(
    monthIndexOf(endDate() ?? startDate() ?? todayISO()),
    normalizeISO(props.min),
    normalizeISO(props.max),
  )
  const shownKey = () =>
    `${endDate() ?? ''}|${startDate() ?? ''}|${normalizeISO(props.min) ?? ''}|${normalizeISO(props.max) ?? ''}`
  const shownEpochState = computed<{ key: string, epoch: number }>((prev) => {
    const key = shownKey()
    if (prev !== undefined && prev.key === key)
      return prev
    return { key, epoch: (prev?.epoch ?? 0) + 1 }
  })
  const shownNav = signal<{ epoch: number, month: { y: number, m: number } } | null>(null)
  /** Follow external `start`/`end`/boundary changes: jump to the anchor's month, clamped as above. */
  const shownState = computed<{ y: number, m: number }>((prev) => {
    const epoch = shownEpochState().epoch
    const nav = shownNav()
    const anchor = endDate() ?? startDate() ?? todayISO()
    const d = parseISODate(anchor)
    const raw = nav !== null && nav.epoch === epoch
      ? nav.month.y * 12 + nav.month.m
      : d !== null
        ? d.getFullYear() * 12 + d.getMonth()
        : prev !== undefined
          ? prev.y * 12 + prev.m
          : initialIndex
    const idx = clampMonthIndex(raw, normalizeISO(props.min), normalizeISO(props.max))
    const y = Math.floor(idx / 12)
    const m = ((idx % 12) + 12) % 12
    if (prev !== undefined && prev.y === y && prev.m === m)
      return prev
    return { y, m }
  })
  const shown: Signal<{ y: number, m: number }> = Object.assign(
    () => shownState(),
    {
      set: (month: { y: number, m: number }) => {
        shownNav.set({ epoch: shownEpochState().epoch, month })
      },
      update: (fn: (month: { y: number, m: number }) => { y: number, m: number }) => {
        shown.set(fn(shownState()))
      },
    },
  )

  const shownIndex = () => shown().y * 12 + shown().m

  const stepMonth = (delta: number) => {
    shown.update(({ y, m }) => {
      const idx = y * 12 + m + delta
      return {
        y: Math.floor(idx / 12),
        m: ((idx % 12) + 12) % 12,
      }
    })
  }

  const atStart = () => {
    const lo = normalizeISO(props.min)
    return lo !== undefined && shownIndex() <= monthIndexOf(lo)
  }
  const atEnd = () => {
    const hi = normalizeISO(props.max)
    return hi !== undefined && shownIndex() >= monthIndexOf(hi)
  }

  const boundsOf = () => ({
    min: normalizeISO(props.min),
    max: normalizeISO(props.max),
    disabledDates: props.disabledDates,
  })
  const enabledISO = (iso: string) =>
    isSelectableISO(iso, props.min, props.max, props.disabledDates)
  /** The grid's active day: the range's anchor in the shown month, else the month's first enabled day. */
  const seedActive = (): string | undefined => {
    const sel = startDate() ?? endDate()
    if (sel !== undefined && monthIndexOfDate(sel) === shownIndex() && enabledISO(sel))
      return sel
    return calendarFirstEnabled(boundsOf(), shown().y, shown().m)
  }
  const gridFocused = signal(false)
  /** The active day's external-sync key: shown month, range endpoints, bounds and disabled days. */
  const activeSyncKey = () => [
    shown().y,
    shown().m,
    startDate() ?? '',
    endDate() ?? '',
    normalizeISO(props.min) ?? '',
    normalizeISO(props.max) ?? '',
    props.disabledDates?.join(',') ?? '',
  ].join('|')
  const activeEpochState = computed<{ key: string, epoch: number }>((prev) => {
    const key = activeSyncKey()
    if (prev !== undefined && prev.key === key)
      return prev
    return { key, epoch: (prev?.epoch ?? 0) + 1 }
  })
  const activePick = signal<{ epoch: number, value: string | undefined } | null>(null)
  /** Follow external changes while the focus is outside the grid; inside, the user's keys own the day. */
  const activeState = computed<{ epoch: number, value: string | undefined }>((prev) => {
    const epoch = activeEpochState().epoch
    const pick = activePick()
    if (pick !== null && pick.epoch === epoch) {
      if (prev !== undefined && prev.epoch === epoch && prev.value === pick.value)
        return prev
      return { epoch, value: pick.value }
    }
    if (prev !== undefined && prev.epoch === epoch)
      return prev
    if (prev !== undefined && gridFocused())
      return { epoch, value: prev.value }
    return {
      epoch,
      value: seedActive(),
    }
  })
  const activeValue = computed(() => activeState().value)
  const activeISO: Signal<string | undefined> = Object.assign(
    () => activeValue(),
    {
      set: (value: string | undefined) => {
        activePick.set({ epoch: activeEpochState().epoch, value })
      },
      update: (fn: (value: string | undefined) => string | undefined) => {
        activeISO.set(fn(activeValue()))
      },
    },
  )
  const pendingFocus = signal<string | undefined>(undefined)
  // The shown month's day cells by ISO; see the date picker's `grid-model.recordCell` — a ref recorded
  // under another shown month names an unmounted node and cannot take the DOM focus.
  const nodes: Record<string, ViewRef | undefined> = {}
  let nodesMonth: number | undefined
  const recordCell = (iso: string, node: ViewRef) => {
    const month = untracked(shownIndex)
    if (month !== nodesMonth) {
      for (const key of Object.keys(nodes)) delete nodes[key]
      nodesMonth = month
    }
    nodes[iso] = node
  }
  const focusISO = (iso: string) => {
    const node = nodes[iso]
    if (node !== undefined && nodesMonth === shownIndex()) {
      node.focus()
      return
    }
    pendingFocus.set(iso)
  }

  const showIndexAt = (idx: number, day: number) => {
    const clamped = clampMonthIndex(idx, normalizeISO(props.min), normalizeISO(props.max))
    const y = Math.floor(clamped / 12)
    const m = ((clamped % 12) + 12) % 12
    shown.set({ y, m })
    const iso = calendarNearestEnabled(boundsOf(), y, m, day)
    if (iso !== undefined) {
      activeISO.set(iso)
      focusISO(iso)
    }
  }

  /** One press: the pure state machine (./geometry) reported through the caller's `onChange`. */
  const pressDay = (iso: string) => {
    props.onChange?.(nextRangeOnDayPress(startDate(), endDate(), iso))
  }

  return {
    props,
    today,
    startWeekday,
    startDate,
    endDate,
    cellWidth,
    cellHeight,
    shown,
    shownIndex,
    stepMonth,
    atStart,
    atEnd,
    boundsOf,
    enabledISO,
    activeISO,
    gridFocused,
    pendingFocus,
    recordCell,
    focusISO,
    showIndexAt,
    pressDay,
  }
}

export type DateRangePickerModel = ReturnType<typeof createDateRangePickerModel>
