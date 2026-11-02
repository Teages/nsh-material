/**
 * MD3 Expressive slider for nsh, rebuilt on the token-data architecture
 * (L1 ./tokens.ts for EVERY md.comp.slider row — the common set plus the
 * five size sets → L2 ../../foundation/theme.ts → this renderer;
 * ../button/index.tsx is the reference implementation this follows).
 * ./token-data.ts keeps only provenance, the transcribed deprecated rows,
 * the notExposed/unconsumed notes and the interaction/motion records.
 *
 * ── Where every value comes from (tokens.ts cites the hub rows) ──────
 * - Five Expressive size sets (md.comp.slider.{xsmall..xlarge}.*): the
 *   default `xs` is the pre-rebuild look (16dp track, 44dp handle,
 *   8dp corners — the hub's "XS (existing default)"); S 24/8, M 40/12,
 *   L 56/16, XL 96/28 with handle heights 44/44/44/68/108 (the M token
 *   set's 44 wins over the Measurements table's 52 — hubInternalDelta
 *   recorded in ./token-data.ts provenance). Handle width is 4dp at every size.
 * - The track is SEGMENTED per androidx drawTrack + the hub gap token:
 *   the active track ends (and the inactive track resumes) half a
 *   handle + 6dp away from the handle center (active.handle.*-space 6dp;
 *   androidx ThumbTrackGapSize = ActiveHandleLeadingSpace). Outer
 *   corners carry the size's track corner; the edges FACING the handle
 *   are square (md.comp.slider.active.track.inner-corner.corner-size 0;
 *   androidx's 2dp TrackInsideCornerSize loses — delta recorded).
 * - The trailing END stop indicator (4dp, on-secondary-container on its
 *   inactive segment, inset by the track corner — androidx draws it at
 *   end − cornerSize) renders whenever that segment exists: guidelines
 *   "All sliders have stops at the end of the inactive track" (3:1
 *   contrast rule). `stops` adds one 4dp dot per step-grid value
 *   (active on-primary / inactive on-secondary-container) — the hub's
 *   stops configuration.
 * - The handle NARROWS 4→2dp while pressed, dragged or focused
 *   (md.comp.slider.pressed/focus.handle.width 2dp; androidx
 *   ThumbContent halves the thumb width under ANY interaction and it
 *   SNAPS — no animation, so none is invented). Colors do NOT change
 *   across hover/focus/pressed in the current generation — the hub's
 *   per-state track/stop rows equal the rest rows.
 * - NO ripple and NO state layer: the hub's state-layer rows are all
 *   [Deprecated per b/323475024] and accessibility.md pins the pressed
 *   cue — "The slider handle shrinks in width and the value appears".
 *   The library's single-ripple strategy governs press-host controls;
 *   this drag control uses its spec's own feedback.
 * - Value indicator (labeled): inverse-surface pill with inverse-on-
 *   surface text (md.comp.slider.valueIndicator.* in ./tokens.ts)
 *   at the hub's mixed type row — size/line-height from
 *   label-large (14/20), weight/tracking from body-large (400/0.5),
 *   verbatim token rows — 12dp above the handle top
 *   (value-indicator.active.bottom-space). This VERIFIES what the
 *   pre-rebuild header had to mark UNVERIFIED: the snapshot now carries
 *   the value-indicator rows.
 * - Disabled: active track + handle on-surface @0.38, inactive track
 *   on-surface @0.12, stops on-surface / inverse-on-surface @0.38, and
 *   the handle rests at its FULL 4dp width (disabled.handle.width — the
 *   narrowing is an interaction cue a disabled slider never shows).
 *
 * ── Centered, vertical and the render slots (the 2026-10-30 gap wave) ─
 * - CENTERED (`centered`): the hub's third variant ("Centered sliders
 *   select a value from a positive and negative value range") drawn per
 *   androidx CenteredTrack / drawTrack(isCentered): the active span runs
 *   between the track's center axis (fraction 0.5) and the value with
 *   square (inner-corner) edges on BOTH ends, the thumb gap on the side
 *   the handle is on and the 6dp gap-token seam where the fill meets the
 *   OPPOSITE inactive segment (androidx puts the active edge ON the
 *   center axis and retreats the opposite segment by the gap token); the
 *   inactive segments keep their outer corners and each carries its end
 *   stop, so a centered slider shows a stop at BOTH ends (the guidelines
 *   imagery). Single mode only — the hub/androidx have no centered range
 *   — and `insetIcon` is ignored on it (guidelines: "Don't use an inset
 *   icon on a centered slider").
 * - VERTICAL (`orientation="vertical"`, `topToBottom`): the root
 *   transposes into a track-thick, full-height column (androidx's track
 *   Canvas: width TrackHeight, fillMaxHeight); the thumb transposes to
 *   androidx VerticalThumbSize = DpSize(ThumbHeight, ThumbWidth) (44×4)
 *   and its NARROWING halves the HEIGHT (ThumbContent:
 *   thumbSize.copy(height = height / 2) when isVertical). Direction: the
 *   default reads the hub's vertical slider — "Zero is at the bottom"
 *   (bottom = min) — while androidx's VerticalSlider defaults
 *   topToBottom = TRUE (top = min); the delta is recorded in
 *   slider.json apiMapping.topToBottom and the prop exposes the flip.
 *   The drag machinery transposes symmetrically: the claim requires
 *   VERTICAL intent (|dy| >= 6 && |dy| > |dx| — a vertical slider must
 *   claim what a horizontal one must not, so a surrounding vertical
 *   Scroll competes for the touch; embedding one in a vertical scroll is
 *   caller error, the mirror of the horizontal note), the grant measures
 *   the axis once and every move converts y0+dy through the same
 *   clamp/step path. Vertical applies to STANDARD sliders only
 *   (guidelines: "Avoid using range sliders vertically"; androidx ships
 *   no vertical range) — a range slider renders horizontal even when
 *   orientation is vertical. The value indicator is horizontal-only (no
 *   hub row places a vertical bubble — recorded, not improvised).
 * - RENDER SLOTS (`thumb`, `track`): androidx's slot API verbatim — "the
 *   thumb to be displayed on the slider, it is placed on top of the
 *   track" / "the track … underneath the thumb", each a function of the
 *   slider state (androidx SliderState's public surface mapped to data:
 *   value, value2, fraction = coercedValueAsFraction, dragged =
 *   isDragging, focused, disabled, orientation). While `track` is set the
 *   WHOLE default track layer is suppressed (segments, end stops, the
 *   stops configuration, the inset icon — androidx's track slot owns all
 *   of that inside SliderDefaults.Track); the slot's element fills the
 *   root's box in an absolute under-handles layer and the caller owns
 *   every pixel (and may render text — the headless tests read it).
 *   While `thumb` is set the default BAR is suppressed but the ANCHOR
 *   stays ours: each handle still positions a 4dp box on its fraction,
 *   the caller's element renders centered on the handle line, and the
 *   value indicator keeps riding the active handle. Delta: androidx
 *   MEASURES the custom thumb and feeds thumbWidth into the track gap;
 *   ours keeps the standard 4dp-bar gap geometry under a custom thumb
 *   (recorded UNMEASURED in slider.json apiMapping.thumb). The default
 *   bar is exported as `SliderThumb` (androidx SliderDefaults.Thumb) so
 *   a slot can compose it with caller art — an icon riding at the thumb.
 *
 * ── Drag semantics (the pre-rebuild machinery, kept) ──────────────────
 * Direction-locked: the slider does not claim the touch on start — it
 * claims on move, once horizontal intent dominates
 * (`|dx| >= 6 && |dx| > |dy|`), and PanResponder then holds the claim
 * until release, so a captured drag follows the finger even when it
 * later wanders vertically. On grant (the first claim) it measures the
 * track once (`pagePosition` + `bounds`), then converts each move's
 * centroid (`x0 + dx`) into a value, clamped to `min..max` and snapped
 * onto the step grid. A tap seeks to where it landed (`onPress`, the
 * same measured path). The trade: a mostly-vertical drag starting on
 * the slider never seeks — the surrounding vertical Scroll scrolls the
 * page instead, as it should.
 *
 * Range mode (value2 present): two handles, the active track drawn
 * between the SORTED values (slots may cross while dragging —
 * "whichever end you grab is the end you drag", held for the whole
 * gesture and remembered in the `activeEnd` signal, which the keyboard
 * also drives). Range reports through `onChangeRange([value, value2])`
 * in slot order; single mode keeps plain `onChange`. Both end stops and
 * the segment gaps apply per end. Single-mode geometry, callbacks and
 * keyboard behavior are identical to the pre-range component when
 * `value2` is absent. Grab TIMING: a move can be dispatched between the
 * grant and the measure resolution (headless engine pointer.rs), so the
 * grab is decided SYNCHRONOUSLY at grant from the last-measured
 * geometry, and the async measure only refreshes geometry once a grab
 * was made (see measureAndSeekAt) — never a mid-gesture re-pick.
 * (androidx diverges: its thumbs are captured at pointer-down, re-decided
 * by drag direction only when stacked, clamped against each other so
 * they never cross, and reported sorted — slider.json
 * apiMapping.rangeAndroidxDelta.)
 *
 * Accessibility + keyboard: the adjustable role + `accessibilityValue`
 * carry min/max/now (accessibility.md: the slider role, focus lands on
 * the handle via the framework's Tab cycling — the root takes presses).
 * While focused — and never when disabled — `keymap` bindings step:
 * left/right ∓/± one `step` (repeat: true, so a held arrow walks),
 * home/end jump to min/max, all through the step-grid clamp; they act
 * on the ACTIVE end (slot 0 in single mode). The inset icon, when
 * rendered (standard mode, sizes m+), is decorative to the a11y tree.
 *
 * Reactivity: nsh re-evaluates JSX expressions, not component bodies —
 * every props/signal/md.sys.color read below lives in an accessor called from
 * JSX (the pre-rebuild build computed its track fractions as body-level
 * consts, which froze at mount; accessors fix that class of staleness).
 */

import type { Bounds, JSX, YNode } from 'nsh'
import type { AnimatedColor } from '../../foundation/component-tokens'
import type { IconName } from '../../foundation/icon'

import type { CornerToken } from '../../foundation/theme'
import type { SliderInteraction, SliderSize } from './data'
import type { SliderTokenContract } from './tokens'
import { cleanup, createMotion, effect, keymap, PanResponder, signal, Text, View } from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { Icon } from '../../foundation/icon'
import { useMaterialTheme } from '../../foundation/material-theme'
import { ENTER_TRANSIENT, EXIT_OVERLAY } from '../../foundation/motion'

import { cornerRadius, hitSlopForTarget } from '../../foundation/theme'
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
export type SliderIcon = IconName | JSX.Element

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
   * min) loses, delta recorded in slider.json apiMapping.topToBottom.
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
  // track, so the color section's on-primary role is applied — the recorded
  // interpretation (./token-data.ts notExposed.insetIconColor). Reading sys
  // directly keeps the invented row out of the token namespace.
  const md = useMaterialTheme()
  let track: YNode | undefined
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
  // handle, then HELD for the whole gesture); the keyboard's active end is
  // the `activeEnd` signal (the last end a gesture or key drove).
  let dragEnd: End = 0
  const activeEnd = signal<End>(0)
  // The active axis length in points (root onLayout — width horizontally,
  // height vertically): the per-step stops' px tests read it.
  const axisLength = signal(0)

  // Whether the slider root holds the keyboard focus (drives the arrow
  // bindings below AND the handle narrowing — focus.handle.width 2dp).
  const focused = signal(false)
  // Pointer hover (the hover color row group; the handle width stays 4dp).
  const hovered = signal(false)
  // Whether a granted drag is in flight (drives the narrowing + label).
  const dragging = signal(false)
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
      : dragging()
        ? 'pressed'
        : focused()
          ? 'focus'
          : hovered()
            ? 'hover'
            : undefined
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
  // androidx's VerticalSlider default (top = min; delta recorded in
  // slider.json apiMapping.topToBottom).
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
   * MD3 semantics (pre-rebuild decision, documented in slider.json
   * apiMapping.step): the value is always a multiple of `step` measured
   * from `min` — the step grid, which is also the stops grid — and always
   * inside `[min, max]`. A non-divisible range therefore never reports
   * its `max`, and rounding cannot overshoot into an out-of-range step.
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
   * A grid stop hides inside a handle's gap (androidx skips ticks within
   * endGap = half handle + 6dp of a thumb center); px test, so it needs
   * the measured width (0 pre-layout → nothing skipped, harmless).
   */
  const inHandleGap = (g: number) => {
    const w = axisLength()
    if (w <= 0)
      return false
    const gap = activeHandleWidth() / 2 + gapToken()
    const px = g * w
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
    dragEnd = isRange()
      ? nearestEnd(posInView)
      : 0
    // Only signal on a real end change: in single mode this is always 0,
    // so seeks never re-render through `activeEnd` (the value change does
    // that anyway).
    if (activeEnd() !== dragEnd)
      activeEnd.set(dragEnd)
    applyEnd(dragEnd, next)
  }

  /** Applies `next` to the end the current gesture grabbed. */
  const moveGrabbedEnd = (posInView: number) => {
    if (props.disabled || axisLen() <= 0)
      return
    applyEnd(dragEnd, clampStep(valueAt(posInView)))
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

  // Arrow-key stepping while the slider has keyboard focus — never while
  // disabled. Bindings are app-global, so they exist only while focused
  // (effect + cleanup). Handlers read `props` at call time, so the effect
  // never rebinds on mere value changes; reading `props.disabled` here
  // means flipping it mid-focus re-runs this effect and unbinds. Every
  // binding drives the ACTIVE end (slot 0 in single mode — the pre-range
  // behavior, unchanged; in range mode the last-dragged end).
  effect(() => {
    if (!focused() || props.disabled)
      return
    const stepBy = (delta: number) => {
      const step = props.step && props.step > 0
        ? props.step
        : 1
      const base = activeEnd() === 1
        ? props.value2 ?? props.value
        : props.value
      applyEnd(activeEnd(), clampStep(base + delta * step))
    }
    // `repeat: true` on the whole group: it is what lets a HELD arrow walk
    // (per `KeyBindingOptions`, off means fire once until release); home/end
    // are idempotent, so repeating them is harmless.
    const unbind = keymap.bind(
      {
        left: () => stepBy(-1),
        right: () => stepBy(1),
        home: () => applyEnd(activeEnd(), clampStep(props.min ?? 0)),
        end: () => applyEnd(activeEnd(), clampStep(props.max ?? 100)),
      },
      { repeat: true },
    )
    cleanup(unbind)
  })

  // Value-indicator mount/unmount (tooltip.tsx's pattern): drag start
  // mounts the indicator (its `enter` motion plays at creation); only the
  // indicator's own finished fade-out unmounts it. Horizontal-only — no
  // hub row places a vertical bubble (recorded, not improvised).
  effect(() => {
    if (props.labeled && dragging() && !vertical())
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
  const renderInsetIcon = (spec: SliderIcon | undefined): JSX.Element | null => {
    if (spec === undefined)
      return null
    const size = sizeRow().insetIconSize ?? 24
    return typeof spec === 'string'
      ? (
    // No hub row colors the inset icon; it sits on the active track, so
    // the hub color section's on-primary role is applied (the recorded
    // interpretation — ./token-data.ts notExposed.insetIconColor).
          <Icon name={spec as IconName} size={size} color={md.sys.color.onPrimary()} />
        )
      : (
          spec
        )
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
            pointerEvents="none"
            style={{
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
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: `${frac * 100}%`,
              marginLeft: -restHandleWidth() / 2,
              width: restHandleWidth(),
              top: 0,
              height: sizeRow().handle,
              alignItems: 'center',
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
  // square on both edges (androidx isCentered: inside corners).
  const vTopOuter = () => !centered() && minAtTop()
  const vBottomOuter = () => !centered() && !minAtTop()

  return (
    <View
      {...responder.panHandlers}
      ref={node => (track = node)}
      role="adjustable"
      disabled={props.disabled}
      accessibilityValue={{ min: props.min ?? 0, max: props.max ?? 100, now: props.value }}
      accessibilityLabel={props.accessibilityLabel ?? 'Slider'}
      testID={props.testID}
      hitSlop={
        vertical()
          ? hitSlopForTarget(sizeRow().track, sizeRow().handle)
          : hitSlopForTarget(sizeRow().handle, sizeRow().handle)
      }
      class={props.class}
      onLayout={(b: Bounds) => axisLength.set(vertical()
        ? b.size.height
        : b.size.width)}
      onFocus={() => focused.set(true)}
      onBlur={() => focused.set(false)}
      onHoverIn={() => {
        if (!props.disabled)
          hovered.set(true)
      }}
      onHoverOut={() => hovered.set(false)}
      onPress={(e) => {
        // A tap seeks to where it landed (the same measured path a drag uses).
        if (e)
          measureAndSeekAt({ x: e.pagePosition.x, y: e.pagePosition.y })
      }}
      style={[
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
              pointerEvents="none"
              style={{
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
          the inner edge is square and carries the thumb gap when the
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
            }}
          >
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: sizeRow().trackCornerLeading - stopSize() / 2,
                top: (sizeRow().inactiveTrack - stopSize()) / 2,
                width: stopSize(),
                height: stopSize(),
                borderRadius: cornerRadius(stopShape(), stopSize()),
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
          the center seam) and stay square. At the spans' minimum widths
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
              borderTopRightRadius: sizeRow().trackCornerTrailing,
              borderBottomRightRadius: sizeRow().trackCornerTrailing,
            }}
          >
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                right: sizeRow().trackCornerTrailing - stopSize() / 2,
                top: (sizeRow().inactiveTrack - stopSize()) / 2,
                width: stopSize(),
                height: stopSize(),
                borderRadius: cornerRadius(stopShape(), stopSize()),
                backgroundColor: colors().endStop,
              }}
            />
          </View>
        </View>
      </If>

      {/* ── The vertical track (standard sliders, transposed): the
          above/below inactive segments around the active span, each with
          its outer corners + end stop at its outer end; the active span's
          outer end rounds in standard orientation, both edges stay square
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
            }}
          >
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: sizeRow().trackCornerLeading - stopSize() / 2,
                left: (sizeRow().inactiveTrack - stopSize()) / 2,
                width: stopSize(),
                height: stopSize(),
                borderRadius: cornerRadius(stopShape(), stopSize()),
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
              borderBottomLeftRadius: sizeRow().trackCornerTrailing,
              borderBottomRightRadius: sizeRow().trackCornerTrailing,
            }}
          >
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                bottom: sizeRow().trackCornerTrailing - stopSize() / 2,
                left: (sizeRow().inactiveTrack - stopSize()) / 2,
                width: stopSize(),
                height: stopSize(),
                borderRadius: cornerRadius(stopShape(), stopSize()),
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
          pointerEvents="none"
          style={{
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
                      marginLeft: -stopSize() / 2,
                      marginTop: vertical()
                        ? -stopSize() / 2
                        : 0,
                      width: stopSize(),
                      height: stopSize(),
                      borderRadius: cornerRadius(stopShape(), stopSize()),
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

      {/* ── The inset icon: inside the track's leading end (sizes m/l/xl,
          standard sliders only). Icon padding from the leading edge;
          drawn under the handles. Vertical transposes: pinned just inside
          the track's min end (the hub rows size the icon, none moves it
          per value — the horizontal build pins it the same way). */}
      <If when={trackSlot() === undefined && insetIconSpec() !== undefined}>
        <View
          pointerEvents="none"
          style={
            vertical()
              ? {
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  alignItems: 'center',
                  ...(minAtTop()
                    ? { top: sizeRow().insetIconPadding }
                    : { bottom: sizeRow().insetIconPadding }),
                }
              : {
                  position: 'absolute',
                  left: sizeRow().insetIconPadding,
                  top: trackTop(),
                  height: sizeRow().track,
                  justifyContent: 'center',
                }
          }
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
          interacted={dragging() || focused()}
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
            interacted={dragging() || focused()}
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

      <If when={labelMounted() && !vertical()}>
        <ValueIndicator
          shown={dragging()}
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
  const barWidth = () =>
    props.disabled === true
      ? props.width
      : props.interacted ? props.interactedWidth : props.width
  return (
    <View
      disabled={props.disabled}
      pointerEvents="none"
      style={
        props.vertical === true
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
            }
      }
    >
      <View
        style={
          props.vertical === true
            ? {
                width: props.height,
                height: barWidth(),
                borderRadius: cornerRadius(props.shape, props.width),
                backgroundColor: props.color,
              }
            : {
                width: barWidth(),
                height: '100%',
                borderRadius: cornerRadius(props.shape, props.width),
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
  onLayout?: (bounds: Bounds) => void
}) {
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
      pointerEvents="none"
      onLayout={props.onLayout}
      style={
        props.state.orientation === 'vertical'
          ? {
              width: row().handle,
              height: narrow(),
              borderRadius: cornerRadius(tokens.handle.shape(), restWidth()),
              backgroundColor: colors().handle,
            }
          : {
              width: narrow(),
              height: '100%',
              borderRadius: cornerRadius(tokens.handle.shape(), restWidth()),
              backgroundColor: colors().handle,
            }
      }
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
 * appearance. Enter: fade + small rise at ENTER_TRANSIENT (emphasized
 * decelerate, 150 ms, ./motion); exit: fade at EXIT_OVERLAY (emphasized
 * accelerate, 200 ms) with the unmount waiting for it — the tooltip's
 * exit bookkeeping.
 *
 * Positioning: a zero-width anchor View sits at the active handle's x
 * (`pct`%); `items-start` lets the pill shrink-wrap its nowrap label
 * instead of stretching to the 0-width anchor, and the middle wrapper's
 * `-translate-x-1/2` centers the pill ON the handle (the pill itself
 * cannot carry a class translate — the motion's `style` owns the
 * transform while it plays). The pill rides `bottomSpace` (12dp) above
 * the handle top (`value-indicator.active.bottom-space`); its paddings
 * and extra-small corner are the pre-rebuild values (no active token row
 * sizes the container — ./token-data.ts notExposed.valueIndicatorContainerGeometry).
 */
function ValueIndicator(props: ValueIndicatorProps) {
  const tokens = useCompTokens<SliderTokenContract>('slider', SLIDER_TOKENS)
  const colors = () => sliderColors({}, tokens)
  const pill = createMotion({
    // A motion of our own: opacity 0→1 with a 4pt rise (motion.ts channels
    // only — no new timing values; ENTER_TRANSIENT supplies both).
    enter: {
      keyframes: {
        opacity: [0, 1],
        translateY: [4, 0],
      },
    },
    duration: ENTER_TRANSIENT.duration,
    easing: ENTER_TRANSIENT.easing,
  })

  // Exit bookkeeping (tooltip.tsx's): `exiting` marks a fade-out in flight
  // (a re-grab then replays the enter); `seq` invalidates stale fades —
  // only the LATEST may report the unmount.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (props.shown) {
      seq.n++
      if (exiting) {
        exiting = false
        void pill.play(
          {
            keyframes: {
              opacity: [0, 1],
              translateY: [4, 0],
            },
          },
          { duration: ENTER_TRANSIENT.duration, easing: ENTER_TRANSIENT.easing },
        )
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      await pill.play('fadeOut', {
        duration: EXIT_OVERLAY.duration,
        easing: EXIT_OVERLAY.easing,
      })
      // Only the latest fade unmounts, and only while still hidden.
      if (s === seq.n && !props.shown)
        props.onExited()
    })()
  })

  return (
    // Zero-width anchor at the handle's x (12dp above the handle top =
    // value-indicator.active.bottom-space); `pointerEvents="none"` so the
    // bubble never intercepts the drag (badge.tsx precedent).
    <View
      pointerEvents="none"
      testID={props.testID}
      style={{
        position: 'absolute',
        bottom: '100%',
        left: `${props.pct}%`,
        width: 0,
        height: 0,
        alignItems: 'flex-start',
        marginBottom: tokens.valueIndicator.active.bottomSpace(),
      }}
    >
      {/* The pill centers ON the handle via a -50% translate — the one
          class carry-over from the pre-rebuild build: nsh's TransformStep
          takes numeric translates only, so the percentage form has no
          structured equivalent (the motion owns the pill's transform while
          it plays, hence the wrapper). */}
      <View class="-translate-x-1/2">
        <View
          style={{
            borderRadius: cornerRadius('extraSmall', 20),
            backgroundColor: colors().valueIndicatorContainer,
            paddingHorizontal: 8,
            paddingVertical: 2,
            flexShrink: 0,
            ...pill.style,
          }}
        >
          <Text
            style={[
              sliderValueTextStyle(tokens),
              { color: colors().valueIndicatorText },
            ]}
          >
            {props.text}
          </Text>
        </View>
      </View>
    </View>
  )
}
