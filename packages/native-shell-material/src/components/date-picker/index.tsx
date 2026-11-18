/**
 * MD3 date pickers: `DatePicker` (the docked calendar), `DatePickerDialog` (the
 * modal calendar over a scrim) and `DatePickerInputDialog` (the modal text-entry
 * surface). Each surface reads only its own token group —
 * `comp.datePicker.docked.*`, `comp.datePicker.modal.*` and the separate
 * `comp.dateInput.modal.*` — so the sets stay independently overridable.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {DatePicker,DatePickerDialog,DateInput}.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {DatePickerModal,DateInputModal}Tokens.kt
 */

import type { InputRef, Signal, ViewRef } from 'nsh'
import type { TimingPairing } from '../../foundation/motion'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'

import type { CalendarMoveKey } from './keyboard'
import type { DateInputTokenContract, DatePickerDateTokenContract, DatePickerTokenContract } from './tokens'
import {
  cleanup,
  createMotion,
  effect,
  Keyboard,
  keymap,
  Scroll,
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

import { createSpringFade, enterOverlayFrom, exitOverlayFrom, specFromCurrent } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { blend, hitSlopForTarget, springTransition, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { Button, IconButton } from '../button'
import { Divider } from '../divider'
import { TextField } from '../text-field'
import { Tooltip } from '../tooltip'
// Design-data view + pure color resolvers live in ./data.
import {
  datePickerDayColors,
  GRID_HORIZONTAL_PADDING,
  IS_ANDROID,
  MENU_BUTTON_HEIGHT,
  MENU_BUTTON_SHAPE,
  MENU_LIST_ITEM_HEIGHT,
  MODAL_HEADLINE_PADDING,
  MODAL_NAV_ROW_HEIGHT,
  MODAL_TITLE_PADDING,
  NAV_TARGET,
} from './data'
import {
  bindCalendarKeys,
  CALENDAR_GRID_HINT,
  calendarFirstEnabled,
  calendarNearestEnabled,
  calendarStep,
} from './keyboard'
import {
  DATE_INPUT_TOKEN_NAME,
  DATE_INPUT_TOKENS,
  DATE_PICKER_TOKEN_NAME,
  DATE_PICKER_TOKENS,

} from './tokens'

// Public date-math surface, re-exported so the barrel keeps exposing these
// through ./date-picker exactly as before. The implementations live in
// ./calendar, shared with ./date-range-picker (see that module's header).
export { daysInMonth, formatLongISO, isLeapYear, isoOf, parseISODate, todayISO } from '../../foundation/calendar'

// Public surface of the split-out module (data views stay internal). The
// ENGINEERING layout constants are re-exported too: the date range picker's
// grid/header/dropdowns share the same androidx-derived geometry (one set of
// numbers, not two).
export {
  datePickerDayColors,
  GRID_HORIZONTAL_PADDING,
  IS_ANDROID,
  MENU_BUTTON_HEIGHT,
  MENU_BUTTON_SHAPE,
  MENU_LIST_ITEM_HEIGHT,
  MODAL_HEADLINE_PADDING,
  MODAL_NAV_ROW_HEIGHT,
  MODAL_TITLE_PADDING,
  NAV_TARGET,
} from './data'

// The calendar keyboard table, shared with the date range picker's grid (one
// movement model for both families — see ./keyboard.ts).
export {
  bindCalendarKeys,
  CALENDAR_GRID_HINT,
  CALENDAR_MOVE_KEYS,
  calendarDayAt,
  calendarFirstEnabled,
  calendarLastEnabled,
  calendarMoveByDays,
  calendarNearestEnabled,
  calendarStep,
  monthIndexOfDate,
} from './keyboard'
export type { CalendarBounds, CalendarKeyHandlers, CalendarMoveKey, CalendarStep } from './keyboard'

export * from './tokens'

// ---------------------------------------------------------------------------
// Shared month grid (nav row + weekday header + 6 fixed week rows) — mode
// "docked" (48dp cells, outside-month labels) for DatePicker, "modal"
// (40dp cells, blank outside-month slots) for DatePickerDialog.
// ---------------------------------------------------------------------------

/**
 * The docked picker's optional text-entry row. Omitted by default: the hub's
 * docked picker shows the field and its calendar together, while this
 * component keeps the calendar-only surface (the pre-existing geometry) and
 * opts in through this prop.
 */
export interface DatePickerFieldOptions {
  /** The field's floating label and spoken purpose (default "Date"). */
  label?: string
  /** Helper text below the field (default "MM/DD/YYYY"). */
  helperText?: string
  /** Placeholder shown while empty (default "MM/DD/YYYY"). */
  placeholder?: string
  /** Called when the field gains or loses focus. */
  onFocusChange?: (focused: boolean) => void
}

export interface DatePickerProps {
  /** Selected date as a local ISO `"YYYY-MM-DD"` string; `undefined` = none. */
  value?: string
  /**
   * Called with the newly picked ISO date (or `undefined` if the API later
   * grows a clear affordance — day presses always produce a date).
   */
  onChange?: (iso: string | undefined) => void
  /** Earliest selectable date (inclusive); clamps navigation too. */
  min?: string
  /** Latest selectable date (inclusive); clamps navigation too. */
  max?: string
  /** Dates that cannot be picked (e.g. booked-out days). */
  disabledDates?: string[]
  /** First day of week: 0 = Sunday (default), 1 = Monday (v1 convention). */
  startWeekday?: 0 | 1
  /**
   * Adds the docked picker's MM/DD/YYYY text field above the calendar. It
   * commits a complete, constraint-valid date on Enter or blur only, and
   * formats the typed buffer into MM/DD/YYYY at that same moment — never while
   * the user is typing (date-pickers/accessibility.md §Accessible date
   * input). It stays controlled by `value`/`onChange`, so the field and the
   * calendar are two live entries into the same date.
   */
  field?: DatePickerFieldOptions
  /**
   * Whether the docked calendar is mounted under `field`. `false` leaves
   * only the input (guidelines: the calendar drops down once the field is
   * focused). Omitted keeps the calendar mounted.
   */
  calendar?: boolean
  testID?: string
  /** Extra classes for the root, merged after the component's own. */
  class?: string
  /** Style passthrough for the root. */
  style?: any
}

export interface DatePickerDialogProps {
  /** Whether the dialog shows. */
  open: boolean
  /**
   * Called when the scrim is tapped or Escape pressed (closing is the
   * caller's job).
   */
  onDismiss?: () => void
  /** The committed date (local ISO `YYYY-MM-DD`); `undefined` = none. */
  value?: string
  /**
   * Called when `confirm` is pressed, with the draft (may be `undefined` —
   * confirming with nothing selected commits a clear).
   */
  onChange?: (iso: string | undefined) => void
  min?: string
  max?: string
  disabledDates?: string[]
  startWeekday?: 0 | 1
  /**
   * Dialog title (default "Select date") — rendered as the modal header's
   * supporting text above the draft display.
   */
  headline?: string
  /**
   * The commit action; its `onPress` runs after the draft is committed via
   * `onChange` (close the dialog there). Omit for a look-at-only dialog.
   */
  confirm?: { label: string, onPress: () => void }
  testID?: string
  /** Extra classes for the card, merged after the component's own. */
  class?: string
  /** Style passthrough for the card. */
  style?: any
}

/**
 * A 40/48pt grid slot; `null` = blank slot outside the shown month (modal
 * mode), `outside` = a rendered, non-interactive outside-month label
 * (docked mode — the docked set's on-surface@0.38 rows).
 */
type DaySlot = { iso: string, day: number, outside: boolean } | null

/**
 * One enabled day cell: the element's own state layers for hover/focus,
 * the ink ripple for the press, the today outline and the selected fill.
 * A static child of the week row (the MenuItem precedent): the body runs
 * once per mount, so the ripple instance lives for the row's lifetime and
 * every varying value arrives as a getter prop read inside the JSX.
 */
/**
 * The day cell's spoken name — the page's "complete date", e.g. "Monday,
 * August 17" (date-pickers/accessibility.md §Screen reader verbalizations:
 * "labels are used to enumerate the complete date … instead of just part of
 * the date"). `formatLongISO` stays the DISPLAY form ("August 17, 2025"); the
 * weekday is spoken only.
 */
function dayAccessibilityLabel(iso: string): string {
  const d = parseISODate(iso)
  return d === null
    ? iso
    : `${WEEKDAY_NAMES[d.getDay()]}, ${formatLongISO(iso)}`
}

function DayCell(props: {
  iso: string
  day: number
  selected: boolean
  today: boolean
  enabled: boolean
  /**
   * The date token group of the surface's own hub set
   * (`comp.datePicker.<docked|modal>.date.*`) — the cell reads ONLY this
   * group, so docked and modal rows stay independently overridable.
   */
  date: ComponentTokenTree<DatePickerDateTokenContract>
  onChange?: (iso: string) => void
  /** One Tab stop per grid: only the grid's active day is keyboard-focusable. */
  tabStop?: boolean
  ref?: (node: ViewRef) => void
  onFocus?: () => void
  onBlur?: () => void
  testID?: string
}) {
  const ripple = createRipple()
  const date = props.date
  // The reading scope for the day cell's color transition.
  const md = useMaterialTheme()
  const size = () => date.container.width()
  const colors = () =>
    datePickerDayColors(
      { selected: props.selected, today: props.today, disabled: !props.enabled },
      date,
    )

  /**
   * The flat state-layer composite for hover/focus: the transparent
   * unselected/today cells get the layer color at the alpha, the selected
   * primary fill a pre-blended background (theme.blend). The color is the
   * hub's per-state row (`date.<state>.stateLayer.color`).
   */
  const layered = (alpha: number, color: string): string => {
    const c = colors()
    return c.container === null
      ? withAlpha(color, alpha)
      : blend(c.container, color, alpha)
  }

  return (
    <View
      // Always a function: the compiler writes anything a ref is not (a
      // signal or a function) back into `props`, which is read-only.
      ref={node => props.ref?.(node)}
      role="button"
      disabled={!props.enabled}
      focusable={props.tabStop}
      onFocus={props.onFocus}
      onBlur={props.onBlur}
      onPress={props.enabled
        ? () => props.onChange?.(props.iso)
        : undefined}
      accessibilityLabel={dayAccessibilityLabel(props.iso)}
      accessibilityState={{ selected: props.selected, disabled: !props.enabled }}
      hitSlop={hitSlopForTarget(size(), size())}
      testID={props.testID}
      onTouchStart={(e) => {
        if (props.enabled)
          ripple.touchProps.onTouchStart(e)
      }}
      onPressDown={(e) => {
        if (props.enabled)
          ripple.touchProps.onPressDown(e)
      }}
      onPressUp={ripple.touchProps.onPressUp}
      onLayout={ripple.touchProps.onLayout}
      android={{
        ripple: {
          // The cell's state-layer color at the pressed alpha: on-surface-
          // variant plain, primary on today, on-primary on the selected
          // fill (date.<state>.pressed.state-layer.color) at the same state's
          // own opacity row (date.pressed.state-layer.opacity).
          color: withAlpha(colors().stateLayer.pressed, date.pressed.stateLayer.opacity()),
          foreground: true,
        },
      }}
      style={[
        {
          width: size(),
          height: size(),
          borderRadius: cornerRadiusFrom(md, date.container.shape(), size()),
          // date.today.container.outline.width (the ring draws only on the
          // today row, whose color/token the resolver reports).
          borderWidth: colors().outline
            ? date.today.container.outline.width()
            : 0,
          borderColor: colors().outline ?? undefined,
          backgroundColor: colors().container ?? undefined,
          alignItems: 'center',
          justifyContent: 'center',
          transitionProperty: 'backgroundColor, borderColor',
          ...springTransition(springFrom(md, 'defaultEffects'), bezierFrom(md, 'standard')),
          overflow: 'hidden',
        },
      ]}
      hoverStyle={{
        backgroundColor: layered(date.hover.stateLayer.opacity(), colors().stateLayer.hover),
      }}
      focusStyle={{
        backgroundColor: layered(date.focus.stateLayer.opacity(), colors().stateLayer.focus),
      }}
    >
      {/* The pressed ink (non-Android): clipped by this cell's own rounded
          frame (overflow:hidden above); color = the state layer's color. */}
      {IS_ANDROID
        ? null
        : ripple.ink(colors().stateLayer.pressed)}
      {/* date.label-text.type — the aggregate derived from the five columns. */}
      <Text
        // The cell's NAME is the full date (`accessibilityLabel` on the cell,
        // androidx's merged day semantics): the bare number would be a second
        // stop reading "15" beside "Sunday, June 15, 2025".
        accessibilityElementsHidden
        style={[
          date.labelText.type(),
          { color: colors().content },
        ]}
      >
        {props.day}
      </Text>
    </View>
  )
}

/**
 * The month grid shared by both pickers: the month/nav row (the docked
 * header token height; androidx MonthYearHeight on the modal), the weekday
 * header row and the fixed 6-week grid. Owns the shown-month machinery
 * (selection sync + boundary clamps — the legacy rules, boundary-tested),
 * so the docked and modal grids cannot drift.
 */
/**
 * 48dp circle for the nav arrows and the modal mode switch. The expressive
 * icon-button `sm` frame is 40; this style wins over it. `box-only` keeps
 * the glyph from taking the press away from the button on web.
 */
const NAV_TARGET_STYLE = {
  width: NAV_TARGET,
  height: NAV_TARGET,
  borderRadius: NAV_TARGET / 2,
  pointerEvents: 'box-only' as const,
}

/**
 * Escape binding for an open month/year pane. It mounts WITH the pane, so
 * its binding is newer than the dialog's and than a tooltip that appeared
 * when the trigger took focus (keymap runs only the newest).
 */
function PaneDismiss(props: { onDismiss: () => void }) {
  effect(() => {
    const unbind = keymap.bind(
      'escape',
      () => props.onDismiss(),
      { when: 'always' },
    )
    cleanup(unbind)
  })
  return <View focusable={false} accessible={false} style={{ width: 0, height: 0 }} />
}

function PickerGrid(props: {
  mode: 'docked' | 'modal'
  value?: string
  onChange?: (iso: string | undefined) => void
  min?: string
  max?: string
  disabledDates?: string[]
  startWeekday?: 0 | 1
  /** Modal only: move the screen reader onto the nav row when the grid mounts. */
  focusOnMount?: boolean
  /** Enter/Return on the active day: the modal uses this for its guarded save. */
  onActivate?: (iso: string) => void
  testID?: string
}) {
  const tokens = useCompTokens<DatePickerTokenContract>(DATE_PICKER_TOKEN_NAME, DATE_PICKER_TOKENS)
  const md = useMaterialTheme()
  const mode = props.mode
  /**
   * The `surface` selector: the grid reads ONLY the rows of its own hub set
   * (docked vs modal), so an override of one surface's date/weekdays/
   * container rows never leaks into the other.
   */
  const surface = mode === 'docked'
    ? tokens.docked
    : tokens.modal
  const date = surface.date
  const weekdays = surface.weekdays
  // Accessor functions: the reads happen inside the JSX expressions, so a
  // geometry override (or a theme swap) re-resolves them.
  const size = () => date.container.width()
  const navHeight = () =>
    mode === 'docked'
      ? tokens.docked.header.height()
      : MODAL_NAV_ROW_HEIGHT
  const today = todayISO() // local date when the grid mounted
  const selected = () => normalizeISO(props.value)
  const isEnabled = (iso: string) =>
    isSelectableISO(iso, props.min, props.max, props.disabledDates)
  // The modal dialog's OPENING FOCUS (the audited Dialog ruling: "focus should
  // automatically land on the first interactive element within the dialog"):
  // the month row's previous control, with the calendar following it. The
  // dialog surface mounts per open, so this runs once per opening; the docked
  // grid never opts in.
  let prevNode: ViewRef | undefined
  let focusedOnce = false
  effect(() => {
    if (!props.focusOnMount || focusedOnce || prevNode === undefined)
      return
    focusedOnce = true
    setAccessibilityFocus(prevNode)
  })
  const start = () => props.startWeekday ?? 0

  // Shown month, initialized from the selection (or today) and clamped into
  // [min, max] so an out-of-range seed still renders a sane month. Kept as a
  // separate signal from `value`: navigating never touches the selection.
  const initialIndex = clampMonthIndex(
    monthIndexOf(selected() ?? todayISO()),
    normalizeISO(props.min),
    normalizeISO(props.max),
  )
  const shown = signal({
    y: Math.floor(initialIndex / 12),
    m: ((initialIndex % 12) + 12) % 12,
  })

  // Follow external changes to `value` OR `min` OR `max` (e.g. a form
  // resetting the field, or a caller tightening a boundary): the shown
  // month jumps to the new selection's month, then clamps into
  // [minMonth, maxMonth] — the same rule that shapes the initial month —
  // so a boundary update also corrects an out-of-range shown month.
  // Navigation (stepMonth) does not read `value`, so free navigation is
  // unaffected. Reading `shown` via `untracked` keeps this effect's
  // dependencies to the three props only: writing a signal it also tracked
  // would re-run the effect forever (reactivity.md).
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

  /**
   * The bounds the shared calendar table navigates within (./keyboard.ts) —
   * one movement model with the date range picker's grid.
   */
  const navBounds = () => ({
    min: props.min,
    max: props.max,
    disabledDates: props.disabledDates,
  })
  const firstEnabledISO = (y: number, m: number) =>
    calendarFirstEnabled({ min: props.min, max: props.max, disabledDates: props.disabledDates }, y, m)
  const nearestEnabledISO = (y: number, m: number, day: number) =>
    calendarNearestEnabled({ min: props.min, max: props.max, disabledDates: props.disabledDates }, y, m, day)

  // The grid's roving contract is NOT rovingFocus()'s flat ±1 list: Home/End
  // are the month's first/last DAY, Page Up/Down changes the month and
  // Shift+Page changes the year. The movement and key table live in
  // ./keyboard.ts (shared with the date range picker); the grid keeps its own
  // signals and reuses rovingFocus()'s one-Tab-stop (`focusable` gated on the
  // active item) pattern.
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

  // Follow external `value`/constraint/shown-month changes while the focus is
  // outside the grid; inside, the user's keys own the active day. A cross-month
  // arrow keeps the exact day it landed on instead of snapping to the 1st.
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
    // A month change renders the target cell after this handler: the new
    // cell's ref callback consumes the request as soon as it exists.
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

  /** One keyboard-table step through the shared movement model. */
  const applyCalendarKey = (key: CalendarMoveKey) => {
    const step = calendarStep(
      key,
      {
        activeISO: activeISO() ?? selected() ?? todayISO(),
        shownIndex: shownIndex(),
        today: todayISO(),
      },
      navBounds(),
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
  const activateDay = () => {
    const iso = activeISO()
    if (iso === undefined || !isEnabled(iso))
      return
    props.onChange?.(iso)
    props.onActivate?.(iso)
  }

  // Month/year dropdowns (#2) and the shortcut destinations (#1).
  const monthOpen = signal(false)
  const yearOpen = signal(false)
  let monthButtonNode: ViewRef | undefined
  let yearButtonNode: ViewRef | undefined
  // Leave the grid explicitly before moving the focus: a programmatic
  // `focus()` across the tree is not guaranteed to deliver `onBlur` on every
  // platform, and the grid's keymap must be gone before the next Enter can
  // activate the dropdown.
  const focusMonthButton = () => {
    gridFocused.set(false)
    monthButtonNode?.focus()
  }
  const focusYearButton = () => {
    gridFocused.set(false)
    yearButtonNode?.focus()
  }
  const showMonth = (m: number) => {
    showIndex(shown().y * 12 + m, 1)
    monthOpen.set(false)
  }
  const showYear = (y: number) => {
    showIndex(
      clampMonthIndex(
        y * 12 + shown().m,
        normalizeISO(props.min),
        normalizeISO(props.max),
      ),
      1,
    )
    yearOpen.set(false)
  }
  const monthAvailable = (m: number) =>
    clampMonthIndex(shown().y * 12 + m, normalizeISO(props.min), normalizeISO(props.max))
    === shown().y * 12 + m
  // DatePickerDefaults.YearRange = 1900..2100 (DatePicker.kt:787); a
  // caller's min/max narrows it further.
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

  // The calendar's keymap is bound only while a day holds the keyboard focus
  // (keymap is app-wide) and while no dropdown covers the grid.
  effect(() => {
    if (!gridFocused() || monthOpen() || yearOpen())
      return
    const unbind = bindCalendarKeys({
      onMove: applyCalendarKey,
      onFocusMonth: focusMonthButton,
      onFocusYear: focusYearButton,
      onActivate: activateDay,
    })
    cleanup(unbind)
  })

  const closePanes = () => {
    monthOpen.set(false)
    yearOpen.set(false)
  }
  // Shortcut hints use the plain tooltip (keymap), not the view `tooltip`
  // prop: the native hint takes Escape while the trigger is focused, before
  // the pane's own binding can close it.
  const monthFocused = signal(false)
  const yearFocused = signal(false)

  // Navigation bounds: cannot page before min's month or after max's month.
  const atStart = () => {
    const lo = normalizeISO(props.min)
    return lo !== undefined && shownIndex() <= monthIndexOf(lo)
  }
  const atEnd = () => {
    const hi = normalizeISO(props.max)
    return hi !== undefined && shownIndex() >= monthIndexOf(hi)
  }

  /**
   * 42 slots for the shown month. Docked mode renders the outside-month
   * days as dimmed non-interactive labels (the docked set's outside-month
   * rows); modal mode pads with blank slots (its set has no rows for
   * them).
   */
  const slots = (): DaySlot[] => {
    const { y, m } = shown()
    const firstWeekday = noonDate(y, m, 1).getDay()
    const offset = (firstWeekday - start() + 7) % 7
    const total = daysInMonth(y, m)
    const prevM = m === 0
      ? 11
      : m - 1
    const prevY = m === 0
      ? y - 1
      : y
    const prevDays = daysInMonth(prevY, prevM)
    const nextM = m === 11
      ? 0
      : m + 1
    const nextY = m === 11
      ? y + 1
      : y
    const out: DaySlot[] = []
    for (let i = 0; i < 42; i++) {
      const day = i - offset + 1
      if (day >= 1 && day <= total) {
        out.push({
          iso: isoOf(noonDate(y, m, day)),
          day,
          outside: false,
        })
      }
      else if (mode === 'docked') {
        const dayInMonth = day < 1
          ? prevDays + day
          : day - total
        const iso
          = day < 1
            ? isoOf(noonDate(prevY, prevM, dayInMonth))
            : isoOf(noonDate(nextY, nextM, dayInMonth))
        out.push({ iso, day: dayInMonth, outside: true })
      }
      else {
        out.push(null)
      }
    }
    return out
  }

  const menuSurface = () => mode === 'docked'
    ? tokens.docked.container.color()
    : tokens.modal.container.color()
  const menuRow = (
    label: string,
    selected: boolean,
    disabled: boolean,
    onPress: () => void,
    testID: string | undefined,
  ) => (
    <View
      role="menuitem"
      focusable={!disabled}
      disabled={disabled}
      accessibilityState={{
        selected,
        ...(disabled
          ? { disabled: true }
          : {}),
      }}
      onPress={disabled ? undefined : onPress}
      testID={testID}
      style={{
        height: MENU_LIST_ITEM_HEIGHT,
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: 16,
        paddingRight: 12,
        columnGap: 12,
        backgroundColor: selected
          ? md.sys.color.surfaceVariant()
          : undefined,
        opacity: disabled ? 0.38 : 1,
      }}
    >
      <Text
        accessibilityElementsHidden
        style={[
          tokens.docked.menuButton.labelText.type(),
          {
            color: tokens.docked.menuButton.labelText.color(),
            flex: 1,
          },
        ]}
      >
        {label}
      </Text>
      {selected
        ? (
            <View style={{ pointerEvents: 'none' }}>
              <Icon name="check" size={18} color={md.sys.color.primary()} />
            </View>
          )
        : null}
    </View>
  )

  return (
    <View style={{ flexDirection: 'column' }}>
      {/* flex-row is what lays the label + chevrons side by side. GEOMETRY
          BOUNDARY: the headless harness cannot assert layout, so the row
          composition is verified visually (CDP), not headlessly. */}
      <View style={{
        height: navHeight(),
        flexDirection: 'row',
        alignItems: 'center',
      }}
      >
        {/* accessibility.md §Labeling elements: "Month and year dropdowns |
            '{label}' | Button". The old static month label is now the two
            menu triggers; the docked menu-button rows style both. */}
        <View class="relative" style={{ flex: 1, flexDirection: 'row', zIndex: 30 }}>
          <Tooltip label="Month list (Shift + M)" wrapper="neutral" reveal={monthFocused()}>
            <View
              ref={(node) => {
                monthButtonNode = node
              }}
              role="button"
              focusable={!yearOpen()}
              disabled={yearOpen()}
              accessibilityLabel={MONTH_NAMES[shown().m]}
              accessibilityState={{
                expanded: monthOpen(),
                disabled: yearOpen(),
              }}
              hitSlop={hitSlopForTarget(MENU_BUTTON_HEIGHT, MENU_BUTTON_HEIGHT)}
              onFocus={() => monthFocused.set(true)}
              onBlur={() => monthFocused.set(false)}
              onPress={() => {
                if (yearOpen())
                  return
                yearOpen.set(false)
                monthOpen.update(v => !v)
              }}
              testID={props.testID
                ? `${props.testID}-month`
                : undefined}
              style={{
                height: MENU_BUTTON_HEIGHT,
                borderRadius: cornerRadiusFrom(md, MENU_BUTTON_SHAPE, MENU_BUTTON_HEIGHT),
                justifyContent: 'center',
                paddingLeft: 12,
                paddingRight: 8,
                // specs.md docked menu: the other menu button is disabled.
                opacity: yearOpen()
                  ? 0.38
                  : 1,
              }}
            >
              <Text
                accessibilityElementsHidden
                style={[
                  tokens.docked.menuButton.labelText.type(),
                  {
                    color: tokens.docked.menuButton.labelText.color(),
                  },
                ]}
              >
                {MONTH_NAMES[shown().m]}
              </Text>
            </View>
          </Tooltip>
          <Tooltip label="Year list (Shift + Y)" wrapper="neutral" reveal={yearFocused()}>
            <View
              ref={(node) => {
                yearButtonNode = node
              }}
              role="button"
              focusable={!monthOpen()}
              disabled={monthOpen()}
              accessibilityLabel={String(shown().y)}
              accessibilityState={{
                expanded: yearOpen(),
                disabled: monthOpen(),
              }}
              hitSlop={hitSlopForTarget(MENU_BUTTON_HEIGHT, MENU_BUTTON_HEIGHT)}
              onFocus={() => yearFocused.set(true)}
              onBlur={() => yearFocused.set(false)}
              onPress={() => {
                if (monthOpen())
                  return
                monthOpen.set(false)
                yearOpen.update(v => !v)
              }}
              testID={props.testID
                ? `${props.testID}-year`
                : undefined}
              style={{
                height: MENU_BUTTON_HEIGHT,
                borderRadius: cornerRadiusFrom(md, MENU_BUTTON_SHAPE, MENU_BUTTON_HEIGHT),
                justifyContent: 'center',
                paddingLeft: 8,
                paddingRight: 8,
                opacity: monthOpen()
                  ? 0.38
                  : 1,
              }}
            >
              <Text
                accessibilityElementsHidden
                style={[
                  tokens.docked.menuButton.labelText.type(),
                  {
                    color: tokens.docked.menuButton.labelText.color(),
                  },
                ]}
              >
                {shown().y}
              </Text>
            </View>
          </Tooltip>
        </View>
        <IconButton
          ref={node => (prevNode = node)}
          variant="standard"
          icon="arrow-back"
          accessibilityLabel="Previous month"
          tooltip="Previous month (Page Up)"
          focusable
          disabled={atStart() || monthOpen() || yearOpen()}
          onPress={() => stepMonth(-1)}
          testID={props.testID
            ? `${props.testID}-prev`
            : undefined}
          style={NAV_TARGET_STYLE}
        />
        <IconButton
          variant="standard"
          icon="arrow-forward"
          accessibilityLabel="Next month"
          tooltip="Next month (Page Down)"
          focusable
          disabled={atEnd() || monthOpen() || yearOpen()}
          onPress={() => stepMonth(1)}
          testID={props.testID
            ? `${props.testID}-next`
            : undefined}
          style={NAV_TARGET_STYLE}
        />
      </View>
      {monthOpen()
        ? (
            <Scroll
              role="menu"
              accessibilityLabel="Month list"
              testID={props.testID
                ? `${props.testID}-month-menu`
                : undefined}
              style={{
                height: size() * 7,
                backgroundColor: menuSurface(),
              }}
            >
              <PaneDismiss onDismiss={closePanes} />
              {MONTH_NAMES.map((name, index) => menuRow(
                name,
                shown().m === index,
                !monthAvailable(index),
                () => showMonth(index),
                props.testID
                  ? `${props.testID}-month-item-${index}`
                  : undefined,
              ))}
            </Scroll>
          )
        : yearOpen()
          ? (
              <Scroll
                role="menu"
                accessibilityLabel="Year list"
                testID={props.testID
                  ? `${props.testID}-year-menu`
                  : undefined}
                style={{
                  height: size() * 7,
                  backgroundColor: menuSurface(),
                }}
              >
                <PaneDismiss onDismiss={closePanes} />
                {years().map(year => menuRow(
                  String(year),
                  shown().y === year,
                  false,
                  () => showYear(year),
                  props.testID
                    ? `${props.testID}-year-item-${year}`
                    : undefined,
                ))}
              </Scroll>
            )
          : (
              <View
                role="grid"
                accessibilityHint={CALENDAR_GRID_HINT}
                testID={props.testID
                  ? `${props.testID}-grid`
                  : undefined}
              >
                <View role="row" style={{ flexDirection: 'row' }}>
                  {WEEKDAY_LETTERS.map((_, i) => (
                    <Tooltip
                      label={WEEKDAY_NAMES[(i + start()) % 7]}
                      caret="below"
                      wrapper="neutral"
                    >
                      <View
                        role="columnheader"
                        accessibilityLabel={WEEKDAY_NAMES[(i + start()) % 7]}
                        style={{
                          width: size(),
                          height: size(),
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Text
                          // The header's NAME is the full weekday (androidx
                          // clearAndSetSemantics on the same cell): the bare letter
                          // would be a second stop reading "T" beside "Tuesday".
                          accessibilityElementsHidden
                          style={[
                            // <set>.weekdays.label-text.type (body-large, derived).
                            weekdays.labelText.type(),
                            {
                              color: weekdays.labelText.color(),
                            },
                          ]}
                        >
                          {WEEKDAY_LETTERS[(i + start()) % 7]}
                        </Text>
                      </View>
                    </Tooltip>
                  ))}
                </View>
                {slots()
                  .reduce<DaySlot[][]>((rows, slot, i) => {
                    if (i % 7 === 0)
                      rows.push([])
                    rows[rows.length - 1]!.push(slot)
                    return rows
                  }, [])
                  .map(week => (
                    <View
                      role="row"
                      style={{
                        flexDirection: 'row',
                        height: size(),
                      }}
                    >
                      {week.map((slot) => {
                        if (slot === null) {
                          return (
                            <View
                              role="none"
                              style={{
                                width: size(),
                                height: size(),
                              }}
                            />
                          )
                        }
                        if (slot.outside) {
                          return (
                            <View
                              role="none"
                              testID={props.testID
                                ? `${props.testID}-day-${slot.iso}`
                                : undefined}
                              style={{
                                width: size(),
                                height: size(),
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <Text
                                style={[
                                  // date.label-text.type, the docked-only
                                  // outside-month label color.
                                  date.labelText.type(),
                                  {
                                    // The DOCKED set's own row (this branch only runs
                                    // in docked mode; the modal grid pads with blanks).
                                    color: tokens.docked.date.unselected.outsideMonth.labelText.color(),
                                  },
                                ]}
                              >
                                {slot.day}
                              </Text>
                            </View>
                          )
                        }
                        return (
                          <DayCell
                            iso={slot.iso}
                            day={slot.day}
                            selected={selected() === slot.iso}
                            today={slot.iso === today}
                            enabled={isEnabled(slot.iso)}
                            date={date}
                            onChange={props.onChange}
                            tabStop={activeISO() === slot.iso}
                            ref={(node) => {
                              nodes[slot.iso] = node
                              if (pendingFocus() === slot.iso) {
                                pendingFocus.set(undefined)
                                node.focus()
                              }
                            }}
                            onFocus={() => {
                              activeISO.set(slot.iso)
                              gridFocused.set(true)
                            }}
                            onBlur={() => gridFocused.set(false)}
                            testID={props.testID
                              ? `${props.testID}-day-${slot.iso}`
                              : undefined}
                          />
                        )
                      })}
                    </View>
                  ))}
              </View>
            )}
    </View>
  )
}

// ---------------------------------------------------------------------------
// DatePicker (docked)
// ---------------------------------------------------------------------------

/**
 * Docked month grid on its spec surface: a 360×456 surface-container-high
 * card (corner-large, level-3 shadow) holding the month/nav header, the
 * weekday row and the fixed 6-week grid of 48dp day cells (the legacy
 * build rendered a bare 280px grid — the container rows are spec-forced;
 * data the prior-build change). Selecting a day reports through
 * `onChange` immediately; constraints gate presses, never committed
 * state. Pass `field` to add the hub's docked MM/DD/YYYY entry above the
 * calendar; the calendar stays the only surface without it.
 */
export function DatePicker(props: DatePickerProps) {
  const tokens = useCompTokens<DatePickerTokenContract>(DATE_PICKER_TOKEN_NAME, DATE_PICKER_TOKENS)
  // The DOCKED hub set's container rows (comp.datePicker.docked.container.*).
  const container = tokens.docked.container
  const md = useMaterialTheme()
  // The opt-in docked field (accessibility.md §Use cases: "On the docked date
  // picker, the text field can be used for input"). Its buffer rules are the
  // modal input's, shared through createDateInputState.
  const fieldInput = createDateInputState(normalizeISO(props.value), props)
  const fieldFocused = signal(false)
  const currentValue = () => normalizeISO(props.value)
  const commitField = () => {
    // A partial/invalid buffer is deliberately left visible for correction on
    // blur: there is no date to format, and `value` stays the last committed
    // date (the commit gate is the only channel into it).
    if (!fieldInput.draftValid())
      return
    const iso = fieldInput.draftISO()
    // Format AFTER the entry (accessibility.md §Accessible date input), even
    // when the parsed date equals the controlled value.
    fieldInput.resetFrom(iso)
    if (iso === currentValue())
      return
    props.onChange?.(iso)
  }
  // The calendar is the other live entry: an external `value` change (a day
  // press, a form reset) re-seeds the field. Typing itself does not touch
  // `value`, so this effect does not fight an in-progress edit.
  effect(() => {
    fieldInput.resetFrom(normalizeISO(props.value))
  })
  // Enter commits the field without waiting for blur. keymap is app-wide;
  // the focused-field gate scopes it to this entry.
  effect(() => {
    if (!fieldFocused())
      return
    const unbind = keymap.bind(
      'enter',
      () => commitField(),
      { when: 'always' },
    )
    cleanup(unbind)
  })
  // The field row adds 88dp to the spec card (56dp field + helper text +
  // the 8dp seam); the calendar itself still reads the untouched container
  // rows. The hub's docked picker shows the field by default; this component
  // keeps the prior calendar-only geometry unless `field` opts in.
  const FIELD_ROW_HEIGHT = 88
  const showCalendar = () => props.calendar !== false
  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          width: container.width(),
          height: (showCalendar()
            ? container.height()
            : 0) + (props.field ? FIELD_ROW_HEIGHT : 0),
          flexDirection: 'column',
          justifyContent: 'center',
          // ENGINEERING inset (data container.horizontalPadding) — not a row.
          paddingLeft: GRID_HORIZONTAL_PADDING,
          paddingRight: GRID_HORIZONTAL_PADDING,
          borderRadius: cornerRadiusFrom(md, container.shape(), container.height()),
          backgroundColor: container.color(),
          // docked.container.elevation = md.sys.elevation.level3 (boxShadow).
          ...(container.elevation().boxShadow === null
            ? {}
            : { boxShadow: container.elevation().boxShadow ?? undefined }),
        },
        props.style,
      ]}
    >
      {props.field
        ? (
            <View
              style={{ paddingBottom: 8 }}
              // A press on the field row asks the calendar to drop down.
              // The input itself is not a press target for the test driver.
              onPress={props.field.onFocusChange
                ? () => props.field?.onFocusChange?.(true)
                : undefined}
              testID={props.field.onFocusChange && props.testID
                ? `${props.testID}-field-host`
                : undefined}
            >
              <DateInputField
                state={fieldInput}
                label={props.field.label}
                helperText={props.field.helperText ?? 'MM/DD/YYYY'}
                placeholder={props.field.placeholder ?? 'MM/DD/YYYY'}
                accessibilityLabel={`${props.field.label ?? 'Date'}, ${props.field.helperText ?? 'MM/DD/YYYY'}`}
                onFocusChange={(focused) => {
                  fieldFocused.set(focused)
                  props.field?.onFocusChange?.(focused)
                  if (!focused)
                    commitField()
                }}
                testID={props.testID
                  ? `${props.testID}-field`
                  : undefined}
              />
            </View>
          )
        : null}
      {showCalendar()
        ? (
            <PickerGrid
              mode="docked"
              value={props.value}
              onChange={props.onChange}
              min={props.min}
              max={props.max}
              disabledDates={props.disabledDates}
              startWeekday={props.startWeekday}
              testID={props.testID}
            />
          )
        : null}
    </View>
  )
}

// ---------------------------------------------------------------------------
// DatePickerDialog (modal draft + confirm)
// ---------------------------------------------------------------------------

/**
 * The card's enter: fades in while growing from 80% (the M3 dialog scale-in
 * approximation — the Dialog's documented values, no numeric spec).
 */
function cardEnter(timing: TimingPairing): import('nsh').MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [0, 1],
      scale: [0.8, 1],
    },
  }
}

/** The card's exit: the mirror image — shrinks to 90% while fading out. */
function cardExit(timing: TimingPairing): import('nsh').MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [1, 0],
      scale: [1, 0.9],
    },
  }
}

/**
 * Props of the mounted dialog surface: the dialog's own plus the draft
 * signal (owned by DatePickerDialog — it survives the close/reopen cycle)
 * and the unmount report. `{...props}` keeps every prop a getter, so the
 * surface follows `open` reactively (jsx-and-components.md §Spreading
 * props).
 */
type DialogSurfaceProps = DatePickerDialogProps & {
  draft: Signal<string | undefined>
  onExited: () => void
}

/**
 * The modal surface: scrim + card, each with its own motion. Mounted
 * fresh per open (DatePickerDialog's `<If>` re-creates it), so the `enter`
 * motions — which play when `createMotion` runs, i.e. when this body runs
 * — animate every opening.
 */
function DialogSurface(props: DialogSurfaceProps) {
  const tokens = useCompTokens<DatePickerTokenContract>(DATE_PICKER_TOKEN_NAME, DATE_PICKER_TOKENS)
  const md = useMaterialTheme()
  // The MODAL hub set's container/header rows (comp.datePicker.modal.*).
  const container = tokens.modal.container
  const header = tokens.modal.header
  // The scrim: one opacity spring on the default-effects token (see
  // createSpringFade; NOT the enter/exit screen pairings, which snap an
  // opacity).
  const scrim = createSpringFade('defaultEffects', md)
  const card = createMotion({
    enter: cardEnter(enterOverlayFrom(md)),
  })

  // Exit bookkeeping (the Dialog pattern): `exiting` marks an exit in
  // flight (a re-open then reverses from the held progress, specFromCurrent); `seq`
  // invalidates stale exits — only the LATEST exit may report the unmount.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (props.open) {
      seq.n++
      scrim.fadeIn() // re-targets an in-flight exit smoothly (one spring)
      if (exiting) {
        exiting = false
        void (async () => {
          card.play(await specFromCurrent(card, cardEnter(enterOverlayFrom(md))))
        })()
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      await Promise.all([
        scrim.fadeOut(),
        card.play(await specFromCurrent(card, cardExit(exitOverlayFrom(md)))),
      ])
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })

  const draft = props.draft

  // The display-mode switch (accessibility.md §Use cases: "On the modal date
  // picker, the date input option should be available using the edit icon").
  // androidx's `DisplayModeToggleButton` is bidirectional: Picker → Input uses
  // the edit glyph, Input → Picker the calendar glyph (DatePicker.kt
  // DisplayModeToggleButton). The draft is shared by both modes.
  const mode = signal<'calendar' | 'input'>('calendar')
  const input = createDateInputState(draft(), props)
  // Enter writes the canonical display while the field keeps the focus (the
  // page's Enter half; blur is the field's own, `DateInputField`).
  const inputFocused = signal(false)
  effect(() => {
    if (!inputFocused())
      return
    const unbind = keymap.bind('enter', () => input.canonicalize(), { when: 'always' })
    cleanup(unbind)
  })

  // A complete/empty input becomes the shared draft immediately; partial or
  // invalid text never overwrites it. Switching back therefore keeps the last
  // valid draft while the field visibly explains what is still missing.
  effect(() => {
    if (mode() !== 'input' || !input.draftValid())
      return
    const iso = input.draftISO()
    if (iso !== draft())
      draft.set(iso)
  })

  const currentDraft = () => mode() === 'input'
    ? input.draftISO()
    : draft()
  const currentValid = () => mode() === 'input'
    ? input.draftValid()
    : draft() === undefined
      || isSelectableISO(draft()!, props.min, props.max, props.disabledDates)

  const draftText = () => {
    const d = currentDraft()
    return d === undefined
      ? 'No date selected'
      : formatLongISO(d)
  }

  const commitValue = (value: string | undefined) => {
    // Guard under the disabled button: a boundary update landing between a
    // render and a press can never commit a now-forbidden value.
    if (
      value !== undefined
      && !isSelectableISO(value, props.min, props.max, props.disabledDates)
    ) {
      return
    }
    Keyboard.dismiss()
    props.onChange?.(value)
    props.confirm?.onPress()
  }

  const commit = () => {
    if (!currentValid())
      return
    commitValue(currentDraft())
  }

  // A web click can deliver the press twice in one turn; the second read
  // would toggle straight back to the calendar. Ignore that re-entry.
  let modeToggleGuard = false
  const toggleMode = () => {
    if (modeToggleGuard)
      return
    modeToggleGuard = true
    Promise.resolve().then(() => {
      modeToggleGuard = false
    })
    if (mode() === 'input') {
      mode.set('calendar')
      return
    }
    input.resetFrom(draft())
    mode.set('input')
  }

  const dismiss = () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }

  return (
    // The dialog stage (the audited Dialog shape): a plain, non-pressable box
    // that centers the card. The scrim is the card's SIBLING behind it, so a
    // press inside the card never reaches the dismiss target and the card
    // needs no press handler of its own — a pressable card would be one
    // accessibility ELEMENT on iOS (native_view.rs `a11y_element`), hiding
    // the whole calendar inside it.
    <View
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
        zIndex: 50,
        justifyContent: 'center',
      }}
    >
      {/* The scrim: md.sys.color.scrim @ 32% — androidx ScrimDefaults
          (ScrimTokens.ContainerOpacity = 0.32f); neither date-picker set
          defines scrim rows (the md.comp.date-picker.scrim token). A
          BACKDROP, not a control: it takes the outside press and is hidden
          from assistive technologies and the Tab order (the Dialog ruling —
          the controls name themselves and the dialog can be dismissed with
          its buttons / Escape). */}
      <View
        testID={props.testID
          ? `${props.testID}-scrim`
          : undefined}
        focusable={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
            backgroundColor: tokens.scrim(),
          },
          scrim.style,
        ]}
        onPress={dismiss}
      />
      <View
        testID={props.testID}
        // accessibility.md: the modal is a dialog. `dialog` names the surface
        // and keeps the calendar inside it reachable.
        role="dialog"
        accessibilityLabel={props.headline ?? 'Select date'}
        focusable={false}
        class={props.class}
        style={[
          {
            alignSelf: 'center',
            width: container.width(),
            height: container.height(),
            flexDirection: 'column',
            justifyContent: 'center',
            borderRadius: cornerRadiusFrom(md, container.shape(), container.width()),
            backgroundColor: container.color(),
            // modal.container.elevation = md.sys.elevation.level3 (boxShadow).
            ...(container.elevation().boxShadow === null
              ? {}
              : { boxShadow: container.elevation().boxShadow ?? undefined }),
          },
          card.style,
          props.style,
        ]}
      >
        {/* The modal header (120dp): the headline prop as the SUPPORTING
            text (label-large), the draft as the HEADLINE display
            (headline-large) — the modal set's own slots; the insets are
            androidx DatePickerTitlePadding/HeadlinePadding (data
            modal.header.paddingsSource). */}
        <View style={{
          height: header.container.height(),
          flexDirection: 'column',
        }}
        >
          <View
            style={{
              paddingLeft: MODAL_TITLE_PADDING.start,
              paddingRight: MODAL_TITLE_PADDING.end,
              paddingTop: MODAL_TITLE_PADDING.top,
              flexDirection: 'row',
              alignItems: 'center',
              zIndex: 2,
            }}
          >
            <Text
              testID={props.testID
                ? `${props.testID}-supporting`
                : undefined}
              style={[
                // modal.header.supporting-text.type (label-large, derived).
                header.supportingText.type(),
                {
                  color: header.supportingText.color(),
                  flex: 1,
                },
              ]}
            >
              {props.headline ?? 'Select date'}
            </Text>
            <IconButton
              variant="standard"
              icon={mode() === 'input'
                ? 'event'
                : 'edit'}
              accessibilityLabel={mode() === 'input'
                ? 'Switch to calendar'
                : 'Switch to date input'}
              focusable
              onPress={toggleMode}
              testID={props.testID
                ? `${props.testID}-mode`
                : undefined}
              style={NAV_TARGET_STYLE}
            />
          </View>
          <View
            style={{
              paddingLeft: MODAL_HEADLINE_PADDING.start,
              paddingRight: MODAL_HEADLINE_PADDING.end,
              paddingBottom: MODAL_HEADLINE_PADDING.bottom,
            }}
          >
            <Text
              testID={props.testID
                ? `${props.testID}-draft`
                : undefined}
              style={[
                // modal.header.headline.type (headline-large, derived).
                header.headline.type(),
                {
                  color: header.headline.color(),
                },
              ]}
            >
              {draftText()}
            </Text>
          </View>
        </View>
        {mode() === 'input'
          ? (
              <View
                style={{
                  flex: 1,
                  paddingLeft: 24,
                  paddingRight: 24,
                  paddingTop: 10,
                }}
              >
                <DateInputField
                  state={input}
                  label="Date"
                  accessibilityLabel={`${props.headline ?? 'Date'}, MM/DD/YYYY`}
                  placeholder="MM/DD/YYYY"
                  autoFocus
                  onFocusChange={focused => inputFocused.set(focused)}
                  testID={props.testID
                    ? `${props.testID}-field`
                    : undefined}
                />
              </View>
            )
          : (
              <View
                style={{
                  paddingLeft: GRID_HORIZONTAL_PADDING,
                  paddingRight: GRID_HORIZONTAL_PADDING,
                }}
              >
                <PickerGrid
                  mode="modal"
                  focusOnMount
                  value={draft()}
                  onChange={iso => draft.set(iso)}
                  onActivate={iso => commitValue(iso)}
                  min={props.min}
                  max={props.max}
                  disabledDates={props.disabledDates}
                  startWeekday={props.startWeekday}
                  testID={props.testID
                    ? `${props.testID}-picker`
                    : undefined}
                />
              </View>
            )}
        {/* The modal anatomy's divider above the actions — the standalone
            Divider component (md.comp.divider.*; the Dialog divider rule;
            only when a confirm action exists). */}
        {props.confirm != null
          ? (
              // Padding, not Divider margins: a 100% rule plus margins
              // overflows the extra-large corner on the end side.
              <View style={{
                paddingLeft: GRID_HORIZONTAL_PADDING,
                paddingRight: GRID_HORIZONTAL_PADDING,
              }}
              >
                <Divider
                  testID={props.testID
                    ? `${props.testID}-divider`
                    : undefined}
                />
              </View>
            )
          : null}
        {props.confirm != null
          ? (
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'flex-end',
                  columnGap: 8,
                  paddingLeft: GRID_HORIZONTAL_PADDING,
                  paddingRight: GRID_HORIZONTAL_PADDING,
                  paddingTop: 8,
                }}
              >
                <Button
                  variant="text"
                  size="sm"
                  label="Cancel"
                  onPress={dismiss}
                  testID={props.testID
                    ? `${props.testID}-cancel`
                    : undefined}
                />
                <Button
                  variant="text"
                  size="sm"
                  label={props.confirm.label}
                  disabled={!currentValid()}
                  onPress={commit}
                  testID={props.testID
                    ? `${props.testID}-confirm`
                    : undefined}
                />
              </View>
            )
          : null}
      </View>
    </View>
  )
}

/**
 * Modal date picker on its spec surface (360×524 surface-container-high
 * card, corner-extra-large, level-3 shadow, over the 32% scrim — the Dialog
 * overlay pattern with the enter/exit pairing and the Escape
 * binding): the 120dp header (headline prop as the supporting text, the
 * draft as the headline-large display), the 40dp-cell grid with its
 * month/nav row, a divider and the confirm text button. The edit action swaps
 * the grid for the same date-input field the modal input variant uses (and a
 * calendar action swaps back); the draft survives the switch. Draft semantics
 * (unchanged, boundary-tested): day presses update the draft only; the
 * parent's `value`/`onChange` are untouched until `confirm` commits it.
 * Reopening re-seeds the draft from `value` (normalized — a garbage
 * `value` seeds no draft). Confirm validates the draft against the
 * CURRENT `min`/`max`/`disabledDates` and disables + refuses when the
 * constraints forbid it; an `undefined` draft stays committable — see the
 * CONFIRM POLICY in this file's header.
 */
export function DatePickerDialog(props: DatePickerDialogProps) {
  const draft = signal<string | undefined>(normalizeISO(props.value))

  // Re-seed the draft from the committed value every time the dialog opens.
  effect(() => {
    if (props.open)
      draft.set(normalizeISO(props.value))
  })

  // The overlay mounts when opened and STAYS mounted until its surface's
  // exit animation finishes (DialogSurface reports back via `onExited`):
  // the unmount decision lives with the motions, so a close always
  // animates out.
  const mounted = signal(false)
  effect(() => {
    if (props.open)
      mounted.set(true)
  })

  // Escape closes while open — the same path as the scrim tap (additive;
  // the Dialog rule: a keymap 'escape' binding with when:"always",
  // unbound by the effect's cleanup on close and on unmount).
  effect(() => {
    if (!props.open)
      return
    const unbind = keymap.bind(
      'escape',
      () => {
        Keyboard.dismiss()
        props.onDismiss?.()
      },
      { when: 'always' },
    )
    cleanup(unbind)
  })

  return (
    <If when={mounted()}>
      <DialogSurface {...props} draft={draft} onExited={() => mounted.set(false)} />
    </If>
  )
}

// ---------------------------------------------------------------------------
// DatePickerInputDialog (the modal date input — md.comp.date-input.modal)
// ---------------------------------------------------------------------------

export interface DatePickerInputDialogProps {
  /** Whether the dialog shows. */
  open: boolean
  /**
   * Called when the scrim is tapped or Escape pressed (closing is the
   * caller's job).
   */
  onDismiss?: () => void
  /** The committed date (local ISO `YYYY-MM-DD`); `undefined` = none. */
  value?: string
  /**
   * Called when `confirm` is pressed, with the visible draft (may be
   * `undefined` — confirming an emptied field commits a clear). Confirm
   * only runs while the visible input is a complete, constraint-valid
   * date or empty (see the DATE INPUT MODE header).
   */
  onChange?: (iso: string | undefined) => void
  min?: string
  max?: string
  disabledDates?: string[]
  /**
   * Dialog title (default "Select date") — rendered as the header's
   * supporting text above the draft display.
   */
  headline?: string
  /**
   * The commit action; its `onPress` runs after the draft is committed via
   * `onChange` (close the dialog there). Omit for a look-at-only dialog.
   */
  confirm?: { label: string, onPress: () => void }
  testID?: string
  /** Extra classes for the card, merged after the component's own. */
  class?: string
  /** Style passthrough for the card. */
  style?: any
}

/**
 * Digits the en-US MM/DD/YYYY pattern accepts — the SEMANTIC reading of any
 * visible buffer (separators ignored, the run capped at the pattern's 8; the
 * buffer itself never holds a 9th digit, see `sanitizeDateBuffer`).
 */
export const dateBufferDigits = (raw: string): string => raw.replace(/\D+/g, '').slice(0, 8)

/** Every character the typed buffer may hold: digits and the page's separators. */
const DATE_BUFFER_SEPARATORS = '/.\- '

/**
 * The typed buffer after one edit: the page's one entry contract
 * (date-pickers/accessibility.md §Accessible date input, `:52-58` —
 * "Accept a range of formats including dashes, spaces, slashes, dots").
 *
 * - Accepted characters (digits and `/ . - space`) are kept EXACTLY as typed:
 *   the component never inserts a delimiter while the user is typing.
 * - Anything else is evicted as it arrives (androidx `DateInputTransformation`
 *   reverts non-digits; the page never asks to keep letters).
 * - The digit run is capped at the pattern's eight by EVICTING the overflow,
 *   so the displayed string and the committable date never disagree — a 9th
 *   digit cannot stay visible while the commit ignores it.
 *
 * Formatting happens at Enter/blur (`DateInputState.canonicalize`), never
 * here: androidx's `DateOutputTransformation` inserts delimiters live
 * (`DateInput.kt:427-442`), but the design page is the authority where the two
 * differ (material-3 skill: "Where the two differ, follow the page").
 */
export function sanitizeDateBuffer(raw: string): string {
  let digits = 0
  let out = ''
  for (const ch of raw) {
    if (ch >= '0' && ch <= '9') {
      if (digits === 8)
        continue
      digits++
      out += ch
      continue
    }
    if (DATE_BUFFER_SEPARATORS.includes(ch))
      out += ch
  }
  return out
}

/**
 * The CANONICAL display of a digit run: the pattern's "/" inserted after the
 * second and fourth digit. It is the shape the field RESTS in (the seed, and
 * the result of Enter/blur — `canonicalize`), never a mask applied while the
 * user types: a typed `06152025` stays literally that until the entry ends.
 */
export function displayDateDigits(d: string): string {
  let out = d.slice(0, 2)
  if (d.length > 2)
    out += `/${d.slice(2, 4)}`
  if (d.length > 4)
    out += `/${d.slice(4, 8)}`
  return out
}

/**
 * Eight digits → a strict ISO date through ./calendar (month range +
 * real-calendar check — "02292025" fails, "02292024" parses); anything
 * else is `undefined`.
 */
export function isoFromDateDigits(d: string): string | undefined {
  if (d.length !== 8)
    return undefined
  return normalizeISO(`${d.slice(4)}-${d.slice(0, 2)}-${d.slice(2, 4)}`)
}

/**
 * A strict ISO date → the field's seed display (the open-time seed; the
 * year zero-pads so year 999 seeds "0999…" — a partial, honest for a
 * pattern that cannot show a 3-digit year).
 */
export function seedDisplayFromISO(iso: string | undefined): string {
  const d = iso === undefined
    ? null
    : parseISODate(iso)
  if (d === null)
    return ''
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return displayDateDigits(`${m}${day}${String(d.getFullYear()).padStart(4, '0')}`)
}

/** The constraint slice both text-entry surfaces validate against. */
export interface DateInputConstraints {
  min?: string
  max?: string
  disabledDates?: string[]
}

/**
 * The shared MM/DD/YYYY buffer — ONE typed-entry contract for every surface
 * (the modal input dialog, the modal mode switch, the docked field and the
 * range dialog's two fields): what the user typed is what the buffer holds
 * (`sanitizeDateBuffer`), the draft/validation/error strings read the digit
 * run, and `canonicalize` writes the MM/DD/YYYY display at Enter/blur —
 * date-pickers/accessibility.md §Accessible date input: "Automatically format
 * the date after the user hits Enter or navigates out of the text field. Don't
 * automatically format the date ... while the user is typing". No surface can
 * mask live anymore: the rule lives here, not in a caller flag.
 */
export function createDateInputState(
  initial: string | undefined,
  constraints: DateInputConstraints,
) {
  // The VISIBLE buffer — every edit lands here and the heal keeps only what
  // the contract accepts (`sanitizeDateBuffer`: digits plus separators, no
  // 9th digit). The semantics below read only this signal, so the visible
  // string and the committable date never disagree.
  const text = signal<string>(seedDisplayFromISO(initial))

  effect(() => {
    const t = text()
    const sanitized = sanitizeDateBuffer(t)
    if (sanitized !== t)
      text.set(sanitized)
  })

  const selectable = (iso: string) =>
    isSelectableISO(iso, constraints.min, constraints.max, constraints.disabledDates)
  const digits = () => dateBufferDigits(text())
  /** The buffer holds only accepted characters (the heal is asynchronous). */
  const bufferCanonical = () =>
    text().split('').every(ch => (ch >= '0' && ch <= '9') || DATE_BUFFER_SEPARATORS.includes(ch))
  /**
   * Write the canonical MM/DD/YYYY display — the Enter/blur half of the page's
   * rule. A buffer made only of accepted characters is re-grouped from its
   * digit run into the display shape, so a numeric partial keeps its digits but
   * takes the separators (0615 → 06/15); a buffer holding a character the
   * contract does not accept is left alone (it cannot be formatted honestly).
   */
  const canonicalize = () => {
    if (text() === '' || !bufferCanonical())
      return
    const canonical = displayDateDigits(digits())
    if (canonical !== text())
      text.set(canonical)
  }

  const draftISO = (): string | undefined => {
    if (text() === '')
      return undefined
    if (!bufferCanonical())
      return undefined
    const iso = isoFromDateDigits(digits())
    return iso !== undefined && selectable(iso)
      ? iso
      : undefined
  }
  const draftValid = () => text() === '' || draftISO() !== undefined

  const errorText = (): string | undefined => {
    if (text() === '')
      return undefined
    if (!bufferCanonical())
      return 'Enter a valid date: MM/DD/YYYY.'
    const d = digits()
    if (d.length < 8)
      return undefined
    const iso = isoFromDateDigits(d)
    if (iso === undefined)
      return 'Enter a valid date: MM/DD/YYYY.'
    if (!selectable(iso)) {
      const lo = normalizeISO(constraints.min)
      const hi = normalizeISO(constraints.max)
      if ((lo !== undefined && iso < lo) || (hi !== undefined && iso > hi))
        return 'Date is outside the allowed range.'
      return `${formatLongISO(iso)} is not allowed.`
    }
    return undefined
  }

  return {
    text,
    setText: (value: string) => text.set(value),
    /** Re-seed from a committed/draft ISO date (dialogs, controlled field). */
    resetFrom: (iso: string | undefined) => text.set(seedDisplayFromISO(normalizeISO(iso))),
    digits,
    bufferCanonical,
    canonicalize,
    draftISO,
    draftValid,
    errorText,
  }
}

export type DateInputState = ReturnType<typeof createDateInputState>

/**
 * The visual field over a shared date-input state. The caller owns the state
 * (a dialog draft or the docked field), so switching modes never resets the
 * typed buffer accidentally. Blur canonicalizes the display here (the page's
 * "navigates out of the text field" half); Enter is each surface's own binding
 * because it may also commit.
 */
function DateInputField(props: {
  state: DateInputState
  label?: string
  placeholder?: string
  helperText?: string
  accessibilityLabel?: string
  autoFocus?: boolean
  inputRef?: (node: InputRef) => void
  onFocusChange?: (focused: boolean) => void
  testID?: string
}) {
  const label = props.label ?? 'Date'
  const helper = props.helperText
  return (
    <TextField
      variant="outlined"
      label={label}
      accessibilityLabel={props.accessibilityLabel ?? label}
      placeholder={props.placeholder}
      {...(props.autoFocus === undefined
        ? {}
        : { autoFocus: props.autoFocus })}
      // An undefined `ref` is not a no-op in the engine ("no setter for
      // property"): only forward the ref when the caller supplied one.
      {...(props.inputRef === undefined
        ? {}
        : { inputRef: props.inputRef })}
      value={props.state.text()}
      onChange={({ value: raw }) => props.state.setText(raw)}
      error={props.state.errorText() != null}
      supportingText={props.state.errorText() ?? helper}
      // The page's Enter/blur half: leaving the field writes the canonical
      // MM/DD/YYYY display (never before — see `createDateInputState`). Every
      // surface goes through this field, so the rule cannot drift; the
      // caller's own commit (the docked field's blur commit) still runs after.
      onFocusChange={(focused) => {
        if (!focused)
          props.state.canonicalize()
        props.onFocusChange?.(focused)
      }}
      testID={props.testID}
    />
  )
}

/**
 * The modal date input: the Dialog overlay pattern (32% scrim,
 * enter/exit pairing, Escape `when:"always"`) around the md.comp.date-
 * input.modal card — 328×512 surface-container-high, corner-extra-large,
 * level-3 — holding the 120dp header (the `headline` prop as the
 * supporting text, the live draft as the headline-large display), the
 * outlined MM/DD/YYYY field (androidx DateInputContent), and the family
 * divider + confirm chrome pinned to the card's bottom. Draft semantics: the
 * field's typed buffer IS the draft (complete+valid → the ISO, empty → a
 * clear, partial/invalid → the draft resets); the buffer keeps exactly what
 * was typed (no live mask — `createDateInputState`) and only Enter/blur writes
 * the canonical MM/DD/YYYY display. Confirm gates on the same validity, and
 * reopening re-seeds the field from `value` (normalized — a garbage `value`
 * seeds an empty field).
 */
export function DatePickerInputDialog(props: DatePickerInputDialogProps) {
  // The overlay mounts when opened and STAYS mounted until its surface's
  // exit animation finishes (the surface reports back via `onExited`):
  // the unmount decision lives with the motions, so a close always
  // animates out.
  const mounted = signal(false)
  effect(() => {
    if (props.open)
      mounted.set(true)
  })

  // Escape closes while open — the same path as the scrim tap (additive;
  // the Dialog rule: a keymap 'escape' binding with when:"always",
  // unbound by the effect's cleanup on close and on unmount).
  effect(() => {
    if (!props.open)
      return
    const unbind = keymap.bind(
      'escape',
      () => {
        Keyboard.dismiss()
        props.onDismiss?.()
      },
      { when: 'always' },
    )
    cleanup(unbind)
  })

  return (
    <If when={mounted()}>
      <InputDialogSurface {...props} onExited={() => mounted.set(false)} />
    </If>
  )
}

/**
 * Props of the mounted input surface: the dialog's own plus the unmount
 * report. `{...props}` keeps every prop a getter (jsx-and-components.md
 * §Spreading props).
 */
type InputDialogSurfaceProps = DatePickerInputDialogProps & { onExited: () => void }

/**
 * The input surface: scrim + card, each with its own motion. Mounted
 * fresh per open (DatePickerInputDialog's `<If>` re-creates it), so the
 * enter motions replay on every opening AND the digits seed from the
 * current `value` at mount — the re-seed-on-open rule.
 */
function InputDialogSurface(props: InputDialogSurfaceProps) {
  // md.comp.date-input.modal is its OWN component namespace (comp.dateInput.*).
  const tokens = useCompTokens<DateInputTokenContract>(DATE_INPUT_TOKEN_NAME, DATE_INPUT_TOKENS)
  // The scrim is a PICKER-namespace engineering row (comp.datePicker.scrim) —
  // the input set publishes none, so it reads the picker's token.
  const pickerTokens = useCompTokens<DatePickerTokenContract>(
    DATE_PICKER_TOKEN_NAME,
    DATE_PICKER_TOKENS,
  )
  const md = useMaterialTheme()
  const container = tokens.modal.container
  const header = tokens.modal.header
  // The scrim: one opacity spring on the default-effects token (see
  // createSpringFade; NOT the enter/exit screen pairings, which snap an
  // opacity). The card rides the Dialog's documented scale-in
  // approximation (no numeric spec in either source).
  const scrim = createSpringFade('defaultEffects', md)
  const card = createMotion({
    enter: cardEnter(enterOverlayFrom(md)),
  })

  // Exit bookkeeping (the Dialog pattern): only the LATEST exit may
  // report the unmount, and only while still closed.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (props.open) {
      seq.n++
      scrim.fadeIn() // re-targets an in-flight exit smoothly (one spring)
      if (exiting) {
        exiting = false
        void (async () => {
          card.play(await specFromCurrent(card, cardEnter(enterOverlayFrom(md))))
        })()
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      await Promise.all([
        scrim.fadeOut(),
        card.play(await specFromCurrent(card, cardExit(exitOverlayFrom(md)))),
      ])
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })

  // The shared MM/DD/YYYY buffer (the modal input and the docked field use
  // the same rules): canonical display, heuristic heal and draft validation.
  const input = createDateInputState(normalizeISO(props.value), props)
  // Enter writes the canonical display without leaving the field (the page's
  // other half: "Automatically format the date after the user hits Enter");
  // the draft is already the ISO and confirm stays the commit.
  const fieldFocused = signal(false)
  effect(() => {
    if (!fieldFocused())
      return
    const unbind = keymap.bind('enter', () => input.canonicalize(), { when: 'always' })
    cleanup(unbind)
  })

  const commit = () => {
    // Hard block under the disabled button (the DatePickerDialog pattern),
    // reading the LIVE buffer: a display that is not committable can never
    // commit, even if a stale render left the button momentarily enabled.
    if (!input.draftValid())
      return
    Keyboard.dismiss()
    props.onChange?.(input.draftISO())
    props.confirm?.onPress()
  }

  const dismiss = () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }

  const draftText = () => {
    const d = input.draftISO()
    return d === undefined
      ? 'No date selected'
      : formatLongISO(d)
  }

  // The modal input's OPENING FOCUS (the audited Dialog ruling): its first
  // interactive element is the date field itself — the typed entry the
  // variant exists for. `setAccessibilityFocus` moves the screen reader only
  // (it does not raise the software keyboard).
  let fieldNode: InputRef | undefined
  let focusedOnce = false
  effect(() => {
    if (focusedOnce || fieldNode === undefined)
      return
    focusedOnce = true
    setAccessibilityFocus(fieldNode)
  })

  return (
    // The dialog stage (the audited Dialog shape) — see DialogSurface's note:
    // the scrim is the card's hidden SIBLING, so the card is a real container
    // and its controls stay reachable.
    <View
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
        zIndex: 50,
        justifyContent: 'center',
      }}
    >
      {/* The scrim: md.sys.color.scrim @ 32% — androidx ScrimDefaults
          (ScrimTokens.ContainerOpacity = 0.32f); the modal-input set
          defines no scrim rows (the md.comp.date-picker.scrim token — the
          Dialog rule). Hidden from assistive technologies and the Tab order
          (the Dialog ruling). */}
      <View
        testID={props.testID
          ? `${props.testID}-scrim`
          : undefined}
        focusable={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
            backgroundColor: pickerTokens.scrim(),
          },
          scrim.style,
        ]}
        onPress={dismiss}
      />
      <View
        testID={props.testID}
        role="dialog"
        accessibilityLabel={props.headline ?? 'Select date'}
        focusable={false}
        class={props.class}
        style={[
          {
            alignSelf: 'center',
            width: container.width(),
            height: container.height(),
            flexDirection: 'column',
            borderRadius: cornerRadiusFrom(md, container.shape(), container.width()),
            backgroundColor: container.color(),
            // date-input.modal.container.elevation = level3 (boxShadow).
            ...(container.elevation().boxShadow === null
              ? {}
              : { boxShadow: container.elevation().boxShadow ?? undefined }),
          },
          card.style,
          props.style,
        ]}
      >
        {/* The 120dp header, the modal set's own slots and androidx
            paddings (the input header shares the modal anatomy — the
            date-input set's header rows agree with the modal set's on
            every value). */}
        <View style={{
          height: header.container.height(),
          flexDirection: 'column',
        }}
        >
          <View
            style={{
              paddingLeft: MODAL_TITLE_PADDING.start,
              paddingRight: MODAL_TITLE_PADDING.end,
              paddingTop: MODAL_TITLE_PADDING.top,
            }}
          >
            <Text
              testID={props.testID
                ? `${props.testID}-supporting`
                : undefined}
              style={[
                // date-input.modal.header.supporting-text.type (derived).
                header.supportingText.type(),
                {
                  color: header.supportingText.color(),
                },
              ]}
            >
              {props.headline ?? 'Select date'}
            </Text>
          </View>
          <View
            style={{
              paddingLeft: MODAL_HEADLINE_PADDING.start,
              paddingRight: MODAL_HEADLINE_PADDING.end,
              paddingBottom: MODAL_HEADLINE_PADDING.bottom,
            }}
          >
            <Text
              testID={props.testID
                ? `${props.testID}-draft`
                : undefined}
              style={[
                // date-input.modal.header.headline.type (derived).
                header.headline.type(),
                {
                  color: header.headline.color(),
                },
              ]}
            >
              {draftText()}
            </Text>
          </View>
        </View>
        {/* The outlined field: androidx DateInputContent's label ("Date"),
            pattern placeholder and insets (InputTextFieldPadding: start/
            end 24, top 10); the error state + supporting text ride the
            TextField's own machinery. */}
        <View
          style={{
            flex: 1,
            paddingLeft: 24,
            paddingRight: 24,
            paddingTop: 10,
          }}
        >
          <DateInputField
            state={input}
            label="Date"
            // accessibility.md §Labeling elements: "The text field's
            // accessibility label should clearly state the purpose of the
            // input (for example, event date or reservation date)" — the
            // caller's headline names that purpose; the format stays in the
            // name as the helper-text convention does ("The default helper
            // text is 'MM/DD/YYYY'").
            accessibilityLabel={`${props.headline ?? 'Date'}, MM/DD/YYYY`}
            placeholder="MM/DD/YYYY"
            inputRef={node => (fieldNode = node)}
            onFocusChange={focused => fieldFocused.set(focused)}
            testID={props.testID
              ? `${props.testID}-field`
              : undefined}
          />
        </View>
        {/* The family divider above the actions — the standalone Divider
            component (md.comp.divider.*; the Dialog divider rule; only when a
            confirm action exists), inset to the field's 24 (the modal-input
            set publishes no divider inset rows; androidx's input field
            padding is the nearest published value). */}
        {props.confirm != null
          ? (
              <View style={{ paddingLeft: 24, paddingRight: 24 }}>
                <Divider
                  testID={props.testID
                    ? `${props.testID}-divider`
                    : undefined}
                />
              </View>
            )
          : null}
        {props.confirm != null
          ? (
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'flex-end',
                  columnGap: 8,
                  paddingLeft: 24,
                  paddingRight: 24,
                  paddingTop: 8,
                  paddingBottom: 12,
                }}
              >
                <Button
                  variant="text"
                  size="sm"
                  label="Cancel"
                  onPress={dismiss}
                  testID={props.testID
                    ? `${props.testID}-cancel`
                    : undefined}
                />
                <Button
                  variant="text"
                  size="sm"
                  label={props.confirm.label}
                  disabled={!input.draftValid()}
                  onPress={commit}
                  testID={props.testID
                    ? `${props.testID}-confirm`
                    : undefined}
                />
              </View>
            )
          : null}
      </View>
    </View>
  )
}
