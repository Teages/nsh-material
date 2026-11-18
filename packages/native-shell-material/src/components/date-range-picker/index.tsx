/**
 * MD3 date range picker: the 7×6 day grid with endpoint circles, the in-range band and a today outline,
 * plus its range header, month/year dropdowns and the modal dialog that hosts it.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/{DateRangePicker,DatePicker}.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/DatePickerModalTokens.kt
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
  /** Called with the next range state on every accepted day press. */
  onChange?: (range: { start?: string, end?: string }) => void
  /** Earliest selectable date (inclusive); clamps navigation too. */
  min?: string
  /** Latest selectable date (inclusive); clamps navigation too. */
  max?: string
  /** Dates that cannot be endpoints (a range may still span them). */
  disabledDates?: string[]
  /** First day of week: 0 = Sunday (default), 1 = Monday. */
  startWeekday?: 0 | 1
  /** The label above the start–end headline (default "Select date range"); ignored when `header` is false. */
  headline?: string
  /** Draws the range header above the grid (default true); `false` keeps the bare grid. */
  header?: boolean
  /** Moves the screen-reader and keyboard focus onto the grid's active day when it mounts. */
  focusOnMount?: boolean
  testID?: string
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

const GRID_COLUMNS = 7
/** The modal range grid is a constant six weeks (androidx RangeCalendar). */
const GRID_WEEKS = 6
const WEEKDAY_CELL = 40
const HEADER_GAP = 4
const HEADER_SPACE_BELOW = 4
/** The dropdown panels' ceiling (the date picker's in-place menus use the same). */
const MENU_MAX_HEIGHT = 320

const IS_ANDROID = platform.os === 'android'

/**
 * The colors of one day cell, in androidx's dayContentColor precedence: selected > inRange > today >
 * unselected. Pure data resolution — call it inside JSX/computed when it must be reactive.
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
  /** The cell fill: the endpoint circle, the in-range band, or `null` = transparent (static). */
  container: StaticColor | null
  /** The state-layer/ink color (static; fed to `withAlpha`, `ripple.ink` and the composite). */
  layer: StaticColor
  /** The today outline color (animatable), or `null` when no ring draws (androidx: `today && !selected`). */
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
    // androidx dayContentColor: a disabled selected cell keeps the selected content color; every other
    // disabled cell takes the plain one. The band stays full-alpha (no disabled row in either source).
    return {
      label: selected
        ? tokens.date.disabled.selectedContent()
        : tokens.date.disabled.labelText.color(),
      container: selected
        ? tokens.date.disabled.selectedContainer()
        : inRange
          ? tokens.rangeSelection.activeIndicator.container.color()
          : null,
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
 * One day cell: the press host (ripple, state layers, disabled gating) and its selection visuals.
 *
 * NOTE: a component, not an inline render, so its ripple instance survives a parent re-evaluation — a
 * fresh ripple per selection change would cut a running ink mid-press.
 */
function DayCell(props: {
  /** The cell's local ISO date (normalized upstream, static per cell). */
  iso: string
  /** The day number shown. */
  day: number
  /** Today as a local ISO string (the picker's mount-time today). */
  today: string
  start?: string
  end?: string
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
  const md = useMaterialTheme()
  const tokens = useCompTokens<DateRangePickerTokenContract>(
    DATE_RANGE_PICKER_TOKEN_NAME,
    DATE_RANGE_PICKER_TOKENS,
  )

  const cellSize = () => tokens.date.container.width()
  const cellHeight = () => tokens.date.container.height()

  // 48dp target, vertical only: a symmetric slop would push into the flush neighbors.
  const verticalSlop = (): { top: number, bottom: number } | undefined => {
    const v = hitSlopForTarget(cellSize(), cellHeight())
    return v === undefined
      ? undefined
      : { top: v, bottom: v }
  }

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

  /** The spoken name: the long date, the range role and ", today" (androidx's dayContentDescription). */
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

  // The today ring draws on band and disabled cells too (androidx: today && !selected).
  const outlineColor = () => colors().outline

  return (
    <View
      // TODO(nsh): a ref that is not a function is written back into read-only `props` — remove when fixed.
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
          // Band cells clip square so the per-cell band tiles seamlessly; every other cell is the circle.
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

/** The docked month grid for a start→end range; the selection is controlled. */
export function DateRangePicker(props: DateRangePickerProps) {
  const tokens = useCompTokens<DateRangePickerTokenContract>(
    DATE_RANGE_PICKER_TOKEN_NAME,
    DATE_RANGE_PICKER_TOKENS,
  )
  const md = useMaterialTheme()
  const startWd = () => props.startWeekday ?? 0
  const today = todayISO() // local date when the picker mounted
  const startDate = () => normalizeISO(props.start)
  const endDate = () => normalizeISO(props.end)

  // androidx's headline is a polite live region; this grid has no visual headline, so the same state change
  // is announced here (mount values are recorded, so an existing range stays silent).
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

  // Shown month, anchored on the range (end, else start, else today) and clamped into [min, max];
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

  // Follow external `start`/`end`/boundary changes: jump to the anchor's month, clamped as above.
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
  const activeISO = signal<string | undefined>(seedActive())
  /** The active day's day-of-month (the dropdowns keep it across months). */
  const dayOfActive = () =>
    parseISODate(activeISO() ?? startDate() ?? endDate() ?? todayISO())?.getDate() ?? 1
  const gridFocused = signal(false)
  let monthButtonNode: ViewRef | undefined
  let yearButtonNode: ViewRef | undefined
  // NOTE: a programmatic `focus()` does not deliver `onBlur` on every platform, so the grid leaves
  // explicitly before the focus moves.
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

  // Follow external changes while the focus is outside the grid; a cross-month arrow keeps its day.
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

  // The a11y table's two dropdown buttons; choosing a row only navigates the shown window.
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

  /** `GRID_WEEKS` × 7 slots for the shown month; blanks pad the weeks so the height stays stable. */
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

  /** One press: no start → start; start only → end (earlier restarts, same clears); complete → fresh start. */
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

  // Bound only while a day holds the keyboard focus and no dropdown covers the grid (keymap is app-wide).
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
    // NOTE: Space is not in the hub's table, but it is the standard activation key.
    const unbindSpace = keymap.bind('space', () => activateActive())
    cleanup(unbindSpace)
  })

  // The opening focus: the active day (androidx's rangePickerTopFocusTarget), taken from its ref callback
  // because the cells do not exist when the body runs; once per mount.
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
        {/* The triggers and their panels share one relative container above the grid, so the panel's rows
            are hit where they draw. */}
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
        {/* In-place panels, as androidx's year picker: an anchored Overlay's rows are not pointer-pressable. */}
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
        {/* The letters rotate with startWeekday; the a11y labels carry the full weekday names. */}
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
