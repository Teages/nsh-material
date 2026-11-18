/**
 * MD3 date pickers: `DatePicker` (the docked calendar), `DatePickerDialog` (the modal calendar) and
 * `DatePickerInputDialog` (the modal text-entry surface); each reads only its own token group.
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

export { daysInMonth, formatLongISO, isLeapYear, isoOf, parseISODate, todayISO } from '../../foundation/calendar'

// The ENGINEERING layout constants are re-exported: the date range picker's grid/header/dropdowns
// share the same androidx-derived geometry.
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

/** The docked picker's optional text-entry row (omitted = calendar only). */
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
  /** Called with the newly picked ISO date. */
  onChange?: (iso: string | undefined) => void
  /** Earliest selectable date (inclusive); clamps navigation too. */
  min?: string
  /** Latest selectable date (inclusive); clamps navigation too. */
  max?: string
  /** Dates that cannot be picked (e.g. booked-out days). */
  disabledDates?: string[]
  /** First day of week: 0 = Sunday (default), 1 = Monday. */
  startWeekday?: 0 | 1
  /**
   * Adds the docked MM/DD/YYYY field above the calendar; it commits a complete, valid date on Enter or
   * blur only. The field stays controlled by `value`/`onChange`, so both are live entries into one date.
   */
  field?: DatePickerFieldOptions
  /** Whether the calendar is mounted under `field` (`false` leaves only the input); default true. */
  calendar?: boolean
  testID?: string
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

export interface DatePickerDialogProps {
  /** Whether the dialog shows. */
  open: boolean
  /** Called when the scrim is tapped or Escape pressed (closing is the caller's job). */
  onDismiss?: () => void
  /** The committed date (local ISO `YYYY-MM-DD`); `undefined` = none. */
  value?: string
  /** Called on `confirm` with the draft (`undefined` = a clear). */
  onChange?: (iso: string | undefined) => void
  min?: string
  max?: string
  disabledDates?: string[]
  startWeekday?: 0 | 1
  /** Dialog title (default "Select date"), rendered as the header's supporting text. */
  headline?: string
  /** The commit action; its `onPress` runs after `onChange` (close the dialog there). Omit for view-only. */
  confirm?: { label: string, onPress: () => void }
  testID?: string
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

/** A 40/48pt grid slot; `null` = blank (modal), `outside` = a dimmed outside-month label (docked). */
type DaySlot = { iso: string, day: number, outside: boolean } | null

/** The day cell's spoken name: the complete date (accessibility.md §Screen reader verbalizations). */
function dayAccessibilityLabel(iso: string): string {
  const d = parseISODate(iso)
  return d === null
    ? iso
    : `${WEEKDAY_NAMES[d.getDay()]}, ${formatLongISO(iso)}`
}

/** One enabled day cell: its own state layers, ripple, today ring and selected fill. */
function DayCell(props: {
  iso: string
  day: number
  selected: boolean
  today: boolean
  enabled: boolean
  /** The surface's own date group (`comp.datePicker.<docked|modal>.date.*`), never the other's. */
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
  const md = useMaterialTheme()
  const size = () => date.container.width()
  const colors = () =>
    datePickerDayColors(
      { selected: props.selected, today: props.today, disabled: !props.enabled },
      date,
    )

  /** A transparent cell gets the layer color at the alpha; the selected fill a pre-blended background. */
  const layered = (alpha: number, color: string): string => {
    const c = colors()
    return c.container === null
      ? withAlpha(color, alpha)
      : blend(c.container, color, alpha)
  }

  return (
    <View
      // TODO(nsh): a ref that is not a function is written back into read-only `props` — remove when fixed.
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
          color: withAlpha(colors().stateLayer.pressed, date.pressed.stateLayer.opacity()),
          foreground: true,
        },
      }}
      style={[
        {
          width: size(),
          height: size(),
          borderRadius: cornerRadiusFrom(md, date.container.shape(), size()),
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
      {IS_ANDROID
        ? null
        : ripple.ink(colors().stateLayer.pressed)}
      <Text
        // The cell already carries the full date name, so the bare number must not be a second stop.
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
 * 48dp circle for the nav arrows and the modal mode switch, overriding the expressive icon-button
 * `sm` frame; `box-only` keeps the glyph from taking the press on web.
 */
const NAV_TARGET_STYLE = {
  width: NAV_TARGET,
  height: NAV_TARGET,
  borderRadius: NAV_TARGET / 2,
  pointerEvents: 'box-only' as const,
}

/** Escape binding for an open month/year pane (it mounts with the pane, so `keymap` runs it first). */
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

/** The month grid both pickers share: nav row, weekday header and the fixed 6-week grid. */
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
  /** The grid reads only its own hub set's rows, so one surface's overrides never leak into the other. */
  const surface = mode === 'docked'
    ? tokens.docked
    : tokens.modal
  const date = surface.date
  const weekdays = surface.weekdays
  const size = () => date.container.width()
  const navHeight = () =>
    mode === 'docked'
      ? tokens.docked.header.height()
      : MODAL_NAV_ROW_HEIGHT
  const today = todayISO() // local date when the grid mounted
  const selected = () => normalizeISO(props.value)
  const isEnabled = (iso: string) =>
    isSelectableISO(iso, props.min, props.max, props.disabledDates)
  // The dialog's opening focus lands on the first interactive element (the audited Dialog ruling).
  let prevNode: ViewRef | undefined
  let focusedOnce = false
  effect(() => {
    if (!props.focusOnMount || focusedOnce || prevNode === undefined)
      return
    focusedOnce = true
    setAccessibilityFocus(prevNode)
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
    calendarFirstEnabled({ min: props.min, max: props.max, disabledDates: props.disabledDates }, y, m)
  const nearestEnabledISO = (y: number, m: number, day: number) =>
    calendarNearestEnabled({ min: props.min, max: props.max, disabledDates: props.disabledDates }, y, m, day)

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

  const monthOpen = signal(false)
  const yearOpen = signal(false)
  let monthButtonNode: ViewRef | undefined
  let yearButtonNode: ViewRef | undefined
  // NOTE: a programmatic `focus()` does not deliver `onBlur` on every platform, so the grid leaves
  // explicitly before the focus moves (its keymap must be gone before the next Enter).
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
  // DatePickerDefaults.YearRange = 1900..2100 (DatePicker.kt:787); a caller's min/max narrows it.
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

  // Bound only while a day holds the keyboard focus (keymap is app-wide) and no dropdown covers the grid.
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
  // NOTE: the shortcut hints use the plain tooltip, not the view `tooltip` prop — the native hint takes
  // Escape while the trigger is focused, before the pane's own binding can close it.
  const monthFocused = signal(false)
  const yearFocused = signal(false)

  const atStart = () => {
    const lo = normalizeISO(props.min)
    return lo !== undefined && shownIndex() <= monthIndexOf(lo)
  }
  const atEnd = () => {
    const hi = normalizeISO(props.max)
    return hi !== undefined && shownIndex() >= monthIndexOf(hi)
  }

  /** 42 slots: docked mode dims the outside-month days, modal mode pads with blanks (no rows there). */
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
      <View style={{
        height: navHeight(),
        flexDirection: 'row',
        alignItems: 'center',
      }}
      >
        {/* accessibility.md §Labeling elements: each dropdown is a button named by its value. */}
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
                          // The header's name is the full weekday, so the bare letter is not a second stop.
                          accessibilityElementsHidden
                          style={[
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
                                  date.labelText.type(),
                                  {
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

/**
 * The docked calendar: a 360×456 surface-container-high card (corner-large, level-3) with the nav row,
 * the weekday row and 48dp day cells. Selecting a day reports through `onChange` immediately.
 */
export function DatePicker(props: DatePickerProps) {
  const tokens = useCompTokens<DatePickerTokenContract>(DATE_PICKER_TOKEN_NAME, DATE_PICKER_TOKENS)
  const container = tokens.docked.container
  const md = useMaterialTheme()
  // The opt-in docked field (accessibility.md §Use cases: a docked picker's text field can take input).
  const fieldInput = createDateInputState(normalizeISO(props.value), props)
  const fieldFocused = signal(false)
  const currentValue = () => normalizeISO(props.value)
  const commitField = () => {
    // A partial/invalid buffer stays visible for correction; `value` keeps the last committed date.
    if (!fieldInput.draftValid())
      return
    const iso = fieldInput.draftISO()
    // Format after the entry (accessibility.md §Accessible date input), even when the date is unchanged.
    fieldInput.resetFrom(iso)
    if (iso === currentValue())
      return
    props.onChange?.(iso)
  }
  // The calendar is the other live entry: an external `value` change re-seeds the field.
  effect(() => {
    fieldInput.resetFrom(normalizeISO(props.value))
  })
  // Enter commits the field without waiting for blur (the focused-field gate scopes the app-wide keymap).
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
  // NOTE: the field row adds 88dp (56dp field + helper text + an 8dp seam) over the spec card.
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
          // ENGINEERING inset (data GRID_HORIZONTAL_PADDING): the hub publishes no row.
          paddingLeft: GRID_HORIZONTAL_PADDING,
          paddingRight: GRID_HORIZONTAL_PADDING,
          borderRadius: cornerRadiusFrom(md, container.shape(), container.height()),
          backgroundColor: container.color(),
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

/** The card's enter: fade in while growing from 80% (the M3 dialog scale-in approximation). */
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

/** The card's exit: the mirror image, shrinking to 90% while fading out. */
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
 * The mounted dialog surface's props: the dialog's own plus the draft signal (owned by the caller, so
 * it survives a close/reopen) and the unmount report.
 */
type DialogSurfaceProps = DatePickerDialogProps & {
  draft: Signal<string | undefined>
  onExited: () => void
}

/** The modal surface: scrim + card, each with its own motion; mounted fresh per open so enter replays. */
function DialogSurface(props: DialogSurfaceProps) {
  const tokens = useCompTokens<DatePickerTokenContract>(DATE_PICKER_TOKEN_NAME, DATE_PICKER_TOKENS)
  const md = useMaterialTheme()
  const container = tokens.modal.container
  const header = tokens.modal.header
  // One opacity spring on the default-effects token, NOT the enter/exit pairings (which snap an opacity).
  const scrim = createSpringFade('defaultEffects', md)
  const card = createMotion({
    enter: cardEnter(enterOverlayFrom(md)),
  })

  // Exit bookkeeping: `exiting` marks an exit in flight (a re-open reverses from it), `seq` keeps only
  // the LATEST exit able to report the unmount.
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

  // The display-mode switch is bidirectional (androidx DisplayModeToggleButton); both modes share the draft.
  const mode = signal<'calendar' | 'input'>('calendar')
  const input = createDateInputState(draft(), props)
  const inputFocused = signal(false)
  effect(() => {
    if (!inputFocused())
      return
    const unbind = keymap.bind('enter', () => input.canonicalize(), { when: 'always' })
    cleanup(unbind)
  })

  // A complete/empty input becomes the shared draft; partial or invalid text never overwrites it.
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
    // Guard under the disabled button: a boundary update between a render and a press cannot commit.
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

  // NOTE: a web click can deliver the press twice in one turn, which would toggle straight back.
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
    // The dialog stage (the audited Dialog shape): the scrim is the card's SIBLING, so a press in the
    // card never reaches the dismiss target — and the card must not be pressable, because a pressable
    // view is one accessibility element on iOS and would swallow the calendar.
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
      {/* The scrim: a backdrop, not a control — it takes the outside press and stays hidden from
          assistive tech and the Tab order (the Dialog ruling). */}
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
        // accessibility.md: the modal is a dialog, which names the surface and keeps the calendar reachable.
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
            ...(container.elevation().boxShadow === null
              ? {}
              : { boxShadow: container.elevation().boxShadow ?? undefined }),
          },
          card.style,
          props.style,
        ]}
      >
        {/* NOTE: the modal's slots are inverted against their names — the `headline` prop is the
            supporting text (label-large) and the draft the headline display (headline-large). */}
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
        {/* The dialog's divider above the actions, only when a confirm action exists. */}
        {props.confirm != null
          ? (
              // NOTE: padding, not Divider margins — a 100% rule plus margins overflows the end corner.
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
 * The modal date picker: a 360×524 card over the 32% scrim, with the 120dp header, the 40dp-cell grid,
 * a divider and the confirm action; the edit action swaps in the date-input field and the calendar action
 * back. Day presses update the draft only — `value`/`onChange` change on confirm, which validates the
 * draft against the current constraints (`undefined` stays committable).
 */
export function DatePickerDialog(props: DatePickerDialogProps) {
  const draft = signal<string | undefined>(normalizeISO(props.value))

  // Re-seed the draft from the committed value every time the dialog opens.
  effect(() => {
    if (props.open)
      draft.set(normalizeISO(props.value))
  })

  // Stays mounted until the surface's exit finishes (`onExited`), so a close always animates out.
  const mounted = signal(false)
  effect(() => {
    if (props.open)
      mounted.set(true)
  })

  // Escape closes while open, the same path as the scrim tap (the Dialog rule: `when: "always"`).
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

export interface DatePickerInputDialogProps {
  /** Whether the dialog shows. */
  open: boolean
  /** Called when the scrim is tapped or Escape pressed (closing is the caller's job). */
  onDismiss?: () => void
  /** The committed date (local ISO `YYYY-MM-DD`); `undefined` = none. */
  value?: string
  /** Called on `confirm` with the visible draft (`undefined` = a clear); only a valid or empty field commits. */
  onChange?: (iso: string | undefined) => void
  min?: string
  max?: string
  disabledDates?: string[]
  /** Dialog title (default "Select date"), rendered as the header's supporting text. */
  headline?: string
  /** The commit action; its `onPress` runs after `onChange` (close the dialog there). Omit for view-only. */
  confirm?: { label: string, onPress: () => void }
  testID?: string
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

/** The digits of any visible buffer (separators ignored, capped at the pattern's 8). */
export const dateBufferDigits = (raw: string): string => raw.replace(/\D+/g, '').slice(0, 8)

/** Every character the typed buffer may hold: digits and the page's separators. */
const DATE_BUFFER_SEPARATORS = '/.\- '

/**
 * The typed buffer after one edit: digits and `/ . - space` kept exactly as typed, anything else evicted,
 * the digit run capped at 8; formatting waits for Enter/blur (`canonicalize`).
 *
 * NOTE: androidx inserts delimiters live (`DateOutputTransformation`); the page forbids it while typing.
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

/** The canonical display of a digit run: "/" after the second and fourth digit (the resting shape). */
export function displayDateDigits(d: string): string {
  let out = d.slice(0, 2)
  if (d.length > 2)
    out += `/${d.slice(2, 4)}`
  if (d.length > 4)
    out += `/${d.slice(4, 8)}`
  return out
}

/** Eight digits → a strict ISO date through ./calendar (a real-calendar check), else `undefined`. */
export function isoFromDateDigits(d: string): string | undefined {
  if (d.length !== 8)
    return undefined
  return normalizeISO(`${d.slice(4)}-${d.slice(0, 2)}-${d.slice(2, 4)}`)
}

/** A strict ISO date → the field's seed display (a 3-digit year stays partial: the pattern cannot show it). */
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

export interface DateInputConstraints {
  min?: string
  max?: string
  disabledDates?: string[]
}

/**
 * The shared MM/DD/YYYY buffer for every text-entry surface: the text is exactly what was typed,
 * `draftISO`/`errorText` read the digit run, and `canonicalize` writes the display at Enter/blur
 * (accessibility.md §Accessible date input: never while typing).
 */
export function createDateInputState(
  initial: string | undefined,
  constraints: DateInputConstraints,
) {
  // Every edit lands here; the heal keeps only what the contract accepts, so the visible string and the
  // committable date never disagree.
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
  /** Write the canonical display; a buffer holding an unaccepted character is left alone. */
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

/** The visual field over a shared date-input state; blur canonicalizes the display, Enter is the caller's. */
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
      // TODO(nsh): an undefined `ref` is not a no-op ("no setter for property") — remove when it is.
      {...(props.inputRef === undefined
        ? {}
        : { inputRef: props.inputRef })}
      value={props.state.text()}
      onChange={({ value: raw }) => props.state.setText(raw)}
      error={props.state.errorText() != null}
      supportingText={props.state.errorText() ?? helper}
      // Leaving the field writes the canonical display (never before); the caller's own commit runs after.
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
 * The modal date input: a 328×512 card over the 32% scrim, with the 120dp header, the outlined
 * MM/DD/YYYY field and the divider + confirm chrome. The typed buffer IS the draft (complete and valid →
 * the ISO, empty → a clear), and only Enter/blur writes the canonical display.
 */
export function DatePickerInputDialog(props: DatePickerInputDialogProps) {
  // Stays mounted until the surface's exit finishes (`onExited`), so a close always animates out.
  const mounted = signal(false)
  effect(() => {
    if (props.open)
      mounted.set(true)
  })

  // Escape closes while open, the same path as the scrim tap (the Dialog rule: `when: "always"`).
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

/** The mounted input surface's props: the dialog's own plus the unmount report. */
type InputDialogSurfaceProps = DatePickerInputDialogProps & { onExited: () => void }

/** The input surface: scrim + card, each with its own motion; mounted fresh per open, so enter replays. */
function InputDialogSurface(props: InputDialogSurfaceProps) {
  const tokens = useCompTokens<DateInputTokenContract>(DATE_INPUT_TOKEN_NAME, DATE_INPUT_TOKENS)
  // NOTE: the input set publishes no scrim row, so it reads `comp.datePicker.scrim`.
  const pickerTokens = useCompTokens<DatePickerTokenContract>(
    DATE_PICKER_TOKEN_NAME,
    DATE_PICKER_TOKENS,
  )
  const md = useMaterialTheme()
  const container = tokens.modal.container
  const header = tokens.modal.header
  // One opacity spring on the default-effects token, NOT the enter/exit pairings (which snap an opacity).
  const scrim = createSpringFade('defaultEffects', md)
  const card = createMotion({
    enter: cardEnter(enterOverlayFrom(md)),
  })

  // Only the LATEST exit may report the unmount, and only while still closed.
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

  const input = createDateInputState(normalizeISO(props.value), props)
  // Enter writes the canonical display without leaving the field; confirm stays the commit.
  const fieldFocused = signal(false)
  effect(() => {
    if (!fieldFocused())
      return
    const unbind = keymap.bind('enter', () => input.canonicalize(), { when: 'always' })
    cleanup(unbind)
  })

  const commit = () => {
    // Hard block under the disabled button: a stale render cannot commit a non-committable buffer.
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

  // The opening focus: the date field itself. `setAccessibilityFocus` moves the screen reader only.
  let fieldNode: InputRef | undefined
  let focusedOnce = false
  effect(() => {
    if (focusedOnce || fieldNode === undefined)
      return
    focusedOnce = true
    setAccessibilityFocus(fieldNode)
  })

  return (
    // The dialog stage (the audited Dialog shape): the scrim is the card's hidden SIBLING.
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
      {/* The scrim: a backdrop hidden from assistive tech and the Tab order (the Dialog ruling). */}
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
            ...(container.elevation().boxShadow === null
              ? {}
              : { boxShadow: container.elevation().boxShadow ?? undefined }),
          },
          card.style,
          props.style,
        ]}
      >
        {/* The 120dp header (the input set's rows agree with the modal set's on every value). */}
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
        {/* The outlined field at androidx DateInputContent's insets (24 / 24 / 10). */}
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
            // accessibility.md §Labeling elements: the caller's headline names the field's purpose, the
            // pattern joins it as the helper text does.
            accessibilityLabel={`${props.headline ?? 'Date'}, MM/DD/YYYY`}
            placeholder="MM/DD/YYYY"
            inputRef={node => (fieldNode = node)}
            onFocusChange={focused => fieldFocused.set(focused)}
            testID={props.testID
              ? `${props.testID}-field`
              : undefined}
          />
        </View>
        {/* The divider above the actions, inset to the field's 24 (the set publishes no inset row). */}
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
