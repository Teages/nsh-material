/**
 * MD3 date range picker: the 7×6 day grid with endpoint circles, the in-range
 * band and a today outline — its range header, month/year dropdowns, calendar
 * keyboard table and the modal dialog that hosts it.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {DateRangePicker.kt,DatePicker.kt}
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   DatePickerModalTokens.kt
 *
 * The family ships two surfaces, both on the same grid:
 * - `DateRangePicker` — the month grid with its RANGE HEADER (the hub's
 *   range anatomy "Headline" / "Selected date range"; androidx's
 *   `DateRangePickerDefaults.DateRangePickerHeadline` is a polite live region
 *   naming the start and the end, DateRangePicker.kt:414-522), the month/year
 *   dropdowns (date-pickers/accessibility.md §Labeling elements "Month and
 *   year dropdowns | “{label}” | Button"), and the calendar keyboard table
 *   (§Keyboard navigation) as ONE Tab stop. The keyboard movement and its key
 *   table live in ../date-picker/keyboard.ts — shared with the date picker's
 *   grid, because both publish the same table and `foundation/roving-focus.ts`
 *   is a flat ±1 list that cannot express Home/End = the month's first/last
 *   DAY or Page Up/Down = months (see that module's header).
 * - `DateRangePickerDialog` (./dialog.tsx) — the modal range picker
 *   (guidelines §Modal date picker "On compact breakpoints, such as mobile, a
 *   full-screen modal date picker is recommended ... They're often used for
 *   selecting a date range") on the audited native modal layer
 *   (foundation/modal-surface.tsx), with the header, the calendar/input mode
 *   switch (accessibility.md §Use cases "the date input option should be
 *   available using the edit icon"), the two MM/DD/YYYY fields (the date
 *   picker's shared `createDateInputState`: format on Enter/blur, never while
 *   typing — §Accessible date input) and the text-button actions.
 *
 * The selection is controlled; see the RANGE STATE MACHINE below for the press
 * transitions and ./tokens.ts for every token source.
 */

import type { ViewRef } from 'nsh'

import type { AnimatedColor, ComponentTokenTree, StaticColor } from '../../foundation/token/component-tokens'

import type { CalendarMoveKey } from '../date-picker'
import type { DateRangePickerTokenContract } from './tokens'
import {
  announce,
  cleanup,
  effect,
  keymap,
  platform,
  setAccessibilityFocus,
  signal,
  Text,
  untracked,
  View,
} from 'nsh'
import {
  clampMonthIndex,
  daysInMonth,
  formatLongISO,
  isoOf,
  isSelectableISO,
  MONTH_NAMES,
  monthIndexOf,
  noonDate,
  normalizeISO,
  parseISODate,
  todayISO,
  WEEKDAY_LETTERS,
  WEEKDAY_NAMES,
} from '../../foundation/calendar'
import { Icon } from '../../foundation/icon'
import { createRipple } from '../../foundation/ripple'
import { hitSlopForTarget, springTransition, stateLayerBackground, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { IconButton } from '../button'
import {
  bindCalendarKeys,
  CALENDAR_GRID_HINT,
  calendarFirstEnabled,
  calendarNearestEnabled,
  calendarStep,
  MENU_BUTTON_HEIGHT,
  MENU_BUTTON_SHAPE,
  MODAL_NAV_ROW_HEIGHT,
  monthIndexOfDate,
} from '../date-picker'
import { Menu, MenuItem } from '../menu'
// The range header (headline) lives in ./headline.tsx so the dialog can import
// it without a cycle through this module.
import { DateRangeHeadline } from './headline'

import {
  DATE_RANGE_PICKER_TOKEN_NAME,
  DATE_RANGE_PICKER_TOKENS,

} from './tokens'

export { DateRangePickerDialog } from './dialog'

export interface DateRangePickerProps {
  /** Range start as a local ISO `"YYYY-MM-DD"` string; `undefined` = unset. */
  start?: string
  /** Range end (inclusive) as a local ISO string; `undefined` = unset. */
  end?: string
  /**
   * Called with the next range state on every accepted day press (the
   * state machine in this file's header defines the transitions).
   */
  onChange?: (range: { start?: string, end?: string }) => void
  /** Earliest selectable date (inclusive); clamps navigation too. */
  min?: string
  /** Latest selectable date (inclusive); clamps navigation too. */
  max?: string
  /**
   * Dates that cannot be picked as endpoints (a range may still span
   * them — DECISION in this file's header).
   */
  disabledDates?: string[]
  /** First day of week: 0 = Sunday (default), 1 = Monday (v1 convention). */
  startWeekday?: 0 | 1
  /**
   * The header label above the start–end headline (the range anatomy's
   * "Supporting text"; the dialog passes its own title). Default "Select date
   * range". Ignored when `header` is false.
   */
  headline?: string
  /**
   * Draws the range header above the grid: the hub's range anatomy
   * "Headline" / "Selected date range" and androidx's default headline
   * (`DateRangePickerDefaults.DateRangePickerHeadline`, DateRangePicker.kt
   * 414-522 — a polite live region naming the start and the end). On by
   * default, as upstream; `false` keeps the bare grid.
   */
  header?: boolean
  /**
   * Moves the screen-reader and keyboard focus onto the grid's active day when
   * the grid mounts (the dialog's opening focus: androidx's
   * `rangePickerTopFocusTarget` lands on the selected/current day).
   */
  focusOnMount?: boolean
  testID?: string
  /** Extra classes for the root, merged after the component's own. */
  class?: string
  /** Style passthrough for the root. */
  style?: any
}

const GRID_COLUMNS = 7
/** The modal range grid is a constant six weeks (androidx RangeCalendar). */
const GRID_WEEKS = 6
const WEEKDAY_CELL = 40
const HEADER_GAP = 4
const HEADER_SPACE_BELOW = 4
/** The dropdown panels' ceiling (the date-picker's in-place menus use 320). */
const MENU_MAX_HEIGHT = 320

/**
 * Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ported ink.
 */
const IS_ANDROID = platform.os === 'android'

/**
 * The colors of one day cell, resolved through the theme roles.
 * Exported because the headless tests can only read TEXT spans
 * (spanStyle) while the cell fill, the band and the state layers draw on
 * Views — probe Texts can bind this same resolver; the CDP probe is the
 * visual cross-check. Precedence is
 * the androidx dayContentColor order: selected > inRange > today >
 * unselected. `tokens` is the component token tree (md.comp.date-range-picker.*)
 * — the component passes the tree it bound in its body. Pure data
 * resolution: call it inside JSX/computed when it must be reactive.
 */
export function dateRangePickerColors(
  state: {
    selected?: boolean
    inRange?: boolean
    today?: boolean
    disabled?: boolean
  },
  tokens: ComponentTokenTree<DateRangePickerTokenContract>,
): {
  /** The day number's color (the cell Text's animatable slot). */
  label: AnimatedColor
  /**
   * The cell fill: the endpoint circle (primary), the in-range band
   * (secondary-container) or null = transparent (the surface shows
   * through). STATIC: every non-null fill is also pre-blended into the
   * hover/focus composite (`stateLayerBackground`).
   */
  container: StaticColor | null
  /**
   * The state-layer/ink color — consumed through `withAlpha`, `ripple.ink`
   * and the composite (static).
   */
  layer: StaticColor
  /**
   * The today outline color (`borderColor`, animatable), or null when no
   * outline draws (androidx Day: `today && !selected`, regardless of
   * enabled/in-range).
   */
  outline: AnimatedColor | null
} {
  const selected = state.selected ?? false
  const inRange = state.inRange ?? false
  const today = state.today ?? false
  const layerFor = () =>
    selected
      ? tokens.date.selected.hover.stateLayer.color()
      : inRange
        ? tokens.date.inRange.hover.stateLayer.color()
        : today
          ? tokens.date.today.hover.stateLayer.color()
          : tokens.date.unselected.hover.stateLayer.color()
  if (state.disabled) {
    // androidx dayContentColor: selected && !enabled takes the disabled
    // SELECTED content color; every other disabled cell (in-range, today,
    // plain) takes the plain disabled color. The band container stays
    // full-alpha (no disabled row in either source — tokens.date.disabled).
    return {
      label: selected
        ? tokens.date.disabled.selectedContent()
        : tokens.date.disabled.labelText.color(),
      container: selected
        ? tokens.date.disabled.selectedContainer()
        : inRange
          ? tokens.rangeSelection.activeIndicator.container.color()
          : null,
      // Unused while disabled (the engine skips hover/focus/active);
      // reported for completeness.
      layer: layerFor(),
      outline:
        today && !selected
          ? tokens.date.today.container.outline.color()
          : null,
    }
  }
  if (selected) {
    return {
      label: tokens.date.selected.labelText.color(),
      container: tokens.date.selected.container.color(),
      layer: layerFor(),
      outline: null,
    }
  }
  if (inRange) {
    return {
      label: tokens.date.inRange.labelText.color(),
      container: tokens.rangeSelection.activeIndicator.container.color(),
      layer: layerFor(),
      outline: today
        ? tokens.date.today.container.outline.color()
        : null,
    }
  }
  if (today) {
    return {
      label: tokens.date.today.labelText.color(),
      container: null,
      layer: layerFor(),
      outline: tokens.date.today.container.outline.color(),
    }
  }
  return {
    label: tokens.date.unselected.labelText.color(),
    container: null,
    layer: layerFor(),
    outline: null,
  }
}

/** A 40dp day cell payload; `null` = blank slot outside the shown month. */
type DaySlot = { iso: string, day: number } | null

/**
 * One day cell: the press host (ink ripple, state layers, disabled
 * gating) and the selection visuals for a single day. A COMPONENT, not an
 * inline render, so its body — and its ripple instance — runs once per
 * mount instead of once per parent re-evaluation (a fresh ripple per
 * selection change would cut a running ink mid-press). Props are read
 * through `props.` inside JSX/accessors: every reactive read stays
 * reactive (jsx-and-components.md — never destructure in the param list).
 */
function DayCell(props: {
  /** The cell's local ISO date (normalized upstream, static per cell). */
  iso: string
  /** The day number shown. */
  day: number
  /** Today as a local ISO string (the picker's mount-time today). */
  today: string
  /** Range endpoints, normalized or undefined — reactive. */
  start?: string
  end?: string
  /** Selection constraints, normalized or undefined — reactive. */
  min?: string
  max?: string
  disabledDates?: string[]
  /** One Tab stop per grid: only the grid's active day is keyboard-focusable. */
  tabStop?: boolean
  ref?: (node: ViewRef) => void
  onFocus?: () => void
  onBlur?: () => void
  /** The range state machine's accept path (DateRangePicker.pressDay). */
  onSelect: (iso: string) => void
  testID?: string
}) {
  const ripple = createRipple()
  // The reading scope for the cell's color transition.
  const md = useMaterialTheme()
  /**
   * This component's tokens (md.comp.date-range-picker.*), bound to the
   * nearest theme — each cell resolves the same paths an override reads.
   */
  const tokens = useCompTokens<DateRangePickerTokenContract>(
    DATE_RANGE_PICKER_TOKEN_NAME,
    DATE_RANGE_PICKER_TOKENS,
  )

  /**
   * The cell size/shape come from the hub's `date.container.*` rows, so an
   * override reaches the real layout, not just a probe tree.
   */
  const cellSize = () => tokens.date.container.width()
  const cellHeight = () => tokens.date.container.height()

  // 48dp target, vertical only (the connected-segmented-button ruling —
  // a symmetric slop would push the target into the flush neighbors).
  const verticalSlop = (): { top: number, bottom: number } | undefined => {
    const v = hitSlopForTarget(cellSize(), cellHeight())
    return v === undefined
      ? undefined
      : { top: v, bottom: v }
  }

  // The cell's state accessors — called from JSX so selection/constraint
  // and theme changes re-resolve (reactivity rule).
  const startHit = () => props.iso === props.start
  const endHit = () => props.iso === props.end
  const band = () => !startHit() && !endHit() && props.start !== undefined && props.end !== undefined && props.iso > props.start! && props.iso < props.end!
  const enabled = () => isSelectableISO(props.iso, props.min, props.max, props.disabledDates)
  const colors = () =>
    dateRangePickerColors(
      {
        selected: startHit() || endHit(),
        inRange: band(),
        today: props.iso === props.today,
        disabled: !enabled(),
      },
      tokens,
    )

  /**
   * a11y: long date + range role hint + ", today" (the header's a11y
   * block; androidx dayContentDescription stack).
   */
  const label = () => {
    const s = startHit()
    const e = endHit()
    const hint = s
      ? e
        ? 'selected range start and end'
        : 'start of selected range'
      : e
        ? 'end of selected range'
        : band()
          ? 'in selected range'
          : undefined
    const todaySuffix = props.iso === props.today
      ? ', today'
      : ''
    return hint === undefined
      ? `${formatLongISO(props.iso)}${todaySuffix}`
      : `${formatLongISO(props.iso)}, ${hint}${todaySuffix}`
  }

  // The today ring draws on band and disabled cells too (androidx Day:
  // border when today && !selected — data todayOutline.appliesWhen).
  const outlineColor = () => colors().outline

  return (
    <View
      // Always a function: the compiler writes anything a ref is not (a
      // signal or a function) back into `props`, which is read-only.
      ref={node => props.ref?.(node)}
      role="button"
      focusable={props.tabStop}
      onFocus={props.onFocus}
      onBlur={props.onBlur}
      disabled={!enabled()}
      onPress={enabled()
        ? () => props.onSelect(props.iso)
        : undefined}
      accessibilityLabel={label()}
      accessibilityState={{ selected: startHit() || endHit(), disabled: !enabled() }}
      hitSlop={verticalSlop()}
      testID={props.testID}
      onTouchStart={(e) => {
        if (enabled())
          ripple.touchProps.onTouchStart(e)
      }}
      onPressDown={(e) => {
        if (enabled())
          ripple.touchProps.onPressDown(e)
      }}
      onPressUp={ripple.touchProps.onPressUp}
      onLayout={ripple.touchProps.onLayout}
      android={{
        ripple: {
          // The cell's layer role at the pressed alpha
          // (comp.dateRangePicker.date.pressed.stateLayer.opacity).
          color: withAlpha(colors().layer, tokens.date.pressed.stateLayer.opacity()),
          foreground: true,
        },
      }}
      style={[
        {
          width: cellSize(),
          height: cellHeight(),
          alignItems: 'center',
          justifyContent: 'center',
          // Band cells clip SQUARE so the per-cell band tiles seamlessly
          // (data band.shapeNote); every other cell is the 40dp circle.
          borderRadius: band()
            ? 0
            : cornerRadiusFrom(md, tokens.date.container.shape(), cellSize()),
          backgroundColor: colors().container ?? undefined,
          borderWidth:
            outlineColor() !== null
              ? tokens.date.today.container.outline.width()
              : 0,
          borderColor: outlineColor() ?? undefined,
          transitionProperty: 'backgroundColor, borderColor',
          ...springTransition(springFrom(md, 'defaultEffects'), bezierFrom(md, 'standard')),
          overflow: 'hidden',
        },
      ]}
      hoverStyle={{
        backgroundColor: stateLayerBackground(
          colors().container,
          colors().layer,
          tokens.date.hover.stateLayer.opacity(),
        ),
      }}
      focusStyle={{
        backgroundColor: stateLayerBackground(
          colors().container,
          colors().layer,
          tokens.date.focus.stateLayer.opacity(),
        ),
      }}
    >
      {/* The pressed ink (non-Android): clipped by this cell's own frame
          (overflow:hidden above; square on band cells). */}
      {IS_ANDROID
        ? null
        : ripple.ink(colors().layer)}
      <Text style={[
        tokens.date.labelText.type(),
        { color: colors().label },
      ]}
      >
        {props.day}
      </Text>
    </View>
  )
}

export { DateRangeHeadline }
export type { DateRangePickerDialogProps } from './dialog-types'
export * from './tokens'

/**
 * Docked month grid for a start→end range. The selection is controlled;
 * see the header's RANGE STATE MACHINE for the press transitions and the
 * data for every token source.
 */
export function DateRangePicker(props: DateRangePickerProps) {
  const tokens = useCompTokens<DateRangePickerTokenContract>(
    DATE_RANGE_PICKER_TOKEN_NAME,
    DATE_RANGE_PICKER_TOKENS,
  )
  // The dropdown pills resolve their corner through the theme (corner.full).
  const md = useMaterialTheme()
  const startWd = () => props.startWeekday ?? 0
  const today = todayISO() // local date when the picker mounted
  const startDate = () => normalizeISO(props.start)
  const endDate = () => normalizeISO(props.end)

  // androidx's DateRangePickerHeadline is a polite live region
  // (DateRangePicker.kt:517-518: liveRegion = Polite, contentDescription =
  // "$start, $end"); this grid has no visual headline, so the same state change
  // is announced here. The mount values are recorded so an existing range does
  // not announce on mount; a start without an end tells the user what to do.
  let announcedStart = normalizeISO(props.start)
  let announcedEnd = normalizeISO(props.end)
  effect(() => {
    const s = normalizeISO(props.start)
    const e = normalizeISO(props.end)
    if (s === announcedStart && e === announcedEnd)
      return
    announcedStart = s
    announcedEnd = e
    if (s === undefined && e === undefined) {
      announce('Date range cleared. Select start date.')
      return
    }
    if (s !== undefined && e === undefined) {
      announce(`Start date ${formatLongISO(s)}. Select end date.`)
      return
    }
    if (s !== undefined && e !== undefined)
      announce(`Start date ${formatLongISO(s)}. End date ${formatLongISO(e)}.`)
  })

  // Shown month, anchored on the range (end when complete, else start,
  // else today) and clamped into [min, max]. Kept as a separate signal:
  // navigating never touches the selection.
  const initialIndex = clampMonthIndex(
    monthIndexOf(endDate() ?? startDate() ?? todayISO()),
    normalizeISO(props.min),
    normalizeISO(props.max),
  )
  const shown = signal({
    y: Math.floor(initialIndex / 12),
    m: ((initialIndex % 12) + 12) % 12,
  })

  // Follow external changes to `start` OR `end` OR the boundaries (e.g. a
  // caller resetting the range): jump to the anchor's month, clamped as
  // above. Day presses only ever target the shown month, so this sync is
  // a no-op during normal selection; `untracked` keeps this effect's deps
  // to the three props (reactivity.md).
  effect(() => {
    const anchor = endDate() ?? startDate() ?? todayISO()
    const d = parseISODate(anchor)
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

  const stepMonth = (delta: number) => {
    shown.update(({ y, m }) => {
      const idx = y * 12 + m + delta
      return {
        y: Math.floor(idx / 12),
        m: ((idx % 12) + 12) % 12,
      }
    })
  }

  // Navigation bounds: cannot page before min's month or after max's month.
  const atStart = () => {
    const lo = normalizeISO(props.min)
    return lo !== undefined && shownIndex() <= monthIndexOf(lo)
  }
  const atEnd = () => {
    const hi = normalizeISO(props.max)
    return hi !== undefined && shownIndex() >= monthIndexOf(hi)
  }

  // ── The grid's roving focus + keyboard table ────────────────────────
  // One Tab stop for the whole grid (the a11y page's keyboard table); the
  // movement model is the shared calendar table in ../date-picker/keyboard.ts
  // (Home/End = the month's first/last DAY, Page Up/Down = months,
  // Shift+Page = years), so the range grid's keys and the date picker's
  // cannot drift. `foundation/roving-focus.ts` is a flat ±1 list and cannot
  // express those steps; only its one-Tab-stop pattern is reused.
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
  const activeISO = signal<string | undefined>(seedActive())
  /** The active day's day-of-month (the dropdowns keep it across months). */
  const dayOfActive = () =>
    parseISODate(activeISO() ?? startDate() ?? endDate() ?? todayISO())?.getDate() ?? 1
  const gridFocused = signal(false)
  let monthButtonNode: ViewRef | undefined
  let yearButtonNode: ViewRef | undefined
  // Leave the grid explicitly before moving the focus (the date-picker's
  // rule: a programmatic focus() does not deliver onBlur on every platform,
  // and the grid's keymap must be gone before the next Enter can activate a
  // dropdown item).
  const focusMonthButton = () => {
    gridFocused.set(false)
    monthButtonNode?.focus()
  }
  const focusYearButton = () => {
    gridFocused.set(false)
    yearButtonNode?.focus()
  }
  const pendingFocus = signal<string | undefined>(undefined)
  const nodes: Record<string, ViewRef | undefined> = {}
  let lastActiveKey = ''

  // Follow external selection/constraint/shown-month changes while the focus
  // is outside the grid (the date-picker's rule); a cross-month arrow keeps
  // the exact day it landed on.
  effect(() => {
    const key = [
      shown().y,
      shown().m,
      startDate() ?? '',
      endDate() ?? '',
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

  /** Show a month index and focus its day (the dropdowns' navigation). */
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

  /** One keyboard-table step through the shared movement model. */
  const applyCalendarKey = (key: CalendarMoveKey) => {
    const step = calendarStep(
      key,
      {
        activeISO: activeISO() ?? startDate() ?? endDate() ?? todayISO(),
        shownIndex: shownIndex(),
        today: todayISO(),
      },
      boundsOf(),
    )
    if (step === undefined)
      return
    if (step.shownIndex !== shownIndex()) {
      shown.set({
        y: Math.floor(step.shownIndex / 12),
        m: ((step.shownIndex % 12) + 12) % 12,
      })
    }
    if (step.iso !== undefined) {
      activeISO.set(step.iso)
      focusISO(step.iso)
    }
  }

  // ── Month/year dropdowns ────────────────────────────────────────────
  // The a11y table's "Month and year dropdowns | “{label}” | Button": two
  // buttons naming the shown month and year, each expanding an in-place
  // Menu (androidx's year picker is an in-place pane inside the picker;
  // the date-picker family pinned the same surface — see its keyboard doc).
  // Choosing a row only navigates the shown window; the selection is
  // untouched.
  const monthOpen = signal(false)
  const yearOpen = signal(false)
  const showMonth = (m: number) => {
    showIndexAt(shown().y * 12 + m, dayOfActive())
    monthOpen.set(false)
  }
  const showYear = (y: number) => {
    showIndexAt(
      clampMonthIndex(y * 12 + shown().m, normalizeISO(props.min), normalizeISO(props.max)),
      dayOfActive(),
    )
    yearOpen.set(false)
  }
  const monthAvailable = (m: number) =>
    clampMonthIndex(shown().y * 12 + m, normalizeISO(props.min), normalizeISO(props.max))
    === shown().y * 12 + m
  /** androidx DatePickerDefaults.YearRange = 1900..2100; min/max narrow it. */
  const YEAR_START = 1900
  const YEAR_END = 2100
  const yearBounds = () => {
    const lo = normalizeISO(props.min)
    const hi = normalizeISO(props.max)
    return {
      start: lo === undefined
        ? YEAR_START
        : Math.max(YEAR_START, parseISODate(lo)!.getFullYear()),
      end: hi === undefined
        ? YEAR_END
        : Math.min(YEAR_END, parseISODate(hi)!.getFullYear()),
    }
  }
  const years = (): number[] => {
    const { start, end } = yearBounds()
    const out: number[] = []
    for (let y = start; y <= end; y++) out.push(y)
    return out
  }

  /**
   * `grid.weeks` × 7 slots for the shown month; leading/trailing blanks
   * pad the weeks (the constant grid keeps the height stable).
   */
  const slots = (): DaySlot[] => {
    const { y, m } = shown()
    const firstWeekday = noonDate(y, m, 1).getDay()
    const offset = (firstWeekday - startWd() + 7) % 7
    const total = daysInMonth(y, m)
    const out: DaySlot[] = []
    for (let i = 0; i < GRID_WEEKS * GRID_COLUMNS; i++) {
      const day = i - offset + 1
      out.push(day >= 1 && day <= total
        ? {
            iso: isoOf(noonDate(y, m, day)),
            day,
          }
        : null)
    }
    return out
  }

  /** The RANGE STATE MACHINE from the header, one press at a time. */
  const pressDay = (iso: string) => {
    const s = startDate()
    if (s === undefined) {
      props.onChange?.({ start: iso, end: undefined })
    }
    else if (endDate() === undefined) {
      if (iso < s)
        props.onChange?.({ start: iso, end: undefined }) // earlier → restart
      else if (iso > s)
        props.onChange?.({ start: s, end: iso }) // later → complete
      else props.onChange?.({ start: undefined, end: undefined }) // same → clear
    }
    else {
      props.onChange?.({ start: iso, end: undefined }) // complete → fresh start
    }
  }

  const activateActive = () => {
    const iso = activeISO()
    if (iso === undefined || !enabledISO(iso))
      return
    pressDay(iso)
  }

  // The table is bound only while a day holds the keyboard focus and no
  // dropdown covers the grid (keymap is app-wide).
  effect(() => {
    if (!gridFocused() || monthOpen() || yearOpen())
      return
    const unbind = bindCalendarKeys({
      onMove: applyCalendarKey,
      onFocusMonth: focusMonthButton,
      onFocusYear: focusYearButton,
      onActivate: activateActive,
    })
    cleanup(unbind)
    // Space is not in the hub's table but is the standard button-activation
    // key, so a focused day selects its endpoint with it too.
    const unbindSpace = keymap.bind('space', () => activateActive())
    cleanup(unbindSpace)
  })

  // The dialog's opening focus: the selected/current day (androidx's
  // rangePickerTopFocusTarget). The cells do not exist when the body runs, so
  // the focus is taken from the ACTIVE cell's ref callback (the pendingFocus
  // mechanism below), once per mount; the inline grid never opts in.
  let mountedFocusDone = false
  const focusOnMountNow = (iso: string, node: ViewRef) => {
    if (!props.focusOnMount || mountedFocusDone || iso !== activeISO())
      return
    mountedFocusDone = true
    gridFocused.set(true)
    setAccessibilityFocus(node)
    node.focus()
  }

  const chevron = (dir: 'back' | 'forward') => (
    <Icon
      name={dir === 'back'
        ? 'arrow-back'
        : 'arrow-forward'}
      size={20}
    />
  )

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        { width: GRID_COLUMNS * tokens.date.container.width(), flexDirection: 'column' },
        props.style,
      ]}
    >
      {props.header === false
        ? null
        : (
            <DateRangeHeadline
              start={startDate()}
              end={endDate()}
              label={props.headline ?? 'Select date range'}
              testID={props.testID
                ? `${props.testID}-headline`
                : undefined}
            />
          )}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          columnGap: HEADER_GAP,
          height: MODAL_NAV_ROW_HEIGHT,
          paddingBottom: HEADER_SPACE_BELOW,
        }}
      >
        {/* The menu triggers and their panels share one RELATIVE container
            with a z-index above the grid (the date-picker's nav row): the
            in-place Menu panel is absolutely positioned from its parent, so
            without it the panel's rows would not be hit where they draw. */}
        <View
          class="relative"
          style={{
            flex: 1,
            flexDirection: 'row',
            zIndex: 30,
            columnGap: 2,
          }}
        >
          <View
            ref={(node) => {
              monthButtonNode = node
            }}
            role="button"
            focusable
            accessibilityLabel={MONTH_NAMES[shown().m]}
            accessibilityState={{
              expanded: monthOpen(),
            }}
            hitSlop={hitSlopForTarget(MENU_BUTTON_HEIGHT, MENU_BUTTON_HEIGHT)}
            tooltip={<Text>Month list (Shift + M)</Text>}
            onPress={() => monthOpen.update(v => !v)}
            testID={props.testID
              ? `${props.testID}-month`
              : undefined}
            style={{
              height: MENU_BUTTON_HEIGHT,
              borderRadius: cornerRadiusFrom(md, MENU_BUTTON_SHAPE, MENU_BUTTON_HEIGHT),
              justifyContent: 'center',
              paddingLeft: 12,
              paddingRight: 8,
            }}
          >
            <Text
              accessibilityElementsHidden
              style={[
                tokens.rangeSelection.month.subhead.type(),
                {
                  color: tokens.rangeSelection.month.subhead.color(),
                },
              ]}
            >
              {MONTH_NAMES[shown().m]}
            </Text>
          </View>
          <View
            ref={(node) => {
              yearButtonNode = node
            }}
            role="button"
            focusable
            accessibilityLabel={String(shown().y)}
            accessibilityState={{
              expanded: yearOpen(),
            }}
            hitSlop={hitSlopForTarget(MENU_BUTTON_HEIGHT, MENU_BUTTON_HEIGHT)}
            tooltip={<Text>Year list (Shift + Y)</Text>}
            onPress={() => yearOpen.update(v => !v)}
            testID={props.testID
              ? `${props.testID}-year`
              : undefined}
            style={{
              height: MENU_BUTTON_HEIGHT,
              borderRadius: cornerRadiusFrom(md, MENU_BUTTON_SHAPE, MENU_BUTTON_HEIGHT),
              justifyContent: 'center',
              paddingLeft: 8,
              paddingRight: 8,
            }}
          >
            <Text
              accessibilityElementsHidden
              style={[
                tokens.rangeSelection.month.subhead.type(),
                {
                  color: tokens.rangeSelection.month.subhead.color(),
                },
              ]}
            >
              {shown().y}
            </Text>
          </View>
        </View>
        <View tooltip={<Text>Previous month (Page Up)</Text>}>
          <IconButton
            variant="standard"
            icon={chevron('back')}
            accessibilityLabel="Previous month"
            disabled={atStart()}
            onPress={() => stepMonth(-1)}
            testID={props.testID
              ? `${props.testID}-prev`
              : undefined}
          />
        </View>
        <View tooltip={<Text>Next month (Page Down)</Text>}>
          <IconButton
            variant="standard"
            icon={chevron('forward')}
            accessibilityLabel="Next month"
            disabled={atEnd()}
            onPress={() => stepMonth(1)}
            testID={props.testID
              ? `${props.testID}-next`
              : undefined}
          />
        </View>
        {/* In-place panels inside the picker (androidx's year picker is an
            in-place pane; the anchored Overlay's rows are not pointer-pressable
            in the headless harness — the date-picker family's finding). */}
        <Menu
          open={monthOpen()}
          onDismiss={() => monthOpen.set(false)}
          scrollable
          maxHeight={MENU_MAX_HEIGHT}
          testID={props.testID
            ? `${props.testID}-month-menu`
            : undefined}
        >
          {MONTH_NAMES.map((name, index) => (
            <MenuItem
              label={name}
              selected={shown().m === index}
              disabled={!monthAvailable(index)}
              onPress={() => showMonth(index)}
              testID={props.testID
                ? `${props.testID}-month-item-${index}`
                : undefined}
            />
          ))}
        </Menu>
        <Menu
          open={yearOpen()}
          onDismiss={() => yearOpen.set(false)}
          scrollable
          maxHeight={MENU_MAX_HEIGHT}
          testID={props.testID
            ? `${props.testID}-year-menu`
            : undefined}
        >
          {yearOpen()
            ? years().map(year => (
                <MenuItem
                  label={String(year)}
                  selected={shown().y === year}
                  onPress={() => showYear(year)}
                  testID={props.testID
                    ? `${props.testID}-year-item-${year}`
                    : undefined}
                />
              ))
            : null}
        </Menu>
      </View>
      <View
        role="grid"
        accessibilityHint={CALENDAR_GRID_HINT}
        testID={props.testID
          ? `${props.testID}-grid`
          : undefined}
      >
        {/* Weekday headers: role row/columnheader per the hub labeling
            table; the letters rotate with startWeekday, the a11y labels
            carry the full weekday names (the S/T disambiguation). */}
        <View role="row" style={{ flexDirection: 'row' }}>
          {WEEKDAY_LETTERS.map((_, i) => (
            <View
              role="columnheader"
              accessibilityLabel={WEEKDAY_NAMES[(i + startWd()) % 7]}
              style={{
                width: WEEKDAY_CELL,
                height: WEEKDAY_CELL,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={[
                tokens.weekdays.labelText.type(),
                {
                  color: tokens.weekdays.labelText.color(),
                },
              ]}
              >
                {WEEKDAY_LETTERS[(i + startWd()) % 7]}
              </Text>
            </View>
          ))}
        </View>
        {slots()
          .reduce<DaySlot[][]>((rows, slot, i) => {
            if (i % GRID_COLUMNS === 0)
              rows.push([])
            rows[rows.length - 1]!.push(slot)
            return rows
          }, [])
          .map(week => (
            <View role="row" style={{ flexDirection: 'row' }}>
              {week.map(slot =>
                slot === null
                  ? (
                      <View
                        role="none"
                        style={{
                          width: tokens.date.container.width(),
                          height: tokens.date.container.height(),
                        }}
                      />
                    )
                  : (
                      <DayCell
                        iso={slot.iso}
                        day={slot.day}
                        today={today}
                        start={startDate()}
                        end={endDate()}
                        min={normalizeISO(props.min)}
                        max={normalizeISO(props.max)}
                        disabledDates={props.disabledDates}
                        tabStop={activeISO() === slot.iso}
                        ref={(node) => {
                          nodes[slot.iso] = node
                          if (pendingFocus() === slot.iso) {
                            pendingFocus.set(undefined)
                            node.focus()
                          }
                          focusOnMountNow(slot.iso, node)
                        }}
                        onFocus={() => {
                          activeISO.set(slot.iso)
                          gridFocused.set(true)
                        }}
                        onBlur={() => gridFocused.set(false)}
                        onSelect={pressDay}
                        testID={props.testID
                          ? `${props.testID}-day-${slot.iso}`
                          : undefined}
                      />
                    ),
              )}
            </View>
          ))}
      </View>
    </View>
  )
}
