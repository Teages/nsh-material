/**
 * Date Picker's month-grid model: the shown month, the active day, the grid's focus flags, the nav
 * reads and the cell refs the day grid records. Every member is a closure over the same props and
 * token reads; placement math stays out.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DatePicker,DatePickerDialog}.kt
 */

import type { Signal, ViewRef } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { DatePickerTokenContract } from './tokens'
import type { PickerGridProps } from './types'

import { computed, effect, setAccessibilityFocus, signal, untracked } from 'nsh'
import {
  clampMonthIndex,
  isSelectableISO,
  monthIndexOf,
  normalizeISO,
  parseISODate,
  todayISO,
} from '../../foundation/calendar'
import { focusSilently } from '../../foundation/focus'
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
  // The dialog's opening focus lands on the first interactive element (the audited Dialog ruling)
  // and is moved silently: the library's open pass reveals no tooltip on the arrow it lands on.
  const navPrevHost: { node: ViewRef | undefined } = { node: undefined }
  let focusedOnce = false
  effect(() => {
    if (!props.focusOnMount || focusedOnce || navPrevHost.node === undefined)
      return
    const node = navPrevHost.node
    focusedOnce = true
    untracked(() => {
      setAccessibilityFocus(node)
      focusSilently(node)
    })
  })
  const start = () => props.startWeekday ?? 0

  // Shown month, seeded from the selection (or today) and clamped into [min, max]; navigating never
  // touches the selection.
  const initialIndex = clampMonthIndex(
    monthIndexOf(selected() ?? todayISO()),
    normalizeISO(props.min),
    normalizeISO(props.max),
  )
  const shownKey = () =>
    `${normalizeISO(props.value) ?? ''}|${normalizeISO(props.min) ?? ''}|${normalizeISO(props.max) ?? ''}`
  const shownEpochState = computed<{ key: string, epoch: number }>((prev) => {
    const key = shownKey()
    if (prev !== undefined && prev.key === key)
      return prev
    return { key, epoch: (prev?.epoch ?? 0) + 1 }
  })
  const shownNav = signal<{ epoch: number, month: { y: number, m: number } } | null>(null)
  /**
   * Follow external `value`/`min`/`max` so the shown month corrects; navigation writes through the
   * override stored for the current external epoch and holds until the next external change.
   */
  const shownState = computed<{ y: number, m: number }>((prev) => {
    const epoch = shownEpochState().epoch
    const nav = shownNav()
    const v = normalizeISO(props.value)
    const min = normalizeISO(props.min)
    const max = normalizeISO(props.max)
    const raw = nav !== null && nav.epoch === epoch
      ? nav.month.y * 12 + nav.month.m
      : v !== undefined
        ? monthIndexOf(v)
        : prev !== undefined
          ? prev.y * 12 + prev.m
          : initialIndex
    const idx = clampMonthIndex(raw, min, max)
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
  const gridFocused = signal(false)
  /** The active day's external-sync key: shown month, selection, bounds and disabled days. */
  const activeSyncKey = () => [
    shown().y,
    shown().m,
    selected() ?? '',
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
  // The shown month's day cells by ISO. A ref is only good for the grid render that recorded it: a
  // shown-month change replaces every cell, so a ref kept from an earlier visit names an unmounted
  // node, and focusing it drops the DOM focus to BODY on the web — the grid blurs and its key table
  // goes with it. `nodesMonth` is the shown index the record belongs to.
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
    // A cell of the shown month that is not mounted yet (a new month) takes the focus from its own ref
    // callback; a recorded ref from another month is never trusted.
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
    recordCell,
    focusISO,
    showIndex,
    stepMonth,
    atStart,
    atEnd,
  }
}

export type PickerGridModel = ReturnType<typeof createPickerGridModel>
