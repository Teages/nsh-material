/**
 * MD3 date range picker for nsh, rebuilt on the token-data architecture
 * (L1 ./date-range-picker/tokens.ts (md.comp.date-range-picker.*) +
 * ./tokens.json's non-color columns + sys.json → L2 ../../foundation/theme.ts → this
 * renderer; ../button/index.tsx is the reference layering, ../menu/index.tsx the
 * per-row press-host precedent). The strict date layer of ./calendar
 * (see that module's DATE SEMANTICS header — it applies verbatim) is
 * IMPORTED, unchanged: local ISO `"YYYY-MM-DD"` strings, `undefined` =
 * unset, garbage strings treated as unset, lexicographic comparisons on
 * normalized strings.
 *
 * ── Which official data governs a RANGE grid ───────────────────────────
 * The hub ships range-selection rows ONLY inside the modal set
 * (md.comp.date-picker.modal.range-selection.*); the docked set has none.
 * Those rows (plus the modal set's shared day-grid rows) are APPLIED to
 * the embedded bare grid this component renders — JSON blocks `day`,
 * `label`, `band`, `todayOutline`, `stateLayers`, `weekdays`, `subhead`,
 * `disabled`. The modal SURFACE chrome (container, 128dp range header,
 * headline, text buttons) and the docked/year/menu rows are transcribed-
 * NOT-applied (JSON modalSurface/dockedSet/yearSelection/menuRows): the
 * callers own the surface the grid embeds into. Every value's source is
 * cited in the JSON; the notes below carry only the renderer's decisions.
 *
 * ## RANGE STATE MACHINE (day presses) — the legacy contract, pinned by
 * the root components.test boundary suite
 *
 * The selection is controlled — `start`/`end` in, `onChange({ start, end })`
 * out; navigating months never touches it. Presses walk this machine:
 *
 * - no `start`                  → press = new `start`
 *                                 (`{ start: iso, end: undefined }`)
 * - `start` set, no `end`       → earlier press = new `start` (restart);
 *                                 later press = `end` (complete:
 *                                 `{ start, end: iso }`); same day = clear
 *                                 (`{ start: undefined, end: undefined }`)
 * - complete (`start` + `end`)  → press = fresh `start`
 *
 * (androidx DateRangePickerState.setSelection agrees at the state level:
 * start ≤ end enforced, an end without a start clears both — JSON
 * behavior.rangeMachine.)
 *
 * ## CONSTRAINTS & DECISIONS (unchanged contracts)
 *
 * - `min`/`max` clamp the navigable months (prev/next IconButtons disable
 *   at the boundary months) AND disable out-of-range days. Days in
 *   `disabledDates` cannot be ENDPOINTS: their presses are swallowed.
 * - DECISION: a completed range MAY SPAN disabled (or out-of-range) days —
 *   the in-between band is purely geometric and does not re-validate the
 *   days it covers. Constraints gate new presses, not committed state; a
 *   committed endpoint disabled by a later boundary change dims per the
 *   androidx disabled rows (md.comp.date-range-picker.day.disabled.*).
 * - The grid is the fixed 6-week layout (height never jumps); slots
 *   outside the shown month are blank, non-interactive views.
 *
 * ## Visuals (spec-forced changes vs the legacy build — JSON prior-build delta)
 *
 * Endpoints are `primary` 40dp circles with `on-primary` labels; in-range
 * days carry the `secondary-container` active-indicator band (full-bleed
 * per-cell squares — the band's corner-full ENDS sit under the endpoint
 * circles, the androidx rectangle-between-circles rendering) with
 * `on-secondary-container` labels (legacy: primary-container pair);
 * today keeps a 1dp `primary` outline whenever it is not selected (also
 * on band and disabled cells — androidx Day: `today && !selected`);
 * day numbers and weekday headers are BODY-LARGE, the month subhead is
 * TITLE-SMALL on-surface-variant. Hover/focus are flat state layers on
 * the cell element (on-surface-variant unselected / on-primary selected /
 * primary today / on-primary-container in-range at the sys.state rates);
 * the PRESSED indication is the ink ripple — Android's native
 * `android.ripple`, the ported ./ripple ink elsewhere — per cell (the
 * legacy overlay children and their 12% pressed rate are gone). Disabled
 * days: `on-surface` @0.38 labels (selected endpoints keep a primary
 * circle @0.38 with `on-primary` @0.38 labels — the androidx DisabledAlpha
 * fallback; the band stays full-alpha, no row in either source). The
 * 48dp touch target rides VERTICAL-ONLY hitSlop (the connected-segmented-
 * button ruling: a symmetric slop would push a cell into its flush
 * neighbors).
 *
 * ## a11y
 *
 * The grid reports role "grid" of "row"s with "columnheader" weekday
 * cells (the hub labeling table); each enabled day is a `role="button"`
 * labeled with the long local date, its range role ("start of selected
 * range" / "in selected range" / "end of selected range") and ", today"
 * appended when it is today (androidx dayContentDescription stack);
 * endpoints report `accessibilityState.selected`.
 *
 * v1 conventions (documented approximations, ./calendar): en-US
 * month/weekday names and the `"March 14, 2024"` long format;
 * `startWeekday: 0` = Sunday-first (default), `1` = Monday-first.
 *
 * Reactivity: component bodies run once per mount — every reactive read
 * (component tokens, signals, props on DayCell) lives inside a JSX
 * expression or the accessor it calls. DayCell is a component (not an inline IIFE) so
 * each cell keeps ONE ripple instance for its lifetime: the legacy inline
 * cells would have re-created every ripple on each selection change and
 * cut a running ink mid-press.
 *
 * Compatibility: the public API is byte-compatible
 * (start/end/onChange/min/max/disabledDates/startWeekday/testID/class/
 * style; the `<testID>`/-prev/-next/-grid/-day-<iso> ids unchanged);
 * additive: the dateRangePickerColors() resolver (the fixture-probe
 * contract, ./menu precedent). No tokens.ts import remains.
 */

import type { AnimatedColor, ComponentTokenTree, StaticColor } from '../../foundation/component-tokens'

import type { DateRangePickerTokenContract } from './tokens'
import { effect, platform, signal, Text, untracked, View } from 'nsh'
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
import { useCompTokens } from '../../foundation/component-tokens'
import { Icon } from '../../foundation/icon'
import { useMaterialTheme } from '../../foundation/material-theme'
import { createRipple } from '../../foundation/ripple'
import {
  cornerRadius,
  hitSlopForTarget,
  springFrom,
  springTransition,
  stateLayerBackground,
  withAlpha,
} from '../../foundation/theme'
import { IconButton } from '../button'
import {
  DATE_RANGE_PICKER_TOKEN_NAME,
  DATE_RANGE_PICKER_TOKENS,

} from './tokens'
import data from './tokens.json'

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

/**
 * Typed view over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests).
 */
interface RangeData {
  grid: { columns: number, weeks: number }
  header: { gap: number, spaceBelow: number }
  weekdays: { cellSize: number }
}

const D = data as unknown as RangeData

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
  // border when today && !selected — JSON todayOutline.appliesWhen).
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
      onHoverMove={ripple.touchProps.onHoverMove}
      onHoverOut={ripple.touchProps.onHoverOut}
      onPressDown={() => {
        if (enabled())
          ripple.touchProps.onPressDown()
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
          // (JSON band.shapeNote); every other cell is the 40dp circle.
          borderRadius: band()
            ? 0
            : cornerRadius(tokens.date.container.shape(), cellSize()),
          backgroundColor: colors().container ?? undefined,
          borderWidth:
            outlineColor() !== null
              ? tokens.date.today.container.outline.width()
              : 0,
          borderColor: outlineColor() ?? undefined,
          transitionProperty: 'backgroundColor, borderColor',
          ...springTransition(springFrom(md, 'defaultEffects')),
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
 * JSON for every token source.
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
    for (let i = 0; i < D.grid.weeks * D.grid.columns; i++) {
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
        { width: D.grid.columns * tokens.date.container.width(), flexDirection: 'column' },
        props.style,
      ]}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          columnGap: D.header.gap,
          paddingBottom: D.header.spaceBelow,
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
                width: D.weekdays.cellSize,
                height: D.weekdays.cellSize,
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
            if (i % D.grid.columns === 0)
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
