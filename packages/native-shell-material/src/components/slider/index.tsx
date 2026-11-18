/**
 * MD3 Expressive slider: five size sets, the standard/centered/range variants,
 * horizontal or vertical, with an optional inset icon, a value indicator and
 * the `thumb`/`track` render slots.
 *
 * References:
 * - .agents/skills/material-design/references/components/sliders/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Slider.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/SliderTokens.kt
 *
 * nsh choices the references leave open:
 * - The drag is DIRECTION-LOCKED (`|dx| >= 6 && |dx| > |dy|`): the slider
 *   claims on move, not on start, so a surrounding Scroll keeps the touch.
 * - Range slots may CROSS while dragging ("whichever end you grab is the end
 *   you drag"); androidx's thumbs never cross. Reports ride `onChangeRange`.
 * - Vertical defaults to zero-at-the-bottom (the hub's vertical slider);
 *   androidx's `topToBottom` defaults true.
 * - A custom `thumb` keeps the standard 4dp-bar gap geometry (androidx
 *   measures the thumb and feeds its width into the gap).
 * - No ripple and no state layer: the pressed cue is the handle narrowing
 *   ("the slider handle shrinks in width and the value appears").
 * - A range renders TWO accessible elements (one per thumb), each with the
 *   pinned per-thumb value range (Slider.kt:1440-1545, 2891-3030); the ROOT
 *   drops its role/label (`accessible={false}`) so iOS does not merge the
 *   tree into one element. The drag/seek keep the documented crossing rule;
 *   the AT/keyboard stepping clamps each thumb at the other end (the pinned
 *   keyboard rule). The names are the caller label plus ", start"/", end"
 *   (the vendored Strings carry identifiers only; repeating "range" doubles
 *   a label that already says it). The root is a `group`, not a press
 *   button, so the two thumbs stay the only controls.
 * - The coarse step is the pinned PageUp/PageDown scheme (Slider.kt:1101-1175):
 *   a page of clamped(actualSteps/10,1,10) intervals. Space and Enter are
 *   consumed while focused: nsh activates a press host with them, and that
 *   press has no pointer, so seeking it would land on min. A held
 *   Space+Arrow chord has no keymap channel.
 */

import type { Bounds, JSX, ViewRef } from 'nsh'
import type { IconSource } from '../../foundation/icon'
import type { AnimatedColor } from '../../foundation/token/component-tokens'

import type { CornerToken } from '../../foundation/token/keys'
import type { SliderInteraction, SliderSize } from './data'
import type { SliderTokenContract } from './tokens'
import { cleanup, createMotion, effect, keymap, PanResponder, signal, Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { enterTransientFrom, exitOverlayFrom, specFromCurrent } from '../../foundation/motion'
import { hitSlopForTarget } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
// Size-set geometry and the pure colour/metric resolvers live in ./data.
import {
  sliderColors,
  sliderHandleWidth,
  sliderSize,
  sliderValueTextStyle,
} from './data'
import { SLIDER_TOKENS } from './tokens'

// Public surface of the split-out module (data views stay internal).
export { sliderColors, sliderHandleWidth, sliderSize, sliderValueTextStyle } from './data'

export type {
  SliderColors,
  SliderColorsState,
  SliderInteraction,
  SliderSize,
  SliderSizeGeometry,
} from './data'
export * from './tokens'

/**
 * An inset icon slot: a name from ./icon (sized + colored by the
 * slider) or a caller-built element (caller owns size and color).
 */
export type SliderIcon = IconSource | JSX.Element

/**
 * The layout axis (hub configuration "Orientation"; androidx
 * state.orientation).
 */
export type SliderOrientation = 'horizontal' | 'vertical'

/**
 * What a custom `thumb`/`track` slot receives — androidx SliderState's
 * public surface mapped to data (Slider.kt: value, trackRange, the
 * coercedValueAsFraction, isDragging; isFocused is androidx-internal but
 * the default thumb's narrowing needs it). Built fresh inside the JSX
 * expression that calls the slot, so every field is live per evaluation
 * (reactivity.md: components do not re-render — slot FUNCTIONS do).
 */
export interface SliderState {
  /** The first end's value (single mode: THE value). */
  value: number
  /** The second end's value in range mode; undefined otherwise. */
  value2: number | undefined
  /**
   * The rendered handle's fraction along the track, clamped 0..1
   * (androidx coercedValueAsFraction). With a `thumb` slot in range mode
   * the slot runs once PER HANDLE — `fraction` is that handle's; with a
   * `track` slot it is slot 0's (the caller derives the rest from
   * value/value2).
   */
  fraction: number
  /** A drag is in flight (androidx isDragging). */
  dragged: boolean
  /**
   * The slider holds keyboard focus (drives the default bar's
   * narrowing; androidx keeps isFocused internal).
   */
  focused: boolean
  disabled: boolean
  orientation: SliderOrientation
}

export interface SliderProps {
  /**
   * The current value (the source of truth; seek calls report, never own).
   * In range mode this is the FIRST end (the "start" handle's slot).
   */
  value: number
  /**
   * The second end's value — its PRESENCE turns on range (dual-handle)
   * mode (hub variant table "Range"). Slots may cross; the drawn track
   * sorts them.
   */
  value2?: number
  /** Lowest value (default 0). */
  min?: number
  /** Highest value (default 100). */
  max?: number
  /**
   * Value granularity (default 1); the value rounds onto the step grid
   * measured from `min` — which is also the `stops` grid.
   */
  step?: number
  /**
   * Called continuously while the value follows a drag or a tap — single
   * mode only (range mode reports through `onChangeRange`).
   */
  onChange?: (next: number) => void
  /**
   * Range mode's callback, called continuously with BOTH slots in slot
   * order `[value, value2]` (not sorted) while either end follows a drag,
   * tap or key.
   */
  onChangeRange?: (next: [number, number]) => void
  /**
   * Shows the value indicator above the active handle while dragging
   * (hub "Value Indicator: No (default), Yes").
   */
  labeled?: boolean
  /**
   * Expressive size (hub size sets): xs 16dp track (default) / s 24 /
   * m 40 / l 56 / xl 96, handles 44/44/44/68/108 × 4dp.
   */
  size?: SliderSize
  /**
   * The hub's stops configuration: one 4dp stop indicator per selectable
   * step-grid value. The trailing end stop is NOT this — it is part of
   * the standard track (guidelines contrast rule) and always renders
   * while its inactive segment exists.
   */
  stops?: boolean
  /**
   * Inset icon (standard sliders only, sizes m/l/xl — the hub gives XS
   * and S no icon rows): a name (colored on-primary on the active track)
   * or an element. Ignored in range mode and on centered sliders
   * (guidelines don't-use).
   */
  insetIcon?: SliderIcon
  /**
   * The centered variant (hub variants table "Centered — Available";
   * androidx SliderDefaults.CenteredTrack — "This track starts from the
   * center of the slider"): the active fill grows from the track's
   * midpoint toward the value — use it when zero (or the default) sits in
   * the middle of a positive-and-negative range. Single mode only; a
   * range slider ignores it.
   */
  centered?: boolean
  /**
   * Layout axis (hub configuration "Orientation: Horizontal (default),
   * Vertical"; androidx funnels VerticalSlider through the same impl).
   * Vertical roots a track-thick full-height column — the CALLER sizes
   * the height — and applies to standard sliders only: a range slider
   * renders horizontal (guidelines "Avoid using range sliders
   * vertically").
   */
  orientation?: SliderOrientation
  /**
   * Vertical direction (androidx VerticalSlider's `topToBottom`). The
   * default FALSE is the hub's own vertical slider — "Zero is at the
   * bottom" (bottom = min, top = max); androidx's default TRUE (top =
   * min) loses.
   */
  topToBottom?: boolean
  /**
   * The thumb render slot (androidx `thumb` — "the thumb to be displayed
   * on the slider, it is placed on top of the track. The lambda receives
   * a [SliderState]"): replaces the default bar while the anchor
   * positioning stays the component's. Compose the default bar with
   * `SliderThumb`.
   */
  thumb?: (state: SliderState) => JSX.Element
  /**
   * The track render slot (androidx `track` — "the track to be displayed
   * on the slider, it is placed underneath the thumb"): replaces the
   * WHOLE default track layer — segments, end stops, the stops
   * configuration and the inset icon (androidx keeps all of that inside
   * SliderDefaults.Track). The element fills the root's box.
   */
  track?: (state: SliderState) => JSX.Element
  /** Shows the disabled colors and takes no touches or keys. */
  disabled?: boolean
  /**
   * What screen readers read for the control. Defaults to "Slider": the
   * track draws no text, so with no label at all the control would be
   * unnamed in the accessibility tree — pass the adjacent label's text
   * (accessibility.md labeling).
   */
  accessibilityLabel?: string
  /** On the track container (the drag/press host). */
  testID?: string
  /**
   * Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles).
   */
  class?: string
  /** Style passthrough for the track container. */
  style?: any
}

/** Which end a gesture or the keyboard drives: 0 = `value`, 1 = `value2`. */
type End = 0 | 1

/**
 * The PageUp/PageDown value delta, from the pinned keyboard scheme
 * (androidx Slider.kt:1101-1175 `slideOnKeyEvents`): a page is
 * `clamp(actualSteps / 10, 1, 10)` steps of `range / actualSteps`, where
 * `actualSteps = steps + 1` (the interval count; 100 when continuous) and
 * `actualSteps / 10` is KOTLIN INT DIVISION (`/` on `Int`), not a floor of
 * a float ratio: 16 intervals page by 1, never 1.6. Our `step` IS the grid
 * interval (the family's last interval may be truncated, so the interval is
 * `step`, not `range / intervals`), so:
 * - stepped: `clamp(floor(intervals / 10), 1, 10) × step`
 *   (0..100 step 10 → 10; step 20 → 20; step 6 → 16 intervals → page 1 → 6);
 * - continuous: `10 × range / 100` = 10% of the range (0..100 → 10,
 *   0..10 → 1).
 *
 * The hub's "Space & Arrows" coarse step (sliders/accessibility.md
 * §Keyboard navigation) maps to these PageUp/PageDown keys: nsh's keymap
 * has no key-up channel, so a held Space+Arrow chord cannot be expressed.
 * Space and Enter themselves are consumed while focused (see the binding
 * below) so they do not activate the press host.
 */
export function sliderPageDelta(min: number, max: number, step?: number): number {
  const range = Math.max(0, max - min)
  if (range <= 0)
    return 0
  // The step grid's interval count (a non-divisible range keeps its
  // truncated last interval); continuous sliders take androidx's 100.
  const stepped = step !== undefined && step > 0
  const intervals = stepped
    ? Math.max(1, Math.floor(range / step))
    : 100
  // Kotlin `Int / Int` truncates: floor, not a float ratio.
  const page = Math.min(10, Math.max(1, Math.floor(intervals / 10)))
  return page * (stepped
    ? step
    : range / 100)
}

/**
 * The range thumbs' assistive-tech box: 44pt is iOS's minimum accessible
 * target (the frame VoiceOver reports); on Android the 48dp target is
 * already carried by the slider root's own `hitSlop` (the whole track is
 * the press host and lifts the 44dp handle row to 48), so the a11y box
 * stays 44 on every platform. A house measurement — no hub row publishes
 * the thumb's hit box.
 */
const THUMB_A11Y_TARGET = 44

/**
 * The MD3 Expressive slider: a thick rounded track (active `primary`,
 * inactive `secondary-container`) with a vertical handle bar that
 * narrows while pressed/dragged/focused, segment gaps around the
 * handle, a trailing end stop, optional per-step stops, an optional
 * inset icon, five sizes, a range mode, the centered variant, the vertical
 * orientation and androidx-style thumb/track render slots. Drag or tap to
 * seek; arrows step while keyboard-focused.
 */
export function Slider(props: SliderProps) {
  /**
   * The Slider's own component tokens (md.comp.slider.*), bound to the
   * nearest theme once per body — an unregistered slider still resolves the
   * defaults in ./tokens.ts.
   */
  const tokens = useCompTokens<SliderTokenContract>('slider', SLIDER_TOKENS)
  // The inset icon has NO hub color row: it sits on the active (primary)
  // track, so the color section's on-primary role is applied. Reading sys
  // directly keeps the invented row out of the token namespace.
  const md = useMaterialTheme()
  let track: ViewRef | undefined
  // Gesture state, kept in plain closures: measured once per drag on grant,
  // then reused for every move — per axis (a slider renders on ONE axis;
  // the measure fills both, the seek reads the active one).
  let originX = 0
  let width = 0
  let originY = 0
  let height = 0
  /**
   * The measured length along the ACTIVE axis (the px denominator of
   * every seek).
   */
  // eslint-disable-next-line ts/no-use-before-define -- body-scoped accessors read lazily
  const axisLen = () => (vertical()
    ? height
    : width)
  // The end the current gesture grabbed (decided at claim time by nearest
  // handle, then HELD for the whole gesture) — a signal so only THAT
  // handle narrows while dragging (androidx's per-thumb drag interaction);
  // the keyboard's active end is the `activeEnd` signal (the last end a
  // gesture or key drove).
  const dragEnd = signal<End>(0)
  const activeEnd = signal<End>(0)
  // The active axis length in points (root onLayout — width horizontally,
  // height vertically): the per-step stops' px tests read it.
  const axisLength = signal(0)

  // Whether the slider (its root, or one of a range's thumbs) holds the
  // keyboard focus (drives the arrow bindings below AND the handle
  // narrowing — focus.handle.width 2dp).
  const focused = signal(false)
  /**
   * In range mode, the thumb that holds the focus (0 start, 1 end): only
   * that handle narrows (androidx's per-thumb focus ring, Slider.kt
   * 1456-1478), and the keyboard/home/end/page keys drive it.
   */
  const focusEnd = signal<End | null>(null)
  // Pointer hover (the hover color row group; the handle width stays 4dp).
  const hovered = signal(false)
  // Whether a granted drag is in flight (drives the narrowing + label).
  const dragging = signal(false)
  // Pointer down before a drag claims. specs.md Pressed narrows the handle
  // and accessibility.md shows the value on press, not only after a move.
  const pressed = signal(false)
  // The value indicator mounts on drag start and STAYS mounted until its
  // fade-out finishes (the value label reports back via `onExited`).
  const labelMounted = signal(false)

  // The render slots, as accessors (the JSX gates re-read them).
  const thumbSlot = () => props.thumb
  const trackSlot = () => props.track
  /**
   * The slot state, built inside the CALLING JSX expression so every
   * field is a live read (a closure choice rebuilds per change —
   * jsx-and-components.md; an <If> branch would freeze it).
   */
  const slotState = (fraction: number): SliderState => ({
    value: props.value,
    value2: props.value2,
    fraction,
    dragged: dragging(),
    focused: focused(),
    disabled: props.disabled === true,
    // eslint-disable-next-line ts/no-use-before-define -- body-scoped accessors read lazily
    orientation: vertical()
      ? 'vertical'
      : 'horizontal',
  })

  // Range mode is "value2 is present" — evaluated per render (reactive).
  const isRange = () => props.value2 !== undefined
  // One size set's geometry (md.comp.slider.<xsmall..xlarge>.*) — a fresh
  // token read per evaluation, so a theme override follows.
  const sizeRow = () => sliderSize(props.size ?? 'xs', tokens)
  // Common geometry rows (the hub's set-root leaves).
  const stopSize = () => tokens.stopIndicator.size()
  const stopShape = () => tokens.stopIndicator.shape()
  const innerCorner = () => tokens.active.track.innerCorner.cornerSize()
  const gapToken = () => tokens.active.handle.leadingSpace()
  const restHandleWidth = () => tokens.handle.width()
  const activeHandleWidth = () => tokens.active.handle.width()
  // The per-state color row group to read: press (= drag) outranks focus,
  // focus outranks hover. A disabled slider paints the disabled rows (the
  // hub's own disabled colors/opacities — composed by the resolver).
  const interaction = (): SliderInteraction | undefined =>
    props.disabled
      ? undefined
      : dragging() || pressed()
        ? 'pressed'
        : focused()
          ? 'focus'
          : hovered()
            ? 'hover'
            : undefined
  /**
   * One end's handle is in the narrowed state: the drag grabbed it, the
   * pointer is down on it, or (single mode) the root holds focus.
   */
  const endEngaged = (end: End) =>
    ((dragging() || pressed()) && dragEnd() === end)
    || focusEnd() === end
    || (!isRange() && focused() && end === 0)
  const colors = () =>
    sliderColors({
      disabled: props.disabled === true,
      interaction: interaction(),
    }, tokens)
  // The layout axes of the gap wave — both reactive prop reads. VERTICAL
  // applies to STANDARD sliders only (guidelines "Avoid using range
  // sliders vertically"; androidx ships no vertical range): a range slider
  // renders horizontal. CENTERED applies to single mode only (no centered
  // range in the hub/androidx).
  const vertical = () => props.orientation === 'vertical' && !isRange()
  const centered = () => props.centered === true && !isRange()
  // Vertical direction: the hub's own vertical slider reads "Zero is at
  // the bottom" (bottom = min) — the DEFAULT; topToBottom = true flips to
  // androidx's VerticalSlider default (top = min).
  const minAtTop = () => vertical() && props.topToBottom === true
  /**
   * An end's fraction measured from the TOP of a vertical track
   * (bottom-to-top sliders mirror: max at top).
   */
  const yFracOf = (end: End) => {
    const f = end === 1
      // eslint-disable-next-line ts/no-use-before-define -- body-scoped accessors read lazily
      ? frac1()
      // eslint-disable-next-line ts/no-use-before-define -- body-scoped accessors read lazily
      : frac0()
    return minAtTop()
      ? f
      : 1 - f
  }

  /**
   * Clamps `raw` to the range and snaps it to the nearest step value that
   * lies within the range.
   *
   * MD3 semantics (pre-rebuild decision): the value is always a multiple of
   * `step` measured from `min` — the step grid, which is also the stops
   * grid — and always inside `[min, max]`. A non-divisible range therefore
   * never reports its `max`, and rounding cannot overshoot into an
   * out-of-range step.
   */
  const clampStep = (raw: number) => {
    const min = props.min ?? 0
    const max = props.max ?? 100
    const step = props.step && props.step > 0
      ? props.step
      : 1
    const clamped = Math.min(max, Math.max(min, raw))
    const lastIndex = Math.floor((max - min) / step)
    const index = Math.min(lastIndex, Math.max(0, Math.round((clamped - min) / step)))
    const stepped = index * step + min
    // Clean up float noise so equal values compare equal.
    return Math.round(stepped * 1e6) / 1e6
  }

  /** 0..1 where `v` sits in the range. */
  const fracOf = (v: number) => {
    const min = props.min ?? 0
    const max = props.max ?? 100
    if (max <= min)
      return 0
    return Math.min(1, Math.max(0, (v - min) / (max - min)))
  }

  /** The two ends' fractions (accessors — reactive in JSX). */
  const frac0 = () => fracOf(props.value)
  const frac1 = () => fracOf(props.value2 ?? props.value)
  /**
   * The drawn active span (the SORTED pair in range mode; centered
   * single mode draws between the CENTER axis and the value — androidx
   * isCentered).
   */
  const drawnLo = () => (centered()
    ? Math.min(frac0(), 0.5)
    // eslint-disable-next-line ts/no-use-before-define -- body-scoped accessors read lazily
    : lo())
  const drawnHi = () => (centered()
    ? Math.max(frac0(), 0.5)
    // eslint-disable-next-line ts/no-use-before-define -- body-scoped accessors read lazily
    : hi())
  /** The drawn active span (the SORTED pair in range mode). */
  const lo = () => (isRange()
    ? Math.min(frac0(), frac1())
    : 0)
  const hi = () => (isRange()
    ? Math.max(frac0(), frac1())
    : frac0())

  /**
   * The step-grid fractions for the stops configuration: one per
   * selectable grid value. The LAST point coincides with the trailing
   * end stop (androidx skips it whenever the stop indicator draws), and
   * in range mode the first coincides with the LEADING end stop.
   */
  const stopFractions = (): number[] => {
    const min = props.min ?? 0
    const max = props.max ?? 100
    const step = props.step && props.step > 0
      ? props.step
      : 1
    const lastIndex = Math.floor((max - min) / step)
    if (lastIndex <= 0)
      return []
    const all: number[] = []
    for (let i = 0; i <= lastIndex; i++) {
      const g = (i * step) / (max - min)
      if (g >= 1)
        break // the trailing end stop owns the last position
      if (isRange() && g <= 0)
        continue // the leading end stop owns 0
      // eslint-disable-next-line ts/no-use-before-define -- body-scoped constant
      if (all.length >= MAX_STOPS)
        break
      all.push(g)
    }
    return all
  }

  /**
   * How far a stop's center sits from `g * length`, measured from the min
   * end. androidx draws ticks with `lerp(corner, length - corner, tick)`
   * (`Slider.kt` drawTrack), so the 0 and 1 stops sit inside the rounded
   * caps instead of on the outer edge.
   */
  const stopCenterShift = (g: number) => {
    const lead = sizeRow().trackCornerLeading
    const trail = sizeRow().trackCornerTrailing
    return lead * (1 - g) - trail * g
  }
  /** The same shift in screen space (a bottom-min vertical track flips). */
  const stopScreenShift = (g: number) =>
    vertical() && !minAtTop()
      ? -stopCenterShift(g)
      : stopCenterShift(g)

  /**
   * A grid stop hides inside a handle's gap (androidx skips ticks within
   * endGap = half handle + 6dp of a thumb center); px test, so it needs
   * the measured width (0 pre-layout → nothing skipped, harmless).
   */
  const inHandleGap = (g: number) => {
    const w = axisLength()
    if (w <= 0)
      return false
    const gap = activeHandleWidth() / 2 + gapToken()
    const px = g * w + stopCenterShift(g)
    const near = (f: number) => Math.abs(px - f * w) < gap
    return isRange()
      ? near(frac0()) || near(frac1())
      : near(frac0())
  }

  /**
   * A grid stop hides inside the centered SEAM — the 6dp gap-token dead
   * zone at the center axis (androidx tickCenterGap: the fill's opposite
   * edge retreats by the token, leaving no room for a dot).
   */
  const inCenterSeam = (g: number) =>
    centered() && axisLength() > 0 && Math.abs(g - 0.5) * axisLength() < gapToken()

  /**
   * The stops layer's hard cap (guidelines: "Avoid having too many stop
   * indicators on a slider, because it can become visually crowded") —
   * also the guard against an unsane step flooding the tree with dots.
   */
  const MAX_STOPS = 100

  /**
   * Reports `next` for slot `end`: slot 1 — or slot 0 in range mode — goes
   * through `onChangeRange` with both slots in slot order; slot 0 in single
   * mode keeps the plain `onChange` (identical to the pre-range behavior).
   * Ends are NOT clamped against each other: slots may cross, and the
   * drawn track sorts them ("whichever end you grab is the end you drag").
   */
  const applyEnd = (end: End, next: number) => {
    if (isRange()) {
      props.onChangeRange?.(end === 0
        ? [next, props.value2 ?? props.value]
        : [props.value, next])
    }
    else {
      props.onChange?.(next)
    }
  }

  /**
   * In range mode, the end whose handle lies NEAREST `xInView` (track
   * positions in points; needs `width`, so only valid after a measure).
   */
  const nearestEnd = (xInView: number): End => {
    const d0 = Math.abs(xInView - frac0() * width)
    const d1 = Math.abs(xInView - frac1() * width)
    return d0 <= d1
      ? 0
      : 1
  }

  /**
   * Maps a position along the ACTIVE axis (points from the axis origin)
   * to a value: clamped to the track, and mirrored on a bottom-to-top
   * vertical slider (screen down = decreasing — the hub's "zero at the
   * bottom"; topToBottom un-mirrors).
   */
  const valueAt = (posInView: number) => {
    const min = props.min ?? 0
    const max = props.max ?? 100
    const f = Math.min(1, Math.max(0, posInView / axisLen()))
    const along = vertical() && !minAtTop()
      ? 1 - f
      : f
    return min + along * (max - min)
  }

  /**
   * Seeks to a position in the track container, in points along the
   * active axis. This is the CLAIM/TAP moment: in range mode it decides
   * which end the gesture drives — the handle NEAREST the touch — and
   * remembers it for the moves that follow (a drag never re-picks
   * mid-gesture).
   */
  const seek = (posInView: number) => {
    if (props.disabled || axisLen() <= 0)
      return
    const next = clampStep(valueAt(posInView))
    const grabbed = isRange()
      ? nearestEnd(posInView)
      : 0
    dragEnd.set(grabbed)
    // Only signal on a real end change: in single mode this is always 0,
    // so seeks never re-render through `activeEnd` (the value change does
    // that anyway).
    if (activeEnd() !== grabbed)
      activeEnd.set(grabbed)
    applyEnd(grabbed, next)
  }

  /** Applies `next` to the end the current gesture grabbed. */
  const moveGrabbedEnd = (posInView: number) => {
    if (props.disabled || axisLen() <= 0)
      return
    applyEnd(dragEnd(), clampStep(valueAt(posInView)))
  }

  /** The step grid's increment: `step`, or one value unit (hub: "one value"). */
  const stepSize = () => (props.step && props.step > 0
    ? props.step
    : 1)

  /** The end's current value (slot order: 0 = value, 1 = value2). */
  const endValue = (end: End) => (end === 1
    ? props.value2 ?? props.value
    : props.value)

  /**
   * The bounds the end may move within: single = the whole range; in range
   * mode each thumb's range ends at the OTHER thumb (pinned Slider.kt:
   * 2891-2955 start `trackRange.start..endValue`, 2957-3020 end
   * `startValue..trackRange.endInclusive`). The DRAG path does not use
   * these — slots may CROSS while dragging (the header's documented
   * choice) — only the AT/keyboard steppers do.
   */
  const endBounds = (end: End): [number, number] => {
    const min = props.min ?? 0
    const max = props.max ?? 100
    if (!isRange())
      return [min, max]
    return end === 0
      ? [min, props.value2 ?? props.value]
      : [props.value, max]
  }

  /**
   * Applies `next` to `end`, clamped into the end's own bounds — the ONE
   * stepper behind the arrow keys, Home/End and the accessibility
   * increment/decrement actions, so an AT user gets exactly the keyboard's
   * arithmetic (and a range thumb can never cross its partner by keyboard).
   */
  const moveEnd = (end: End, next: number) => {
    const [lo, hi] = endBounds(end)
    applyEnd(end, clampStep(Math.min(hi, Math.max(lo, next))))
  }

  /** Moves `end` by `delta` steps. */
  const stepEnd = (end: End, delta: number) => {
    moveEnd(end, endValue(end) + delta * stepSize())
  }

  /**
   * The PageUp/PageDown jump: the pinned page delta ([[sliderPageDelta]])
   * added to the end's value, then the same clamping as every other
   * keyboard step.
   */
  const pageEnd = (end: End, sign: number) => {
    moveEnd(
      end,
      endValue(end) + sign * sliderPageDelta(props.min ?? 0, props.max ?? 100, props.step),
    )
  }

  /**
   * Measures the track and seeks to `pageX`. The GRAB is decided
   * SYNCHRONOUSLY whenever the geometry is already known (width > 0 — a
   * previous gesture measured it): a pan-responder move can be
   * dispatched BETWEEN the grant and the measure resolution (headless
   * engine pointer.rs), and it would run `moveGrabbedEnd` on the STALE
   * `dragEnd` of the previous gesture before the async seek could pick
   * the nearest end. So a grant-time seek runs at once from the
   * last-measured geometry, deciding `dragEnd`/`activeEnd` and applying
   * the value before any move can run; the async measure then only
   * REFRESHES originX/width — no re-pick, no value re-apply (a late
   * re-pick is exactly the bug this guards). On the very first gesture
   * (width <= 0) there is no geometry to decide from: the .then sets it
   * and runs the seek once, and earlier moves no-op on the width guard,
   * as before.
   */
  const measureAndSeekAt = (page: { x: number, y: number }) => {
    const known = axisLen() > 0
    if (known) {
      seek(vertical()
        ? page.y - originY
        : page.x - originX)
    }
    void track?.measure().then((m) => {
      if (!m)
        return
      originX = m.pagePosition.x
      width = m.bounds.size.width
      originY = m.pagePosition.y
      height = m.bounds.size.height
      if (!known) {
        seek(vertical()
          ? page.y - originY
          : page.x - originX)
      }
    })
  }

  /**
   * Records which range thumb the pointer is over, without seeking. A
   * press that has not moved yet still narrows that handle and shows the
   * value indicator (specs Pressed). The geometry refresh matches
   * [[measureAndSeekAt]] so the first press, before any drag, has an origin.
   */
  const pinPressedEnd = (page: { x: number, y: number }) => {
    const pick = () => {
      if (!isRange() || axisLen() <= 0)
        return
      const pos = vertical()
        ? page.y - originY
        : page.x - originX
      const end = nearestEnd(pos)
      dragEnd.set(end)
      if (activeEnd() !== end)
        activeEnd.set(end)
    }
    if (axisLen() > 0)
      pick()
    void track?.measure().then((m) => {
      if (!m || !pressed())
        return
      originX = m.pagePosition.x
      width = m.bounds.size.width
      originY = m.pagePosition.y
      height = m.bounds.size.height
      pick()
    })
  }

  const responder = PanResponder.create({
    // Never claim on touch down: a scroll beginning on the slider must
    // keep the touch. Claim on move instead, once the slider's OWN axis
    // dominates (the vertical transpose claims on VERTICAL intent — see
    // the header's note on the scrolling-parent trade).
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, g) => {
      if (props.disabled)
        return false
      return vertical()
        ? Math.abs(g.dy) >= 6 && Math.abs(g.dy) > Math.abs(g.dx)
        : Math.abs(g.dx) >= 6 && Math.abs(g.dx) > Math.abs(g.dy)
    },
    onPanResponderGrant: (e) => {
      dragging.set(true)
      measureAndSeekAt({ x: e.pageX, y: e.pageY })
    },
    onPanResponderMove: (_, g) => {
      if (axisLen() > 0) {
        moveGrabbedEnd(vertical()
          ? g.y0 + g.dy - originY
          : g.x0 + g.dx - originX)
      }
    },
    // Release (and the system stealing the touch) end the drag — and with
    // it the value indicator's shown state (its exit fade plays first).
    onPanResponderRelease: () => dragging.set(false),
    onPanResponderTerminate: () => dragging.set(false),
  })

  // Arrow/Home/End/Page-key stepping while the slider (or a range thumb)
  // holds the keyboard focus — never while disabled. Bindings are
  // app-global, so they exist only while focused (effect + cleanup).
  // Handlers read `props` at call time, so the effect never rebinds on mere
  // value changes; reading `props.disabled` here means flipping it mid-focus
  // re-runs this effect and unbinds. The driven end is the focused thumb in
  // range mode, else the last-driven end (single mode: always 0). Every
  // stepper moves within the end's own bounds (Slider.kt:2891-3030), so a
  // keyboard/AT step can never cross a range's other thumb.
  effect(() => {
    if (!focused() || props.disabled)
      return
    const driven = () => focusEnd() ?? activeEnd()
    // `repeat: true` on the whole group: it is what lets a HELD key walk
    // (per `KeyBindingOptions`, off means fire once until release); Home/End
    // are idempotent, so repeating them is harmless, and a held
    // PageUp/PageDown keeps paging (the pinned KeyDown handling).
    const unbind = keymap.bind(
      {
        left: () => stepEnd(driven(), -1),
        right: () => stepEnd(driven(), 1),
        home: () => moveEnd(driven(), endBounds(driven())[0]),
        end: () => moveEnd(driven(), endBounds(driven())[1]),
        // The coarse step: the pinned PageUp/PageDown scheme (Slider.kt:
        // 1101-1175). See [[sliderPageDelta]].
        pageup: () => pageEnd(driven(), 1),
        pagedown: () => pageEnd(driven(), -1),
      },
      { repeat: true },
    )
    // nsh presses the focused view on Space and Enter. That press has no
    // pointer, and seeking it writes min. Both are consumed instead (nsh
    // 0.6.0 `KeyBindingOptions.forFocus`: a binding of the focus's own keys
    // takes them before the platform presses the control); the coarse step
    // stays on PageUp/PageDown.
    const unbindFocusKeys = keymap.bind(
      {
        'space': () => {
          // Consumed: a press with no pointer would seek to min.
        },
        'enter': () => {
          // Same press-activation path as Space.
        },
        // The same keys with Shift (the platform presses on those too).
        'shift+space': () => {},
        'shift+enter': () => {},
      },
      { repeat: true, forFocus: true },
    )
    cleanup(() => {
      unbind()
      unbindFocusKeys()
    })
  })

  // Value-indicator mount/unmount (tooltip.tsx's pattern): drag start
  // mounts the indicator (its `enter` motion plays at creation); only the
  // indicator's own finished fade-out unmounts it. Horizontal-only — no
  // hub row places a vertical bubble (recorded, not improvised).
  effect(() => {
    if (props.labeled && (dragging() || pressed()) && !vertical())
      labelMounted.set(true)
  })

  // ── Geometry (all resolved inside JSX accessors — reactive) ──────────
  // The track sits vertically centered in the handle-height root.
  const trackTop = () => (sizeRow().handle - sizeRow().track) / 2
  // The gap each side of a handle center: half the ACTIVE handle width
  // (active.handle.width) + the leading-space token (androidx
  // ThumbTrackGapSize = ActiveHandleLeadingSpace; the drawn bar narrows
  // inside an unchanged footprint).
  const gapPx = activeHandleWidth() / 2 + gapToken()
  // ── Centered-seam gaps (androidx drawTrack(isCentered)) ──────────────
  // A segment's inner edge carries the THUMB gap (half handle + 6dp) when
  // the handle abuts it — at exactly 0.5 BOTH do (androidx's
  // !isThumbAfter/BeforeCenter both hold) — else the 6dp gap-token seam:
  // the active span's opposite edge sits ON the center axis and the
  // segment beyond it retreats by the token.
  const leadingGap = () => (!centered() || frac0() <= 0.5
    ? gapPx
    : gapToken())
  const trailingGap = () => (!centered() || frac0() >= 0.5
    ? gapPx
    : gapToken())
  const activeLeftGap = () => (isRange() || (centered() && frac0() < 0.5)
    ? gapPx
    : 0)
  const activeRightGap = () => (centered() && frac0() <= 0.5
    ? 0
    : gapPx)
  // The inset icon renders only on standard sliders at sizes with icon
  // rows (m/l/xl; the hub gives xs/s none) — and never on centered
  // sliders (guidelines don't-use).
  const insetIconSpec = () =>
    props.insetIcon !== undefined
    && !isRange()
    && !centered()
    && sizeRow().insetIconSize !== undefined
      ? props.insetIcon
      : undefined
  /**
   * Guidelines §Inset icon: when the active segment cannot hold the icon
   * (a low value), it moves onto the inactive track. Named icons then use
   * on-secondary-container so they stay readable on secondary-container;
   * on the active track they stay on-primary. A caller element keeps its
   * own color.
   */
  const insetOnInactive = () => {
    const w = axisLength()
    const icon = sizeRow().insetIconSize
    const pad = sizeRow().insetIconPadding
    if (w <= 0 || icon === undefined || pad === undefined)
      return false
    return frac0() * w - gapPx < pad + icon
  }
  const renderInsetIcon = (spec: SliderIcon | undefined): JSX.Element | null => {
    if (spec === undefined)
      return null
    const size = sizeRow().insetIconSize ?? 24
    const color = insetOnInactive()
      ? md.sys.color.onSecondaryContainer()
      : md.sys.color.onPrimary()
    return isIconSource(spec)
      ? (
          <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
        )
      : (
          spec
        )
  }
  /** Padding edge for the inset icon: the min end, or the far end when it moved. */
  const insetEdge = () => {
    const pad = sizeRow().insetIconPadding
    const atMin = !insetOnInactive()
    if (vertical()) {
      const atTop = minAtTop()
        ? atMin
        : !atMin
      return atTop
        ? { top: pad }
        : { bottom: pad }
    }
    return atMin
      ? { left: pad }
      : { right: pad }
  }

  /**
   * One thumb-slot anchor: the component keeps the POSITIONING (a 4dp
   * box centered on the handle's fraction; transposed on a vertical
   * track) and the caller's element renders centered on the handle line.
   * The slot is CALLED here — inside the JSX expression — so its state
   * snapshot is rebuilt on every read change (a ternary choice, not an
   * <If> branch, which builds once).
   */
  const renderThumbSlot = (end: End) => {
    const frac = end === 1
      ? frac1()
      : frac0()
    return vertical()
      ? (
          <View
            style={{
              pointerEvents: 'none',
              position: 'absolute',
              top: `${yFracOf(end) * 100}%`,
              marginTop: -restHandleWidth() / 2,
              height: restHandleWidth(),
              left: 0,
              right: 0,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {thumbSlot()?.(slotState(frac))}
          </View>
        )
      : (
          <View
            style={{
              pointerEvents: 'none',
              position: 'absolute',
              left: `${frac * 100}%`,
              marginLeft: -restHandleWidth() / 2,
              width: restHandleWidth(),
              top: 0,
              height: sizeRow().handle,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {thumbSlot()?.(slotState(frac))}
          </View>
        )
  }

  // ── Vertical track geometry (screen fractions measured from the TOP;
  // the direction flip lives in yFracOf, so the markup is
  // direction-agnostic). Active span between its screen edges; inactive
  // segments beyond them carry their outer corners + end stop at their
  // outer end, the thumb gap on the handle side and the 6dp token seam on
  // the center side (androidx drawTrack transposed).
  const vScreen = () => {
    const ys = yFracOf(0)
    if (!centered()) {
      return minAtTop()
        ? { aTop: 0, aBot: ys, ys }
        : { aTop: ys, aBot: 1, ys }
    }
    return {
      aTop: Math.min(ys, 0.5),
      aBot: Math.max(ys, 0.5),
      ys,
    }
  }
  // Edge gaps: standard segments always face the handle; centered, the
  // handle side carries the thumb gap and the opposite side retreats by
  // the token (at exactly 0.5 both carry the thumb gap — androidx's
  // !isThumbBefore/AfterCenter both hold there).
  const vAboveGap = () => (centered() && vScreen().ys > 0.5
    ? gapToken()
    : gapPx)
  const vBelowGap = () => (centered() && vScreen().ys < 0.5
    ? gapToken()
    : gapPx)
  const vActiveTopGap = () =>
    centered()
      ? (vScreen().ys < 0.5
          ? gapPx
          : 0)
      : minAtTop()
        ? 0
        : gapPx
  const vActiveBottomGap = () =>
    centered()
      ? (vScreen().ys > 0.5
          ? gapPx
          : 0)
      : minAtTop()
        ? gapPx
        : 0
  // Outer (rounded) ends: standard only — a centered active span is
  // 2dp inside corners on both edges (androidx isCentered).
  const vTopOuter = () => !centered() && minAtTop()
  const vBottomOuter = () => !centered() && !minAtTop()

  /**
   * One range thumb's accessible name. The pinned source names the thumbs
   * from SliderRangeStart / SliderRangeEnd (Slider.kt:1441-1442); those
   * strings are not vendored, so the endpoint is "start"/"end". The caller
   * label is the visible text; a comma keeps a label that already says
   * "range" from reading "range range start".
   */
  const thumbLabel = (end: End) => {
    const part = end === 0
      ? 'start'
      : 'end'
    return props.accessibilityLabel
      ? `${props.accessibilityLabel}, ${part}`
      : (end === 0
          ? 'Start'
          : 'End')
  }
  /**
   * One range thumb's value: each thumb's range ends at the other thumb
   * (pinned Slider.kt:2891-3030 — start `min..value2`, end
   * `value..max`), and the reported now is coerced into that range as
   * androidx does (`state.startValue.coerceIn(trackRange)`).
   *
   * CROSSED state (start > end, which this family allows while dragging
   * but androidx never reaches): that per-thumb range would name a value the
   * thumb does NOT hold (100..80 would report the start as 80), so — only
   * in that state — the value falls back to the WHOLE track and the REAL
   * now. The pinned per-thumb pair stays whenever it contains the value.
   */
  const thumbValue = (end: End) => {
    const min = props.min ?? 0
    const max = props.max ?? 100
    const [lo, hi] = endBounds(end)
    const now = endValue(end)
    if (now < lo || now > hi)
      return { min, max, now }
    return { min: lo, max: hi, now }
  }

  /**
   * One range thumb's accessible layer: a transparent 44dp box centered on
   * the handle (the visible handle stays 4dp; the box is the a11y frame and
   * the Tab stop — pointer touches stay on the root, whose hitSlop carries
   * the 48dp touch target). `pointerEvents: 'box-none'` keeps every
   * tap-seek/drag on the root. AT's increment/decrement go through the same
   * `stepEnd` as the arrow keys, bounded by the thumb's own range.
   */
  const thumbA11y = (end: End) => (
    <View
      role="adjustable"
      testID={props.testID
        ? `${props.testID}-thumb-${end === 0
          ? 'start'
          : 'end'}`
        : undefined}
      accessibilityLabel={thumbLabel(end)}
      accessibilityValue={thumbValue(end)}
      // The same declaration the single root carries, per thumb: both
      // platforms only dispatch increment/decrement when DECLARED.
      accessibilityActions={[
        { name: 'increment' },
        { name: 'decrement' },
      ]}
      onAccessibilityAction={(e) => {
        if (props.disabled)
          return
        if (e.actionName === 'increment')
          stepEnd(end, 1)
        else if (e.actionName === 'decrement')
          stepEnd(end, -1)
      }}
      disabled={props.disabled}
      focusable
      onFocus={() => {
        focusEnd.set(end)
        activeEnd.set(end)
        focused.set(true)
      }}
      onBlur={() => {
        // Focus moving to the sibling thumb fires this blur too; only clear
        // when THIS thumb still owns the focus.
        if (focusEnd() === end) {
          focusEnd.set(null)
          focused.set(false)
        }
      }}
      style={{
        pointerEvents: 'box-none',
        position: 'absolute',
        top: 0,
        height: '100%',
        width: THUMB_A11Y_TARGET,
        left: `${(end === 0
          ? frac0()
          : frac1()) * 100}%`,
        marginLeft: -THUMB_A11Y_TARGET / 2,
      }}
    />
  )

  return (
    <View
      {...responder.panHandlers}
      ref={node => (track = node)}
      // SINGLE mode: the hub's "It should have the slider role" maps to
      // nsh's `adjustable` (the framework's slider/stepper role; nsh has no
      // `slider` role), named by the adjacent label.
      //
      // RANGE mode: the TWO thumbs are the controls (below, one adjustable
      // each). The root stays a `group` so a pressable view is not exposed
      // as an unnamed button (web gives a press host with no role the
      // button role). `accessible={false}` keeps iOS from merging the
      // subtree into this press host, and `focusable={false}` keeps Tab
      // off the root.
      role={isRange()
        ? 'group'
        : 'adjustable'}
      accessible={isRange()
        ? false
        : undefined}
      focusable={isRange()
        ? false
        : undefined}
      disabled={props.disabled}
      // The single-value channel per platform: iOS reads `now` as a
      // percentage (native_view.rs accessibility_value), Android as a float
      // range (A11y.java setRangeInfo). In range mode each thumb carries
      // its own `accessibilityValue` (below).
      accessibilityValue={isRange()
        ? undefined
        : {
            min: props.min ?? 0,
            max: props.max ?? 100,
            now: props.value,
          }}
      accessibilityLabel={isRange()
        ? undefined
        : (props.accessibilityLabel ?? 'Slider')}
      // AT adjustment. `adjustable` alone only ANNOUNCES the role: both
      // platforms dispatch increment/decrement only when the element
      // DECLARES them (iOS `standard_action` needs `has_action`; Android's
      // scroll actions are listed for the role but `performAccessibilityAction`
      // needs `has("increment")`), so without these the drag would be the
      // only entrance. Range mode declares them per thumb (below).
      accessibilityActions={isRange()
        ? undefined
        : [
            { name: 'increment' },
            { name: 'decrement' },
          ]}
      onAccessibilityAction={isRange()
        ? undefined
        : (e) => {
            if (props.disabled)
              return
            if (e.actionName === 'increment')
              stepEnd(activeEnd(), 1)
            else if (e.actionName === 'decrement')
              stepEnd(activeEnd(), -1)
          }}
      testID={props.testID}
      hitSlop={
        vertical()
          ? hitSlopForTarget(sizeRow().track, sizeRow().handle)
          : hitSlopForTarget(sizeRow().handle, sizeRow().handle)
      }
      class={props.class}
      onLayout={({ bounds: b }) => axisLength.set(vertical()
        ? b.size.height
        : b.size.width)}
      onFocus={() => focused.set(true)}
      onBlur={() => focused.set(false)}
      onMouseEnter={() => {
        if (!props.disabled)
          hovered.set(true)
      }}
      onMouseLeave={() => hovered.set(false)}
      onPressDown={(e) => {
        if (props.disabled)
          return
        // A pointer press (not keyboard Space/Enter, which carry no point).
        if (e?.pagePosition)
          pinPressedEnd({ x: e.pagePosition.x, y: e.pagePosition.y })
        pressed.set(true)
      }}
      onPressUp={() => pressed.set(false)}
      onPress={(e) => {
        // A tap seeks to where it landed. Keyboard Space/Enter are consumed
        // by the keymap and never reach here; a press with no point must
        // not seek (that point is the origin, which writes min).
        if (e?.pagePosition)
          measureAndSeekAt({ x: e.pagePosition.x, y: e.pagePosition.y })
      }}
      style={[
        // Horizontal resize over a horizontal track; vertical over a
        // vertical one (accessibility.md §Cursor).
        {
          cursor: vertical()
            ? 'ns-resize'
            : 'ew-resize',
        },
        // Vertical: a track-thick full-height column (androidx's track
        // Canvas: width TrackHeight, fillMaxHeight) — the CALLER sizes the
        // height through style/class.
        vertical()
          ? { width: sizeRow().track, height: '100%' }
          : { width: '100%', height: sizeRow().handle, justifyContent: 'center' },
        props.style,
      ]}
    >
      {/* ── The caller's track slot (androidx `track`): its element fills
          the root's box in an under-handles layer and owns every pixel —
          the WHOLE default track layer (segments, end stops, the stops
          configuration, the inset icon) is suppressed while it is set.
          The ternary choice re-runs the slot on every read change, so its
          state is live (an <If> branch would build it once). */}
      {trackSlot() !== undefined
        ? (
            <View
              style={{
                pointerEvents: 'none',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
              }}
            >
              {trackSlot()?.(slotState(frac0()))}
            </View>
          )
        : null}

      {/* ── The leading inactive segment (range mode, or a centered slider
          whose value left the track's start): from the track's leading
          edge to the drawn span's start. Outer (leading) corners round;
          the inner edge is the 2dp inside corner and carries the thumb gap when the
          handle abuts it, else the centered seam (6dp). When it exists,
          the LEADING end stop sits at the segment's start, inset by the
          corner (androidx drawTrack). */}
      <If
        when={
          trackSlot() === undefined && !vertical() && (isRange() || centered()) && drawnLo() > 0
        }
      >
        <View
          disabled={props.disabled}
          style={{
            position: 'absolute',
            left: 0,
            right: `${(1 - drawnLo()) * 100}%`,
            top: trackTop(),
            height: sizeRow().inactiveTrack,
          }}
        >
          <View
            style={{
              flex: 1,
              marginRight: leadingGap(),
              backgroundColor: colors().inactiveTrack,
              borderTopLeftRadius: sizeRow().trackCornerLeading,
              borderBottomLeftRadius: sizeRow().trackCornerLeading,
              borderTopRightRadius: innerCorner(),
              borderBottomRightRadius: innerCorner(),
            }}
          >
            <View
              style={{
                pointerEvents: 'none',
                position: 'absolute',
                left: sizeRow().trackCornerLeading - stopSize() / 2,
                top: (sizeRow().inactiveTrack - stopSize()) / 2,
                width: stopSize(),
                height: stopSize(),
                borderRadius: cornerRadiusFrom(md, stopShape(), stopSize()),
                backgroundColor: colors().endStop,
              }}
            />
          </View>
        </View>
      </If>

      {/* ── The horizontal active span: leading-anchored (0..value single
          mode, or between the sorted range slots), or — centered —
          between the center axis and the value. Leading corners round in
          standard single mode; range and centered edges face handles (or
          the center seam) and use the 2dp inside corner. At the spans' minimum widths
          the inner views clamp to 0 and draw nothing. */}
      <If when={trackSlot() === undefined && !vertical()}>
        <View
          disabled={props.disabled}
          style={{
            position: 'absolute',
            left: `${drawnLo() * 100}%`,
            right: `${(1 - drawnHi()) * 100}%`,
            top: trackTop(),
            height: sizeRow().track,
          }}
        >
          <View
            style={{
              flex: 1,
              marginLeft: activeLeftGap(),
              marginRight: activeRightGap(),
              backgroundColor: colors().activeTrack,
              borderTopLeftRadius:
                isRange() || centered()
                  ? innerCorner()
                  : sizeRow().trackCornerLeading,
              borderBottomLeftRadius:
                isRange() || centered()
                  ? innerCorner()
                  : sizeRow().trackCornerLeading,
              borderTopRightRadius: innerCorner(),
              borderBottomRightRadius: innerCorner(),
            }}
          />
        </View>
      </If>

      {/* ── The trailing inactive segment (horizontal): from the drawn
          span's end to the track end. Outer (trailing) corners round; the
          TRAILING end stop sits at the segment's end, inset by the corner
          — the guidelines' contrast anchor. Exists only below the max
          (the segment — and the stop with it — disappears at the end). */}
      <If when={trackSlot() === undefined && !vertical() && drawnHi() < 1}>
        <View
          disabled={props.disabled}
          style={{
            position: 'absolute',
            left: `${drawnHi() * 100}%`,
            right: 0,
            top: trackTop(),
            height: sizeRow().inactiveTrack,
          }}
        >
          <View
            style={{
              flex: 1,
              marginLeft: trailingGap(),
              backgroundColor: colors().inactiveTrack,
              borderTopLeftRadius: innerCorner(),
              borderBottomLeftRadius: innerCorner(),
              borderTopRightRadius: sizeRow().trackCornerTrailing,
              borderBottomRightRadius: sizeRow().trackCornerTrailing,
            }}
          >
            <View
              style={{
                pointerEvents: 'none',
                position: 'absolute',
                right: sizeRow().trackCornerTrailing - stopSize() / 2,
                top: (sizeRow().inactiveTrack - stopSize()) / 2,
                width: stopSize(),
                height: stopSize(),
                borderRadius: cornerRadiusFrom(md, stopShape(), stopSize()),
                backgroundColor: colors().endStop,
              }}
            />
          </View>
        </View>
      </If>

      {/* ── The vertical track (standard sliders, transposed): the
          above/below inactive segments around the active span, each with
          its outer corners + end stop at its outer end; the active span's
          outer end rounds in standard orientation, both edges use the 2dp inside corner
          when centered. */}
      <If when={trackSlot() === undefined && vertical() && vScreen().aTop > 0}>
        <View
          disabled={props.disabled}
          style={{
            position: 'absolute',
            top: 0,
            bottom: `${(1 - vScreen().aTop) * 100}%`,
            left: 0,
            right: 0,
            alignItems: 'center',
          }}
        >
          <View
            style={{
              width: sizeRow().inactiveTrack,
              flex: 1,
              marginBottom: vAboveGap(),
              backgroundColor: colors().inactiveTrack,
              borderTopLeftRadius: sizeRow().trackCornerLeading,
              borderTopRightRadius: sizeRow().trackCornerLeading,
              borderBottomLeftRadius: innerCorner(),
              borderBottomRightRadius: innerCorner(),
            }}
          >
            <View
              style={{
                pointerEvents: 'none',
                position: 'absolute',
                top: sizeRow().trackCornerLeading - stopSize() / 2,
                left: (sizeRow().inactiveTrack - stopSize()) / 2,
                width: stopSize(),
                height: stopSize(),
                borderRadius: cornerRadiusFrom(md, stopShape(), stopSize()),
                backgroundColor: colors().endStop,
              }}
            />
          </View>
        </View>
      </If>
      <If when={trackSlot() === undefined && vertical()}>
        <View
          disabled={props.disabled}
          style={{
            position: 'absolute',
            top: `${vScreen().aTop * 100}%`,
            bottom: `${(1 - vScreen().aBot) * 100}%`,
            left: 0,
            right: 0,
            alignItems: 'center',
          }}
        >
          <View
            style={{
              width: sizeRow().track,
              flex: 1,
              marginTop: vActiveTopGap(),
              marginBottom: vActiveBottomGap(),
              backgroundColor: colors().activeTrack,
              borderTopLeftRadius: vTopOuter()
                ? sizeRow().trackCornerLeading
                : innerCorner(),
              borderTopRightRadius: vTopOuter()
                ? sizeRow().trackCornerLeading
                : innerCorner(),
              borderBottomLeftRadius: vBottomOuter()
                ? sizeRow().trackCornerTrailing
                : innerCorner(),
              borderBottomRightRadius: vBottomOuter()
                ? sizeRow().trackCornerTrailing
                : innerCorner(),
            }}
          />
        </View>
      </If>
      <If when={trackSlot() === undefined && vertical() && vScreen().aBot < 1}>
        <View
          disabled={props.disabled}
          style={{
            position: 'absolute',
            top: `${vScreen().aBot * 100}%`,
            bottom: 0,
            left: 0,
            right: 0,
            alignItems: 'center',
          }}
        >
          <View
            style={{
              width: sizeRow().inactiveTrack,
              flex: 1,
              marginTop: vBelowGap(),
              backgroundColor: colors().inactiveTrack,
              borderTopLeftRadius: innerCorner(),
              borderTopRightRadius: innerCorner(),
              borderBottomLeftRadius: sizeRow().trackCornerTrailing,
              borderBottomRightRadius: sizeRow().trackCornerTrailing,
            }}
          >
            <View
              style={{
                pointerEvents: 'none',
                position: 'absolute',
                bottom: sizeRow().trackCornerTrailing - stopSize() / 2,
                left: (sizeRow().inactiveTrack - stopSize()) / 2,
                width: stopSize(),
                height: stopSize(),
                borderRadius: cornerRadiusFrom(md, stopShape(), stopSize()),
                backgroundColor: colors().endStop,
              }}
            />
          </View>
        </View>
      </If>

      {/* ── The stops configuration: one 4dp dot per step-grid value,
          active side inside the drawn span, skipping the dots that fall
          in a handle's gap or (centered) the center seam (androidx
          tick-gap rules) — the handles draw over the layer regardless.
          Vertical dots transpose onto the axis (screen fraction flipped
          with the direction). */}
      <If when={trackSlot() === undefined && props.stops === true}>
        <View
          style={{
            pointerEvents: 'none',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
          }}
        >
          {stopFractions().map(g =>
            inHandleGap(g) || inCenterSeam(g)
              ? null
              : (
                  <View
                    style={{
                      position: 'absolute',
                      left: vertical()
                        ? '50%'
                        : `${g * 100}%`,
                      top: vertical()
                        ? `${(minAtTop()
                          ? g
                          : 1 - g) * 100}%`
                        : (sizeRow().handle - stopSize()) / 2,
                      marginLeft: vertical()
                        ? -stopSize() / 2
                        : stopScreenShift(g) - stopSize() / 2,
                      marginTop: vertical()
                        ? stopScreenShift(g) - stopSize() / 2
                        : 0,
                      width: stopSize(),
                      height: stopSize(),
                      borderRadius: cornerRadiusFrom(md, stopShape(), stopSize()),
                      backgroundColor:
                    g >= drawnLo() && g <= drawnHi()
                      ? colors().stopActive
                      : colors().stopInactive,
                    }}
                  />
                ),
          )}
        </View>
      </If>

      {/* ── The inset icon (sizes m/l/xl, standard sliders only): on the
          active track's min end, or on the inactive end when the active
          segment is shorter than the icon (guidelines §Inset icon). */}
      <If when={trackSlot() === undefined && insetIconSpec() !== undefined}>
        <View
          style={{
            pointerEvents: 'none',
            position: 'absolute',
            ...(vertical()
              ? {
                  left: 0,
                  right: 0,
                  alignItems: 'center',
                  ...insetEdge(),
                }
              : {
                  top: trackTop(),
                  height: sizeRow().track,
                  justifyContent: 'center',
                  ...insetEdge(),
                }),
          }}
        >
          {renderInsetIcon(insetIconSpec())}
        </View>
      </If>

      {/* ── The handles: 4dp-wide anchors centered on their values (the
          anchor keeps the gap geometry stable while the inner bar NARROWS
          4→2 — pressed/dragged/focused, snapping per androidx
          ThumbContent; disabled rests at the full width). Vertical
          transposes the anchor and the bar (VerticalThumbSize 44×4; the
          bar's HEIGHT narrows). While a `thumb` slot is set the default
          bars are suppressed but the anchors stay ours (the ternary
          re-runs the slot per read change). */}
      <If when={thumbSlot() === undefined}>
        <Handle
          disabled={props.disabled}
          // Per-end narrowing: the pressed or dragged end, or the focused
          // range thumb; in single mode the root's focus narrows the one
          // handle. Pressed is the pointer-down state, before a drag claims.
          interacted={endEngaged(0)}
          color={colors().handle}
          frac={frac0()}
          yFrac={yFracOf(0)}
          vertical={vertical()}
          height={sizeRow().handle}
          width={
            props.disabled
              ? tokens.disabled.handle.width()
              : interaction() === 'hover'
                ? tokens.hover.handle.width()
                : tokens.handle.width()
          }
          interactedWidth={
            interaction() === 'focus'
              ? tokens.focus.handle.width()
              : tokens.pressed.handle.width()
          }
          shape={tokens.active.handle.shape()}
        />
        <If when={isRange()}>
          <Handle
            disabled={props.disabled}
            interacted={endEngaged(1)}
            color={colors().handle}
            frac={frac1()}
            height={sizeRow().handle}
            width={
              props.disabled
                ? tokens.disabled.handle.width()
                : interaction() === 'hover'
                  ? tokens.hover.handle.width()
                  : tokens.handle.width()
            }
            interactedWidth={
              interaction() === 'focus'
                ? tokens.focus.handle.width()
                : tokens.pressed.handle.width()
            }
            shape={tokens.active.handle.shape()}
          />
        </If>
      </If>
      {thumbSlot() !== undefined
        ? (
            <>
              {renderThumbSlot(0)}
              {isRange()
                ? renderThumbSlot(1)
                : null}
            </>
          )
        : null}

      {/* ── Range accessibility: one element per thumb (see thumbA11y),
          over the track and under the value indicator. */}
      <If when={isRange()}>
        {thumbA11y(0)}
        {thumbA11y(1)}
      </If>

      <If when={labelMounted() && !vertical()}>
        <ValueIndicator
          shown={dragging() || pressed()}
          onExited={() => labelMounted.set(false)}
          pct={(activeEnd() === 1
            ? frac1()
            : frac0()) * 100}
          text={String(activeEnd() === 1
            ? props.value2 ?? props.value
            : props.value)}
          testID={props.testID
            ? `${props.testID}-value-indicator`
            : undefined}
        />
      </If>
    </View>
  )
}

/**
 * One handle: a 4dp anchor centered on its fraction (marginLeft −half
 * keeps the position fixed while the inner bar snaps 4↔2 — horizontal the
 * bar's WIDTH, vertical the bar's HEIGHT, per ThumbContent's isVertical
 * `thumbSize.copy(height = height / 2)`). Vertical transposes the whole
 * box to androidx VerticalThumbSize = DpSize(ThumbHeight, ThumbWidth)
 * (44×4): a full-width anchor at `yFrac` from the top holding a
 * handle-length bar. ONE tree — the orientation lives inside the style
 * expressions (a body-level branch would freeze a mounted handle on its
 * mount-time axis; components run once, styles re-evaluate).
 */
function Handle(props: {
  disabled?: boolean
  interacted: boolean
  color: AnimatedColor
  frac: number
  /** Vertical: the fraction measured from the TOP of the track. */
  yFrac?: number
  vertical?: boolean
  height: number
  /** The resting bar/anchor width (`handle.width`). */
  width: number
  /** The narrowed width while interacted (`focus`/`pressed.handle.width`). */
  interactedWidth: number
  /** `active.handle.shape` (`corner.full`). */
  shape: CornerToken | 'full'
}) {
  const md = useMaterialTheme()
  const barWidth = () =>
    props.disabled === true
      ? props.width
      : props.interacted ? props.interactedWidth : props.width
  return (
    <View
      disabled={props.disabled}
      style={{
        pointerEvents: 'none',
        ...(props.vertical === true
          ? {
              position: 'absolute',
              top: `${(props.yFrac ?? 0) * 100}%`,
              marginTop: -props.width / 2,
              height: props.width,
              left: 0,
              right: 0,
              alignItems: 'center',
              justifyContent: 'center',
            }
          : {
              position: 'absolute',
              top: 0,
              height: props.height,
              width: props.width,
              marginLeft: -props.width / 2,
              left: `${props.frac * 100}%`,
              alignItems: 'center',
            }),
      }}
    >
      <View
        style={
          props.vertical === true
            ? {
                width: props.height,
                height: barWidth(),
                borderRadius: cornerRadiusFrom(md, props.shape, props.width),
                backgroundColor: props.color,
              }
            : {
                width: barWidth(),
                height: '100%',
                borderRadius: cornerRadiusFrom(md, props.shape, props.width),
                backgroundColor: props.color,
              }
        }
      />
    </View>
  )
}

/**
 * The DEFAULT thumb bar (androidx SliderDefaults.Thumb): the 4dp handle
 * bar that NARROWS to 2dp while pressed/dragged/focused (snap — no
 * transition; disabled rests at the full width, disabled.handle.width).
 * Exported so a custom `thumb` slot can compose the default bar with
 * caller art (androidx's own samples compose SliderDefaults.Thumb inside
 * custom thumb slots — the track-icon-at-thumb example). Horizontal bars
 * fill the component's handle-height anchor (height 100%, width 4→2);
 * vertical bars transpose (androidx VerticalThumbSize: width 44, height
 * 4→2 — ThumbContent halves the HEIGHT when isVertical). Reads its handle
 * color reactively — call it from JSX/slots, not bodies.
 */
export function SliderThumb(props: {
  state: SliderState
  size?: SliderSize
  /**
   * Standard container observation, forwarded to the bar (native-components
   * `onLayout` rule) — headless tests pin the bar's real laid-out frame.
   */
  onLayout?: (e: { bounds: Bounds }) => void
}) {
  const md = useMaterialTheme()
  const tokens = useCompTokens<SliderTokenContract>('slider', SLIDER_TOKENS)
  const row = () => sliderSize(props.size ?? 'xs', tokens)
  const interaction = (): SliderInteraction | undefined =>
    props.state.dragged
      ? 'pressed'
      : props.state.focused ? 'focus' : undefined
  const colors = () =>
    sliderColors({
      disabled: props.state.disabled === true,
      interaction: interaction(),
    }, tokens)
  const restWidth = () =>
    props.state.disabled === true
      ? tokens.disabled.handle.width()
      : tokens.handle.width()
  const narrow = () => {
    if (props.state.disabled === true)
      return restWidth()
    return sliderHandleWidth(props.state.dragged || props.state.focused, tokens, interaction())
  }
  // ONE tree — the orientation lives inside the style expression (a
  // body-level branch would freeze a mounted thumb on its mount-time
  // axis; components run once, styles re-evaluate).
  return (
    <View
      onLayout={props.onLayout}
      style={{
        pointerEvents: 'none',
        ...(props.state.orientation === 'vertical'
          ? {
              width: row().handle,
              height: narrow(),
              borderRadius: cornerRadiusFrom(md, tokens.handle.shape(), restWidth()),
              backgroundColor: colors().handle,
            }
          : {
              width: narrow(),
              height: '100%',
              borderRadius: cornerRadiusFrom(md, tokens.handle.shape(), restWidth()),
              backgroundColor: colors().handle,
            }),
      }}
    />
  )
}

/**
 * Props of the mounted value indicator: `shown` (a getter-backed boolean —
 * `shown={dragging()}` stays reactive), the unmount report, and where/what
 * to draw.
 */
interface ValueIndicatorProps {
  shown: boolean
  onExited: () => void
  /** The active handle's position, in % of the track width. */
  pct: number
  text: string
  testID?: string
}

/**
 * The slider's value indicator (catalog value-indicator rows; hub
 * accessibility: "the value appears to provide a visual cue that the
 * handle is being pressed"). Mounted fresh per drag (Slider's `<If>`
 * re-creates it), so the `enter` motion — which plays when
 * `createMotion` runs, i.e. when this body runs — animates every
 * appearance. Enter: fade + small rise at `enterTransientFrom` (emphasized
 * decelerate, 150 ms, ./motion); exit: fade at `exitOverlayFrom` (emphasized
 * accelerate, 200 ms) with the unmount waiting for it — the tooltip's
 * exit bookkeeping.
 *
 * Positioning: the pill shrink-wraps its nowrap label and sits with its
 * bottom edge `bottomSpace` (12dp) above the handle top
 * (`value-indicator.active.bottom-space`). A zero-size anchor wrapped each
 * digit onto its own line and painted the pill down over the handle. The
 * `-translate-x-1/2` wrapper centers the pill on the handle (the pill
 * itself cannot carry a class translate — the motion's `style` owns the
 * transform while it plays). Paddings and the extra-small corner are the
 * pre-rebuild values (no active token row sizes the container).
 */
/**
 * The pill's enter motion (the createMotion `enter` and a re-grab's replay
 * share it): opacity 0→1 with a 4pt rise. A re-grab during the fade
 * reverses from the held progress (specFromCurrent).
 */
function pillEnter(): import('nsh').MotionSpec {
  return {
    keyframes: {
      opacity: [0, 1],
      translateY: [4, 0],
    },
  }
}

function ValueIndicator(props: ValueIndicatorProps) {
  const tokens = useCompTokens<SliderTokenContract>('slider', SLIDER_TOKENS)
  // The reading scope: the enter/exit pairings are read at each animation
  // setup below, so a motion override reaches the real transitions.
  const md = useMaterialTheme()
  const colors = () => sliderColors({}, tokens)
  const pill = createMotion({
    // A motion of our own (pillEnter below): opacity 0→1 with a 4pt rise —
    // no new timing values; the transient enter pairing supplies both.
    enter: pillEnter(),
    ...enterTransientFrom(md),
  })

  // Exit bookkeeping (tooltip.tsx's): `exiting` marks a fade-out in flight
  // (a re-open then reverses from the held progress); `seq` invalidates stale fades —
  // only the LATEST may report the unmount.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (props.shown) {
      seq.n++
      if (exiting) {
        exiting = false
        void (async () => {
          pill.play(
            await specFromCurrent(pill, pillEnter()),
            enterTransientFrom(md),
          )
        })()
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      // The fadeOut preset spelled out (opacity 1→0), so the exit starts
      // where the channels really are: a release during the enter reverses
      // the held progress instead of jumping to rest.
      await pill.play(await specFromCurrent(pill, {
        ...exitOverlayFrom(md),
        keyframes: {
          opacity: [1, 0],
        },
      }))
      // Only the latest fade unmounts, and only while still hidden.
      if (s === seq.n && !props.shown)
        props.onExited()
    })()
  })

  return (
    // The pill's bottom edge is 12dp above the handle top
    // (value-indicator.active.bottom-space). `pointerEvents="none"` so the
    // bubble never intercepts the drag. The label stays one line: a
    // zero-width anchor was wrapping each digit.
    <View
      testID={props.testID}
      // Decorative text: the slider's own `accessibilityValue` already speaks
      // the number, so the bubble must not become a second text stop (iOS
      // hides a pressable ancestor's children anyway; Android would expose
      // the Text on its own).
      accessibilityElementsHidden
      class="-translate-x-1/2"
      style={{
        pointerEvents: 'none',
        position: 'absolute',
        bottom: '100%',
        left: `${props.pct}%`,
        marginBottom: tokens.valueIndicator.active.bottomSpace(),
        flexDirection: 'row',
        alignSelf: 'flex-start',
      }}
    >
      {/* `-translate-x-1/2` is on the wrapper: nsh's TransformStep takes
          numeric translates only, and the motion owns the pill's transform
          while it plays. */}
      <View
        style={{
          borderRadius: cornerRadiusFrom(md, 'extraSmall', 20),
          backgroundColor: colors().valueIndicatorContainer,
          paddingHorizontal: 8,
          paddingVertical: 2,
          flexShrink: 0,
          flexDirection: 'row',
          ...pill.style,
        }}
      >
        <Text
          class="whitespace-nowrap"
          style={[
            sliderValueTextStyle(tokens),
            { color: colors().valueIndicatorText },
          ]}
        >
          {props.text}
        </Text>
      </View>
    </View>
  )
}
