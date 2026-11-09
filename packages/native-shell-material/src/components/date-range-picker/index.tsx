/**
 * MD3 date range picker: the inline grid of the modal range selection — a
 * 7×6 day grid with endpoint circles, the in-range band and a today outline.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {DateRangePicker.kt,DatePicker.kt}
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   DatePickerModalTokens.kt
 *
 * UNIMPLEMENTED(component): the modal range-picker dialog wrapper —
 * .agents/skills/material-design/references/components/date-pickers/guidelines.md
 * "On compact breakpoints, such as mobile, a full-screen modal date picker is
 * recommended ... They're often used for selecting a date range." (the family
 * ships the inline grid only; dialog role, initial focus and scrim deferred;
 * reuse the audited dialog decisions).
 * UNIMPLEMENTED(component): the range title/headline with both selected dates —
 * .../date-pickers/guidelines.md anatomy "Headline" / "Selected date range";
 * androidx DateRangePicker.kt DateRangePickerDefaults.DateRangePickerHeadline(
 * selectedStartDateMillis, selectedEndDateMillis) is a polite live region
 * (DateRangePicker.kt:517-518). The grid shows only the month label; the
 * start/end header is deferred.
 * UNIMPLEMENTED(component): manual range entry — .../date-pickers/accessibility.md
 * "Enter dates manually by inputting text, without using the picker" /
 * guidelines "Modal date inputs allow the manual entry of dates ... a range of
 * dates in a dialog." The family has no input field or calendar/input toggle.
 * UNIMPLEMENTED(component): month/year dropdowns — .../date-pickers/accessibility.md
 * table "Month and year dropdowns | “{label}” | Button". The header is a month
 * Text + previous/next buttons only.
 * UNIMPLEMENTED(behavior): date-picker keyboard shortcuts / grid roving focus —
 * .../date-pickers/accessibility.md "Page up/down | Move to the same date on
 * next/previous month", "Home/End | Move to the first day of the month",
 * "Shift + Page up/down | Moves to the same date in the next/previous year",
 * "Shift + M/Y | Moves to the month/year list dropdown". The day cells are
 * ordinary Tab stops; no keymap/roving focus.
 */

import type { AnimatedColor, ComponentTokenTree, StaticColor } from '../../foundation/token/component-tokens'

import type { DateRangePickerTokenContract } from './tokens'
import { announce, effect, platform, signal, Text, untracked, View } from 'nsh'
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
  DATE_RANGE_PICKER_TOKEN_NAME,
  DATE_RANGE_PICKER_TOKENS,

} from './tokens'

export * from './tokens'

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
      role="button"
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

  const monthLabel = () => `${MONTH_NAMES[shown().m]} ${shown().y}`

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
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          columnGap: HEADER_GAP,
          paddingBottom: HEADER_SPACE_BELOW,
        }}
      >
        <Text
          style={[
            tokens.rangeSelection.month.subhead.type(),
            {
              color: tokens.rangeSelection.month.subhead.color(),
              flex: 1,
            },
          ]}
        >
          {monthLabel()}
        </Text>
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
      <View
        role="grid"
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
