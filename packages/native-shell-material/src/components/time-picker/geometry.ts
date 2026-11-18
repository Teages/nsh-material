/**
 * TimePicker's pure geometry, metrics and color resolvers.
 *
 * Split out of `./index` so the angle/radius/label maths can be pinned
 * headlessly without pulling in the renderers.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/specs.md
 * - .agents/skills/material-3/references/androidx-material3/{TimePicker,ScrollField}.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {TimePicker,TimeInput}Tokens.kt
 */

import type { AmPm } from '../../foundation/time'
import type {
  AnimatedColor,
  ComponentTokenTree,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken, TypeRole } from '../../foundation/token/keys'
import type { BaseTheme, ElevationRow } from '../../foundation/token/material-theme'
import type { TimeInputTokenContract, TimePickerTokenContract } from './tokens'
import { from12h } from '../../foundation/time'

/** Clock face: 24-hour (default) or 12-hour with an AM/PM segment. */
export type TimePickerVariant = 24 | 12

// ---------------------------------------------------------------------------
// Non-token lengths and opacities (hub measurements + androidx constants)
// ---------------------------------------------------------------------------

/** The card's content padding (hub measurements: 24dp on all sides). */
export const CARD_PADDING = 24
/**
 * accessibility.md Targets: icon buttons and the input's steppers are
 * 48×48, the same minimum as a dial number. A renderer length, not a token.
 */
export const CONTROL_TARGET = 48
/** androidx PeriodTogglePaddingOld: the gap before the 12h period toggle. */
export const PERIOD_GAP = 12
/** androidx SupportLabelTop: the supporting text's gap under the fields. */
export const SUPPORTING_TEXT_TOP_GAP = 7
/** androidx TimePickerDialogLayout: the action row's spacing. */
export const DIALOG_ACTIONS_GAP = 8
/** No disabled rows exist in either source — the nsh projection. */
export const DISABLED_CONTENT_OPACITY = 0.38
export const DISABLED_OUTLINE_OPACITY = 0.12
/** androidx ClockDisplayBottomMargin / ClockFaceBottomMargin. */
export const DISPLAY_TO_DIAL_GAP = 36
/** androidx VibrantHorizontalTimePickerGap: the landscape display↔dial gap. */
export const HORIZONTAL_DIAL_GAP_VIBRANT = 52
/** androidx VibrantPeriodToggleLargePadding: the horizontal toggle's top gap. */
export const HORIZONTAL_PERIOD_GAP = 16
export const DIAL_BOTTOM_MARGIN = 24
/** The TimeScroll wheel's label row (androidx ScrollFieldDefaults). */
export const SCROLL_LABEL_TYPE_ROLE: TypeRole = 'displayLarge'

// ---------------------------------------------------------------------------
// Geometry + metrics (pure; pinned independently by the tests)
// ---------------------------------------------------------------------------

/**
 * The dial's numeric geometry, so the pure angle helpers need no theme context.
 * The three label-ring numbers are androidx's (the hub publishes none).
 */
export const DIAL_METRICS = {
  /** OuterCircleToSizeRatio: where the outer label ring sits (101/256). */
  outerRadius: 101,
  /** InnerCircleToSizeRatio: the 24h inner label ring (69/256). */
  innerRadius: 69,
  /** androidx MaxDistance: at or past it a touch belongs to the inner ring. */
  ringSplit: 74,
  /**
   * The hub's dial target size (accessibility.md: "Targets for dial
   * selectors should be 48x48dp"); also androidx's MinimumInteractiveSize.
   * A renderer measurement, not a token row.
   */
  labelBox: 48,
  /** The minute rim: 60 marks, every 5th enlarged (renderer decision). */
  tickCount: 60,
  tickSize: 124,
  tickMinor: 1.5,
  tickMajor: 2.5,
  tickEvery: 5,
  /** Degrees per hour sector / per minute. */
  degreesPerHour: 30,
  degreesPerMinute: 6,
} as const

/** Big enough to reach a 12-hour ring: what a `ring` is. */
export type DialRing = 'outer' | 'inner'

/** The dial phase (androidx TimePickerSelectionMode). */
export type TimePickerPhase = 'hour' | 'minute'

export const DEG = Math.PI / 180

/**
 * The clock bearing of a point measured from the dial centre: degrees,
 * 0 at 12 o'clock, growing CLOCKWISE, in [0, 360). `dx` grows to the right
 * and `dy` DOWN (screen coordinates), so (0, -r) is 0° and (r, 0) is 90°.
 */
export function dialBearing(dx: number, dy: number): number {
  const deg = Math.atan2(dx, -dy) / DEG
  return ((deg % 360) + 360) % 360
}

/**
 * Which ring a point belongs to — androidx MaxDistance (74dp): at or past
 * it the INNER ring, inside it the OUTER ring. Only the 24h hour phase
 * uses the inner ring.
 */
export function dialRingFromPoint(dx: number, dy: number): DialRing {
  return Math.hypot(dx, dy) >= DIAL_METRICS.ringSplit
    ? 'outer'
    : 'inner'
}

/**
 * The number a dial point selects, as androidx's onTap/rotateTo compute
 * it. Hours come back on the 12-hour FACE (1..12, 12 = the 12 o'clock
 * sector); minutes in the phase's granularity: `"tick"` (a tap) snaps to
 * the 5-minute marks, `"precise"` (a drag) to the nearest minute.
 */
export function dialValueFromPoint(
  dx: number,
  dy: number,
  phase: TimePickerPhase,
  granularity: 'tick' | 'precise' = 'tick',
): number {
  const bearing = dialBearing(dx, dy)
  if (phase === 'hour') {
    const face = Math.round(bearing / DIAL_METRICS.degreesPerHour) % 12
    return face === 0
      ? 12
      : face
  }
  const step = granularity === 'tick'
    ? 5
    : 1
  const per = DIAL_METRICS.degreesPerMinute * step
  return (Math.round(bearing / per) * step) % 60
}

/** The 12-hour FACE number of an hour value (12 for 0 and 12). */
export function dialFaceHour(hour: number): number {
  const h = ((hour % 24) + 24) % 24
  const face = h % 12
  return face === 0
    ? 12
    : face
}

/**
 * The ring an hour value's selector handle rides: the inner ring is the
 * 24h clock's 12–23 half (androidx selectorPos `is24hour && isPm`).
 */
export function dialRingForHour(hour: number, variant: TimePickerVariant): DialRing {
  const h = ((hour % 24) + 24) % 24
  return variant === 24 && h >= 12
    ? 'inner'
    : 'outer'
}

/** The radius of the ring a value's handle rides. */
export function dialRadiusForValue(
  phase: TimePickerPhase,
  value: number,
  variant: TimePickerVariant,
): number {
  if (phase === 'minute')
    return DIAL_METRICS.outerRadius
  return dialRingForHour(value, variant) === 'inner'
    ? DIAL_METRICS.innerRadius
    : DIAL_METRICS.outerRadius
}

/**
 * The offset of a value's selector handle from the dial centre (points,
 * y down) — `pointForValue`'s counterpart of dialValueFromPoint.
 */
export function dialPoint(
  phase: TimePickerPhase,
  value: number,
  variant: TimePickerVariant = 24,
): { x: number, y: number } {
  const deg
    = phase === 'hour'
      ? (dialFaceHour(value) % 12) * DIAL_METRICS.degreesPerHour
      : (((value % 60) + 60) % 60) * DIAL_METRICS.degreesPerMinute
  const r = dialRadiusForValue(phase, value, variant)
  const rad = deg * DEG
  return { x: r * Math.sin(rad), y: -r * Math.cos(rad) }
}

/**
 * The 24h hour value of a 12-hour face sector on a ring: the outer ring
 * is hours 0–11 (its 12 o'clock sector IS midnight) and the inner ring is
 * hours 12–23 (12,13,…,23). The 12h clock ignores the ring and keeps the
 * period's own half-day, so 12 AM stays midnight.
 */
export function dialHourFromSector(
  sector: number,
  ring: DialRing,
  variant: TimePickerVariant,
  period: AmPm,
): number {
  const face = ((Math.round(sector) % 12) + 12) % 12 // 0 = the 12 o'clock sector
  if (variant === 12) {
    const h = face === 0
      ? 12
      : face
    return from12h(h, period) ?? 0
  }
  if (ring === 'inner') {
    return face === 0
      ? 12
      : face + 12
  }
  return face
}

/**
 * One pressable number on the dial. `value` is the number PRINTED on it
 * (hours 1..12 / 12..23, minutes 0..55 in steps of 5).
 */
export interface DialLabel {
  phase: TimePickerPhase
  ring: DialRing
  value: number
  /** Zero-padded for minutes ("05"), bare for hours. */
  text: string
  /** Offset of the label's centre from the dial centre (points, y down). */
  x: number
  y: number
}

const HOUR_FACE = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
const MINUTE_FACE = [
  0,
  5,
  10,
  15,
  20,
  25,
  30,
  35,
  40,
  45,
  50,
  55,
]

/**
 * The numbers a phase shows: 12 outer hour labels (all clocks), the 12
 * inner labels of the 24h clock (12,13,…,23), or the 12 five-minute marks.
 * Positions come from dialPoint, so the printed number and the handle for
 * that value always sit on the same spot.
 */
export function dialLabels(phase: TimePickerPhase, variant: TimePickerVariant = 24): DialLabel[] {
  const out: DialLabel[] = []
  if (phase === 'minute') {
    for (const m of MINUTE_FACE) {
      const p = dialPoint('minute', m, variant)
      out.push({
        phase,
        ring: 'outer',
        value: m,
        text: String(m).padStart(2, '0'),
        x: p.x,
        y: p.y,
      })
    }
    return out
  }
  for (const h of HOUR_FACE) {
    // The outer slot's own hour value: 12 o'clock is hour 0 on the 24h
    // clock and hour 12 on the 12h one; dialPoint only reads the slot.
    const p = dialPoint('hour', h % 12, variant)
    out.push({
      phase,
      ring: 'outer',
      value: h,
      text: String(h),
      x: p.x,
      y: p.y,
    })
  }
  if (variant === 24) {
    for (let h = 12; h <= 23; h++) {
      const p = dialPoint('hour', h, variant)
      out.push({
        phase,
        ring: 'inner',
        value: h,
        text: String(h),
        x: p.x,
        y: p.y,
      })
    }
  }
  return out
}

/**
 * Whether a label carries the current value's highlight: the hour label on
 * the value's ring, or the minute label nearest the value (androidx rounds
 * the minutes to the nearest 5 for this comparison).
 */
export function dialLabelSelected(
  label: DialLabel,
  hour: number,
  minute: number,
  variant: TimePickerVariant,
): boolean {
  if (label.phase === 'hour') {
    return (
      label.ring === dialRingForHour(hour, variant)
      && label.value === (variant === 12
        ? dialFaceHour(hour)
        : dialHourLabel(hour, variant))
    )
  }
  const m = ((minute % 60) + 60) % 60
  return label.value === (Math.round(m / 5) * 5) % 60
}

/**
 * The number printed on the hour label that carries `hour`: on the 12h
 * clock the face number (12 for 12 AM and 12 PM), on the 24h clock the
 * outer ring's 12,1..11 for 0..11 and the inner ring's 12..23 for 12..23.
 */
export function dialHourLabel(hour: number, variant: TimePickerVariant): number {
  const h = ((hour % 24) + 24) % 24
  if (variant === 12)
    return dialFaceHour(h)
  return h < 12
    ? dialFaceHour(h)
    : h
}

/**
 * The picker's geometry for the current style knobs. Everything the
 * renderers lay out comes from here, so the vibrant and uncontained
 * deltas are one function (and pinnable headlessly).
 */
export interface PickerMetrics {
  kind: 'dial' | 'input' | 'scroll'
  fieldW: number
  fieldH: number
  sepW: number
  periodW: number
  periodH: number
  shape: CornerToken
  periodShape: CornerToken
  contained: boolean
  containerShape: CornerToken
  containerElevation: ElevationRow
  padding: number
  /**
   * The dial layout: vertical (stacked display above the face) or horizontal
   * (the display column beside the face, the landscape form).
   */
  layout: 'vertical' | 'horizontal'
  /** The display↔face gap along the layout's axis (horizontal: 36 / 52 vibrant). */
  horizontalGap: number
  displayToDial: number
  bottomMargin: number
  itemH: number
}

/**
 * The two resolved token trees the geometry/color resolvers read (the
 * dial/scroll rows come from `picker`, the text-field rows from `input`).
 */
export interface TimePickerTokenSource {
  readonly picker: ComponentTokenTree<TimePickerTokenContract>
  readonly input: ComponentTokenTree<TimeInputTokenContract>
  /**
   * `false` when the caller passed the DEFAULTS (the data tests): a
   * reference/derive default must then be evaluated against `md`.
   * Resolved token trees (the renderer) read their accessor directly.
   */
  readonly resolved?: boolean
  /** The theme unresolved defaults are evaluated against (`resolved: false`). */
  readonly md?: BaseTheme
}

/**
 * A token leaf, resolved (an accessor) or a definition value (the tests
 * pass the defaults directly). A reference/derive default is a function that
 * takes the theme and returns a NODE, so the first call unwraps the node and
 * the next one reads its value; a resolved accessor ignores the argument and
 * returns its value in one step. Geometry literals pass through untouched.
 */
function read<T>(node: unknown, resolved: boolean, md: BaseTheme | undefined): T {
  let current: unknown = node
  if (resolved) {
    return (typeof current === 'function'
      ? (current as () => unknown)()
      : current) as T
  }
  if (md === undefined)
    throw new Error('timePickerMetrics: unresolved defaults (resolved: false) need tokens.md')
  for (let i = 0; i < 4 && typeof current === 'function'; i++) {
    current = (current as (md?: unknown) => unknown)(md)
  }
  return current as T
}

export function timePickerMetrics(
  tokens: TimePickerTokenSource,
  opts: {
    kind?: 'dial' | 'input' | 'scroll'
    vibrant?: boolean
    contained?: boolean
    is24?: boolean
    /** The dial layout (default vertical; the renderer resolves `auto`). */
    layout?: 'vertical' | 'horizontal'
  } = {},
): PickerMetrics {
  const kind = opts.kind ?? 'dial'
  const vibrant = opts.vibrant === true
  const contained = opts.contained !== false
  const is24 = opts.is24 === true
  const layout = opts.layout ?? 'vertical'
  const picker = tokens.picker
  const input = tokens.input
  const readNode = <T>(node: unknown) => read<T>(node, tokens.resolved !== false, tokens.md)
  const containerPad = contained ? CARD_PADDING : 0
  if (kind === 'dial') {
    const horizontal = layout === 'horizontal'
    // Hub time-selector width is 96dp; the 114dp row is the 24h vertical
    // (portrait) form only. Vibrant follows androidx ClockDisplayNumbers:
    // 132dp only when portrait AND 24-hour, otherwise 100dp.
    const portrait24 = is24 && !horizontal
    return {
      kind,
      layout,
      // androidx HorizontalTimePicker: ClockDisplayBottomMargin default /
      // VibrantHorizontalTimePickerGap vibrant (the landscape axis gap).
      horizontalGap: vibrant
        ? HORIZONTAL_DIAL_GAP_VIBRANT
        : DISPLAY_TO_DIAL_GAP,
      contained,
      containerShape: readNode(picker.container.shape),
      containerElevation: readNode(picker.container.elevation),
      padding: containerPad,
      fieldW: vibrant
        ? portrait24
          ? readNode(picker.vibrant.fieldWidthPortrait24h)
          : readNode(picker.vibrant.fieldWidth)
        : portrait24
          ? readNode(picker.timeSelector['24hVertical'].container.width)
          : readNode(picker.timeSelector.container.width),
      fieldH: vibrant
        ? readNode(picker.vibrant.fieldHeight)
        : readNode(picker.timeSelector.container.height),
      sepW: vibrant
        ? readNode(picker.vibrant.separatorWidth)
        : readNode(picker.timeSelector.separator.width),
      // Landscape uses the hub's horizontal period-selector rows
      // (md.comp.time-picker.period-selector.horizontal.container 216×38);
      // the vertical form keeps the 52×80 column.
      periodW: horizontal
        ? readNode(picker.periodSelector.horizontal.container.width)
        : vibrant
          ? readNode(picker.vibrant.periodSelectorWidth)
          : readNode(picker.periodSelector.vertical.container.width),
      periodH: horizontal
        ? readNode(picker.periodSelector.horizontal.container.height)
        : vibrant
          ? readNode(picker.vibrant.periodSelectorHeight)
          : readNode(picker.periodSelector.vertical.container.height),
      shape: vibrant
        ? readNode(picker.vibrant.fieldShape)
        : readNode(picker.timeSelector.container.shape),
      periodShape: vibrant
        ? readNode(picker.vibrant.periodSelectorShape)
        : readNode(picker.periodSelector.container.shape),
      displayToDial: vibrant
        ? readNode(picker.vibrant.verticalGap)
        : DISPLAY_TO_DIAL_GAP,
      bottomMargin: vibrant
        ? readNode(picker.vibrant.bottomMargin)
        : DIAL_BOTTOM_MARGIN,
      itemH: readNode(picker.scroll.itemHeight),
    }
  }
  if (kind === 'scroll') {
    return {
      kind,
      layout: 'vertical',
      horizontalGap: 0,
      contained,
      containerShape: readNode(picker.container.shape),
      containerElevation: readNode(picker.container.elevation),
      padding: containerPad,
      fieldW: readNode(picker.scroll.fieldWidth),
      fieldH: contained
        ? readNode(picker.scroll.fieldHeight)
        : readNode(picker.scroll.fieldHeightUncontained),
      sepW: readNode(picker.scroll.separatorWidth),
      periodW: vibrant
        ? readNode(picker.vibrant.periodSelectorWidth)
        : readNode(picker.periodSelector.vertical.container.width),
      periodH: contained
        ? readNode(picker.vibrant.periodSelectorHeight)
        : readNode(picker.vibrant.uncontainedToggleHeight),
      shape: readNode(picker.vibrant.fieldShape),
      periodShape: readNode(picker.vibrant.periodSelectorShape),
      displayToDial: 0,
      bottomMargin: 0,
      itemH: contained
        ? readNode(picker.scroll.itemHeight)
        : readNode(picker.scroll.itemHeightUncontained),
    }
  }
  return {
    kind,
    layout: 'vertical',
    horizontalGap: 0,
    contained,
    containerShape: readNode(input.container.shape),
    containerElevation: readNode(input.container.elevation),
    padding: containerPad,
    // androidx TimePickerTextField: the vibrant width is 100dp in every
    // orientation. The 132dp portrait row belongs to the dial display only.
    fieldW: vibrant
      ? readNode(input.vibrant.fieldWidth)
      : readNode(input.timeInputField.container.width),
    fieldH: vibrant
      ? readNode(input.vibrant.fieldHeight)
      : readNode(input.timeInputField.container.height),
    sepW: vibrant
      ? readNode(input.vibrant.separatorWidth)
      : readNode(input.timeInputField.separator.width),
    periodW: vibrant
      ? readNode(input.vibrant.periodSelectorWidth)
      : readNode(input.periodSelector.container.width),
    periodH: vibrant
      ? readNode(input.vibrant.periodSelectorHeight)
      : readNode(input.periodSelector.container.height),
    shape: vibrant
      ? readNode(input.vibrant.fieldShape)
      : readNode(input.timeInputField.container.shape),
    periodShape: vibrant
      ? readNode(input.vibrant.periodSelectorShape)
      : readNode(input.periodSelector.container.shape),
    displayToDial: 0,
    bottomMargin: 0,
    itemH: readNode(picker.scroll.itemHeight),
  }
}

/**
 * The resolved colors of the whole time-picker family (the dial, the
 * input, the scroll field, the display row and the period selector), for
 * `vibrant` or the standard set. Pure data resolution — call it inside
 * JSX/computed when it must be reactive; exported because headless tests
 * can only read TEXT spans, so fixtures bind probes to the same resolver.
 */
export interface TimePickerColorSet {
  /** The card's View background. */
  container: AnimatedColor
  /** The dial face (Canvas fillStyle). */
  dial: StaticColor
  /** The selected dial label's color — dim() may `withAlpha` it. */
  dialSelected: StaticColor
  /** The unselected dial labels — Canvas-composited and dim(). */
  dialUnselected: StaticColor
  /** The selector handle (Canvas fillStyle). */
  handle: StaticColor
  /** The selector centre dot (Canvas fillStyle). */
  center: StaticColor
  /** The selector track (Canvas strokeStyle). */
  track: StaticColor
  /** The active display field's View background. */
  timeSelectorSelectedContainer: AnimatedColor
  /** The resting display field's View background. */
  timeSelectorUnselectedContainer: AnimatedColor
  /** The display labels — dim() may `withAlpha` them. */
  timeSelectorSelectedLabel: StaticColor
  timeSelectorUnselectedLabel: StaticColor
  /** The period halves' fills — the hover/focus blend input. */
  periodSelectedContainer: StaticColor
  periodUnselectedContainer: StaticColor | null
  /** The period halves' state-layer/ink colors — withAlpha/blend/ink. */
  periodSelectedLabel: StaticColor
  periodUnselectedLabel: StaticColor
  /** The period outline — withAlpha-dimmed when disabled. */
  periodOutline: StaticColor
  /** The hh/mm field fill — the hover blend input as well. */
  inputFieldContainer: StaticColor
  /** The focused fill (a View background). */
  inputFieldFocusContainer: AnimatedColor
  /** The focused border. */
  inputFieldFocusOutline: AnimatedColor
  /** The field labels — withAlpha-dimmed when disabled. */
  inputFieldLabel: StaticColor
  /** The focused label's Text color. */
  inputFieldFocusLabel: AnimatedColor
  /** The error fill (a View background). */
  inputFieldErrorContainer: AnimatedColor
  /** The error border. */
  inputFieldErrorOutline: AnimatedColor
  /** The ":" separator — withAlpha-dimmed when disabled. */
  inputSeparator: StaticColor
  /** The ScrollField's container (a View background). */
  scrollContainer: AnimatedColor
  /** The wheel rows — withAlpha-projected when disabled. */
  scrollContent: StaticColor
  scrollSelectedContent: StaticColor
  /** The headline rows — dim() may `withAlpha` them. */
  headline: StaticColor
  /** The helper text — dim() may `withAlpha` it on the dial. */
  supporting: StaticColor
  /** The error helper text's Text color / the error field outline. */
  supportingError: AnimatedColor
  /** The INPUT set's headline row (a separate override address). */
  inputHeadline: AnimatedColor
  /** The INPUT set's supporting-text row. */
  inputSupporting: StaticColor
  /** The INPUT set's invalid range hint (androidx error color). */
  inputSupportingError: AnimatedColor
  /** The INPUT set's own period-selector rows (a separate override address). */
  inputPeriodSelectedContainer: StaticColor
  inputPeriodUnselectedContainer: StaticColor | null
  inputPeriodSelectedLabel: StaticColor
  inputPeriodUnselectedLabel: StaticColor
  inputPeriodOutline: StaticColor
}

export function timePickerColors(
  tokens: TimePickerTokenSource,
  opts?: { vibrant?: boolean },
): TimePickerColorSet {
  const picker = tokens.picker
  const input = tokens.input
  if (opts?.vibrant === true) {
    return {
      container: picker.vibrant.container(),
      dial: picker.vibrant.clockDial.container(),
      dialSelected: picker.vibrant.clockDial.selected(),
      dialUnselected: picker.vibrant.clockDial.unselected(),
      handle: picker.vibrant.selector(),
      center: picker.vibrant.selector(),
      track: picker.vibrant.selector(),
      timeSelectorSelectedContainer: picker.vibrant.timeSelector.selectedContainer(),
      timeSelectorUnselectedContainer: picker.vibrant.timeSelector.unselectedContainer(),
      timeSelectorSelectedLabel: picker.vibrant.timeSelector.selectedLabel(),
      timeSelectorUnselectedLabel: picker.vibrant.timeSelector.unselectedLabel(),
      periodSelectedContainer: picker.vibrant.periodSelector.selectedContainer(),
      periodUnselectedContainer: picker.vibrant.periodSelector.unselectedContainer(),
      periodSelectedLabel: picker.vibrant.periodSelector.selectedLabel(),
      periodUnselectedLabel: picker.vibrant.periodSelector.unselectedLabel(),
      periodOutline: picker.vibrant.periodSelector.outline(),
      inputFieldContainer: input.vibrant.fieldContainer(),
      inputFieldFocusContainer: input.vibrant.fieldFocusContainer(),
      inputFieldFocusOutline: input.vibrant.fieldFocusOutline(),
      inputFieldLabel: input.vibrant.fieldLabel(),
      inputFieldFocusLabel: input.vibrant.fieldFocusLabel(),
      inputFieldErrorContainer: input.vibrant.fieldErrorContainer(),
      inputFieldErrorOutline: input.vibrant.fieldErrorOutline(),
      inputSeparator: input.vibrant.separator(),
      scrollContainer: picker.vibrant.scroll.container.color(),
      scrollContent: picker.vibrant.scroll.content.color(),
      scrollSelectedContent: picker.vibrant.scroll.selectedContent.color(),
      headline: picker.headline.color(),
      supporting: picker.supportingText.color(),
      supportingError: picker.supportingText.error(),
      inputHeadline: input.headline.color(),
      inputSupporting: input.timeInputField.supportingText.color(),
      inputSupportingError: input.timeInputField.supportingText.error(),
      inputPeriodSelectedContainer: input.vibrant.periodSelector.selectedContainer(),
      inputPeriodUnselectedContainer: input.vibrant.periodSelector.unselectedContainer(),
      inputPeriodSelectedLabel: input.vibrant.periodSelector.selectedLabel(),
      inputPeriodUnselectedLabel: input.vibrant.periodSelector.unselectedLabel(),
      inputPeriodOutline: input.vibrant.periodSelector.outline(),
    }
  }
  return {
    container: picker.container.color(),
    dial: picker.clockDial.color(),
    dialSelected: picker.clockDial.selected.labelText.color(),
    dialUnselected: picker.clockDial.unselected.labelText.color(),
    handle: picker.clockDial.selector.handle.container.color(),
    center: picker.clockDial.selector.center.container.color(),
    track: picker.clockDial.selector.track.container.color(),
    timeSelectorSelectedContainer: picker.timeSelector.selected.container.color(),
    timeSelectorUnselectedContainer: picker.timeSelector.unselected.container.color(),
    timeSelectorSelectedLabel: picker.timeSelector.selected.labelText.color(),
    timeSelectorUnselectedLabel: picker.timeSelector.unselected.labelText.color(),
    periodSelectedContainer: picker.periodSelector.selected.container.color(),
    periodUnselectedContainer: null,
    periodSelectedLabel: picker.periodSelector.selected.labelText.color(),
    periodUnselectedLabel: picker.periodSelector.unselected.labelText.color(),
    periodOutline: picker.periodSelector.outline.color(),
    inputFieldContainer: input.timeInputField.container.color(),
    inputFieldFocusContainer: input.timeInputField.focus.container.color(),
    inputFieldFocusOutline: input.timeInputField.focus.outline.color(),
    inputFieldLabel: input.timeInputField.labelText.color(),
    inputFieldFocusLabel: input.timeInputField.focus.labelText.color(),
    inputFieldErrorContainer: input.timeInputField.container.color(),
    inputFieldErrorOutline: input.timeInputField.supportingText.error(),
    inputSeparator: input.timeInputField.separator.color(),
    scrollContainer: picker.scroll.container.color(),
    scrollContent: picker.scroll.content.color(),
    scrollSelectedContent: picker.scroll.selectedContent.color(),
    headline: picker.headline.color(),
    supporting: picker.supportingText.color(),
    supportingError: picker.supportingText.error(),
    inputHeadline: input.headline.color(),
    inputSupporting: input.timeInputField.supportingText.color(),
    inputSupportingError: input.timeInputField.supportingText.error(),
    inputPeriodSelectedContainer: input.periodSelector.selected.container.color(),
    inputPeriodUnselectedContainer: null,
    inputPeriodSelectedLabel: input.periodSelector.selected.labelText.color(),
    inputPeriodUnselectedLabel: input.periodSelector.unselected.labelText.color(),
    inputPeriodOutline: input.periodSelector.outline.color(),
  }
}
