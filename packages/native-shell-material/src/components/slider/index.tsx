/**
 * MD3 Expressive slider: five size sets, standard/centered/range, horizontal or
 * vertical, with an inset icon, a value indicator and `thumb`/`track` slots.
 *
 * References:
 * - .agents/skills/material-design/references/components/sliders/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Slider.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/SliderTokens.kt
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
import {
  sliderColors,
  sliderHandleWidth,
  sliderSize,
  sliderValueTextStyle,
} from './data'
import { SLIDER_TOKENS } from './tokens'

export { sliderColors, sliderHandleWidth, sliderSize, sliderValueTextStyle } from './data'

export type {
  SliderColors,
  SliderColorsState,
  SliderInteraction,
  SliderSize,
  SliderSizeGeometry,
} from './data'
export * from './tokens'

/** An inset icon slot: a name from ./icon (sized and coloured by the slider) or a caller element. */
export type SliderIcon = IconSource | JSX.Element

/** Layout axis (hub "Orientation"; androidx `state.orientation`). */
export type SliderOrientation = 'horizontal' | 'vertical'

/** What a `thumb`/`track` slot receives: androidx SliderState's surface as live data. */
export interface SliderState {
  /** The first end's value (single mode: THE value). */
  value: number
  /** The second end's value in range mode; undefined otherwise. */
  value2: number | undefined
  /** The handle's fraction along the track, 0..1 (per handle in a range; `track` gets slot 0's). */
  fraction: number
  /** A drag is in flight (androidx isDragging). */
  dragged: boolean
  /** Keyboard focus (drives the default bar's narrowing; androidx keeps isFocused internal). */
  focused: boolean
  disabled: boolean
  orientation: SliderOrientation
}

export interface SliderProps {
  /** The value (the source of truth; a seek only reports). Range mode: the FIRST end. */
  value: number
  /** The second end — its presence turns on range mode. Slots may cross; the track sorts them. */
  value2?: number
  /** Lowest value (default 0). */
  min?: number
  /** Highest value (default 100). */
  max?: number
  /** Value granularity (default 1): values snap onto the grid measured from `min` — the stops grid. */
  step?: number
  /** Called continuously while a drag or tap moves the value (single mode). */
  onChange?: (next: number) => void
  /** Range mode's callback: both slots in slot order `[value, value2]` (not sorted). */
  onChangeRange?: (next: [number, number]) => void
  /** Shows the value indicator above the active handle while dragging (hub "Value Indicator"). */
  labeled?: boolean
  /** Expressive size: xs 16dp track (default), s 24, m 40, l 56, xl 96. */
  size?: SliderSize
  /** One 4dp indicator per step-grid value; the trailing end stop is part of the track, not this. */
  stops?: boolean
  /** Inset icon (sizes m/l/xl, standard sliders): a name recoloured from the track, or an element. */
  insetIcon?: SliderIcon
  /** The fill grows from the track's midpoint (single mode): for ranges that straddle zero. */
  centered?: boolean
  /** Layout axis (default "horizontal"); vertical applies to standard sliders only. */
  orientation?: SliderOrientation
  /** Vertical direction: false (default) is the hub's zero-at-the-bottom; true is androidx's top-min. */
  topToBottom?: boolean
  /** The thumb slot: replaces the default bar while the anchor positioning stays the component's. */
  thumb?: (state: SliderState) => JSX.Element
  /** The track slot: replaces the whole default track layer; the element fills the root's box. */
  track?: (state: SliderState) => JSX.Element
  /** Shows the disabled colors and takes no touches or keys. */
  disabled?: boolean
  /** Screen-reader name; defaults to "Slider" (the track draws no text — pass the adjacent label). */
  accessibilityLabel?: string
  /** On the track container (the drag/press host). */
  testID?: string
  /** Layout-only classes; visual overrides go through `style`, which merges last. */
  class?: string
  /** Style passthrough for the track container. */
  style?: any
}

/** Which end a gesture or the keyboard drives: 0 = `value`, 1 = `value2`. */
type End = 0 | 1

/**
 * The PageUp/PageDown delta (androidx Slider.kt `slideOnKeyEvents`):
 * `clamp(intervals / 10, 1, 10)` grid steps, with Kotlin Int division — 16
 * intervals page by one step, not 1.6; continuous sliders page 10% of the range.
 * The hub's "Space & Arrows" coarse step maps here: nsh's keymap has no key-up
 * channel, so a held Space+Arrow chord cannot be expressed.
 */
export function sliderPageDelta(min: number, max: number, step?: number): number {
  const range = Math.max(0, max - min)
  if (range <= 0)
    return 0
  // The step grid's interval count (a non-divisible range keeps its truncated last interval).
  const stepped = step !== undefined && step > 0
  const intervals = stepped
    ? Math.max(1, Math.floor(range / step))
    : 100
  const page = Math.min(10, Math.max(1, Math.floor(intervals / 10)))
  return page * (stepped
    ? step
    : range / 100)
}

/**
 * The range thumbs' assistive-tech box: 44pt is iOS's minimum accessible target
 * (the frame VoiceOver reports), and the root's `hitSlop` already lifts the 44dp
 * handle row to 48 on Android. The hub publishes no thumb hit box (house measure).
 */
const THUMB_A11Y_TARGET = 44

/** The MD3 Expressive slider: a rounded track with a handle bar that narrows on press, drag and focus. */
export function Slider(props: SliderProps) {
  // nsh looks a context up once: bind the tokens in the body (the defaults keep it rendering).
  const tokens = useCompTokens<SliderTokenContract>('slider', SLIDER_TOKENS)
  // NOTE: the inset icon has no hub color row — it sits on the active track, so it reads on-primary from sys.
  const md = useMaterialTheme()
  let track: ViewRef | undefined
  // Gesture geometry: measured once per drag on grant, then reused by every move.
  let originX = 0
  let width = 0
  let originY = 0
  let height = 0
  // eslint-disable-next-line ts/no-use-before-define -- body-scoped accessors read lazily
  const axisLen = () => (vertical()
    ? height
    : width)
  // The end the gesture grabbed, HELD for the whole gesture (a drag never re-picks mid-way).
  const dragEnd = signal<End>(0)
  const activeEnd = signal<End>(0)
  const axisLength = signal(0)

  const focused = signal(false)
  /** In range mode, the thumb holding the focus: only it narrows, and the keys drive it. */
  const focusEnd = signal<End | null>(null)
  const hovered = signal(false)
  const dragging = signal(false)
  // Pointer down before a drag claims (specs.md Pressed narrows the handle).
  const pressed = signal(false)
  const labelMounted = signal(false)

  const thumbSlot = () => props.thumb
  const trackSlot = () => props.track
  // Built inside the calling JSX expression so every field is a live read.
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

  const isRange = () => props.value2 !== undefined
  const sizeRow = () => sliderSize(props.size ?? 'xs', tokens)
  const stopSize = () => tokens.stopIndicator.size()
  const stopShape = () => tokens.stopIndicator.shape()
  const innerCorner = () => tokens.active.track.innerCorner.cornerSize()
  const gapToken = () => tokens.active.handle.leadingSpace()
  const restHandleWidth = () => tokens.handle.width()
  const activeHandleWidth = () => tokens.active.handle.width()
  /** The interaction whose colour rows paint: press (drag) outranks focus, focus outranks hover. */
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
  /** This end's handle is narrowed: dragged, pressed, or (single mode) the root holds focus. */
  const endEngaged = (end: End) =>
    ((dragging() || pressed()) && dragEnd() === end)
    || focusEnd() === end
    || (!isRange() && focused() && end === 0)
  const colors = () =>
    sliderColors({
      disabled: props.disabled === true,
      interaction: interaction(),
    }, tokens)
  // NOTE: vertical and centered apply to standard single-mode sliders only (guidelines: no vertical
  // or centered range; androidx ships neither).
  const vertical = () => props.orientation === 'vertical' && !isRange()
  const centered = () => props.centered === true && !isRange()
  const minAtTop = () => vertical() && props.topToBottom === true
  /** An end's fraction measured from the TOP of a vertical track. */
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
   * Clamps `raw` into the range and snaps it onto the step grid measured from `min`, so a
   * non-divisible range never reports its `max`.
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

  // The two ends' fractions, 0..1.
  const frac0 = () => fracOf(props.value)
  const frac1 = () => fracOf(props.value2 ?? props.value)
  /** The drawn span: the sorted pair in range mode, the center axis..value when centered. */
  const drawnLo = () => (centered()
    ? Math.min(frac0(), 0.5)
    // eslint-disable-next-line ts/no-use-before-define -- body-scoped accessors read lazily
    : lo())
  const drawnHi = () => (centered()
    ? Math.max(frac0(), 0.5)
    // eslint-disable-next-line ts/no-use-before-define -- body-scoped accessors read lazily
    : hi())
  const lo = () => (isRange()
    ? Math.min(frac0(), frac1())
    : 0)
  const hi = () => (isRange()
    ? Math.max(frac0(), frac1())
    : frac0())

  /** The step-grid fractions: one dot per grid value, minus the ends the end stops own. */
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
        break
      if (isRange() && g <= 0)
        continue
      // eslint-disable-next-line ts/no-use-before-define -- body-scoped constant
      if (all.length >= MAX_STOPS)
        break
      all.push(g)
    }
    return all
  }

  /** A stop's center sits `lerp(corner, length - corner, g)` from the min end (androidx drawTrack). */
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

  /** A stop inside a handle's gap (half handle + 6dp) is skipped; pre-layout nothing is. */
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

  /** A stop inside the centered seam — the 6dp dead zone at the center axis (androidx tickCenterGap). */
  const inCenterSeam = (g: number) =>
    centered() && axisLength() > 0 && Math.abs(g - 0.5) * axisLength() < gapToken()

  /** The stops layer's cap: guidelines "Avoid having too many stop indicators". */
  const MAX_STOPS = 100

  // NOTE: slots may CROSS while dragging (androidx never reaches that) — the drawn track sorts them.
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

  /** In range mode, the end whose handle is NEAREST `xInView` (needs the measured width). */
  const nearestEnd = (xInView: number): End => {
    const d0 = Math.abs(xInView - frac0() * width)
    const d1 = Math.abs(xInView - frac1() * width)
    return d0 <= d1
      ? 0
      : 1
  }

  /** Maps a position along the active axis to a value (mirrored on a bottom-to-top track). */
  const valueAt = (posInView: number) => {
    const min = props.min ?? 0
    const max = props.max ?? 100
    const f = Math.min(1, Math.max(0, posInView / axisLen()))
    const along = vertical() && !minAtTop()
      ? 1 - f
      : f
    return min + along * (max - min)
  }

  /** The claim/tap moment: picks the nearest end (held for the gesture) and reports the value. */
  const seek = (posInView: number) => {
    if (props.disabled || axisLen() <= 0)
      return
    const next = clampStep(valueAt(posInView))
    const grabbed = isRange()
      ? nearestEnd(posInView)
      : 0
    dragEnd.set(grabbed)
    if (activeEnd() !== grabbed)
      activeEnd.set(grabbed)
    applyEnd(grabbed, next)
  }

  const moveGrabbedEnd = (posInView: number) => {
    if (props.disabled || axisLen() <= 0)
      return
    applyEnd(dragEnd(), clampStep(valueAt(posInView)))
  }

  /** The grid increment: `step`, or one value unit (hub: "one value"). */
  const stepSize = () => (props.step && props.step > 0
    ? props.step
    : 1)

  const endValue = (end: End) => (end === 1
    ? props.value2 ?? props.value
    : props.value)

  /**
   * The bounds a keyboard/AT step respects: each thumb ends at the other. The drag path
   * deliberately does not use these — slots may cross.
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

  /** The one stepper behind the arrow keys, Home/End and the a11y increment/decrement. */
  const moveEnd = (end: End, next: number) => {
    const [lo, hi] = endBounds(end)
    applyEnd(end, clampStep(Math.min(hi, Math.max(lo, next))))
  }

  const stepEnd = (end: End, delta: number) => {
    moveEnd(end, endValue(end) + delta * stepSize())
  }

  const pageEnd = (end: End, sign: number) => {
    moveEnd(
      end,
      endValue(end) + sign * sliderPageDelta(props.min ?? 0, props.max ?? 100, props.step),
    )
  }

  /**
   * NOTE: the grab is decided synchronously whenever the geometry is known — a pan move can
   * be dispatched between the grant and the async measure and would run on the previous
   * gesture's `dragEnd`; the measure then only refreshes the origin/size.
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

  /** Records which range thumb the pointer is over, without seeking (Pressed narrows it). */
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
    // NOTE: claim on move, never on touch-down, so a scroll that begins on the slider keeps
    // the touch; the vertical transpose claims on vertical intent.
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
    onPanResponderRelease: () => dragging.set(false),
    onPanResponderTerminate: () => dragging.set(false),
  })

  // Keys bind app-globally, so only while focused; handlers read `props` at call time. The
  // driven end is the focused thumb (else the last one driven), and every step stays inside
  // that end's own bounds (Slider.kt:2891-3030).
  effect(() => {
    if (!focused() || props.disabled)
      return
    const driven = () => focusEnd() ?? activeEnd()
    // `repeat: true` lets a HELD key walk (off fires once until release).
    const unbind = keymap.bind(
      {
        left: () => stepEnd(driven(), -1),
        right: () => stepEnd(driven(), 1),
        home: () => moveEnd(driven(), endBounds(driven())[0]),
        end: () => moveEnd(driven(), endBounds(driven())[1]),
        pageup: () => pageEnd(driven(), 1),
        pagedown: () => pageEnd(driven(), -1),
      },
      { repeat: true },
    )
    // TODO(nsh): a press host is activated by Space/Enter with no pointer, so seeking would
    // land on min — `forFocus` consumes those keys until the activation source is reported.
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

  // The indicator mounts on drag start; only its own finished fade-out unmounts it.
  // It stays horizontal-only: no hub row places a vertical bubble.
  effect(() => {
    if (props.labeled && (dragging() || pressed()) && !vertical())
      labelMounted.set(true)
  })

  const trackTop = () => (sizeRow().handle - sizeRow().track) / 2
  // androidx's ThumbTrackGapSize: half the active handle + the leading-space token (a custom
  // thumb keeps this 4dp-bar geometry).
  const gapPx = activeHandleWidth() / 2 + gapToken()
  // Centered: a segment's inner edge carries the thumb gap when the handle abuts it, else the
  // 6dp token seam (at exactly 0.5 both do — androidx's !isThumbAfter/BeforeCenter).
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
  const insetIconSpec = () =>
    props.insetIcon !== undefined
    && !isRange()
    && !centered()
    && sizeRow().insetIconSize !== undefined
      ? props.insetIcon
      : undefined
  /**
   * Guidelines §Inset icon: a low value cannot hold the icon on the active segment, so it
   * moves onto the inactive track (named icons switch to on-secondary-container there).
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
  /** Padding edge for the inset icon: the min end, or the far end once it moved. */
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

  // The anchor positioning stays ours; the slot runs inside the JSX expression so its state
  // snapshot is rebuilt per read change (an <If> branch would build it once).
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

  // Screen fractions measured from the TOP (the direction flip lives in yFracOf, so the markup
  // stays direction-agnostic).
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
  const vTopOuter = () => !centered() && minAtTop()
  const vBottomOuter = () => !centered() && !minAtTop()

  /**
   * A thumb's accessible name: the caller label plus ", start"/", end" (androidx names them
   * SliderRangeStart/End, whose strings are not vendored); the comma keeps a label that
   * already says "range" from reading twice.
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
   * A thumb's value: its range ends at the other thumb (Slider.kt start `min..value2`, end
   * `value..max`). In the CROSSED state that pair would name a value the thumb does not
   * hold, so the whole track and the real now are reported instead.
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
   * A thumb's a11y layer: a transparent 44dp box (the a11y frame and the Tab stop) over the
   * 4dp handle; `pointerEvents: 'box-none'` keeps every tap-seek and drag on the root.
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
      // Both platforms only dispatch increment/decrement when DECLARED.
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
        // A sibling focus fires this blur too: only clear when THIS thumb still owns the focus.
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
      // Single mode: nsh has no `slider` role, so `adjustable` (its stepper role) carries it,
      // named by the adjacent label. Range mode: the two thumbs are the controls — the root stays
      // a `group` so the press host is not an unnamed button, `accessible={false}` keeps iOS from
      // merging the subtree into it, and `focusable={false}` keeps Tab off it.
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
      // iOS reads `now` as a percentage, Android as a float range; range mode carries one per thumb.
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
      // `adjustable` alone only announces the role: both platforms dispatch increment/decrement
      // only when the element DECLARES them, so the drag would be the only entrance otherwise.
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
        // A pointer press, not a keyboard Space/Enter (which carries no point).
        if (e?.pagePosition)
          pinPressedEnd({ x: e.pagePosition.x, y: e.pagePosition.y })
        pressed.set(true)
      }}
      onPressUp={() => pressed.set(false)}
      onPress={(e) => {
        // A press with no point must not seek: that point is the origin, which writes min.
        if (e?.pagePosition)
          measureAndSeekAt({ x: e.pagePosition.x, y: e.pagePosition.y })
      }}
      style={[
        {
          cursor: vertical()
            ? 'ns-resize'
            : 'ew-resize',
        },
        // Vertical: a track-thick full-height column; the CALLER sizes the height.
        vertical()
          ? { width: sizeRow().track, height: '100%' }
          : { width: '100%', height: sizeRow().handle, justifyContent: 'center' },
        props.style,
      ]}
    >
      {/* The track slot fills the root's box and owns every pixel: the whole default track
          layer (segments, end stops, stops, inset icon) is suppressed while it is set. */}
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

      {/* The leading inactive segment (range mode, or a centered value past the start): outer
          corners round, the leading end stop sits inset by the corner. */}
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

      {/* The horizontal active span: corners round only on a standard single-mode end. */}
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

      {/* The trailing inactive segment: its end stop is the guidelines' contrast anchor, and
          it exists only below the max (segment and stop disappear together). */}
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

      {/* The vertical track: the same segments transposed, each with its outer corners and
          end stop at its outer end. */}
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

      {/* One 4dp dot per grid value, skipping the handle gaps and the centered seam. */}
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

      {/* On the active track's min end, or the inactive end when the active segment is too
          short (guidelines §Inset icon). */}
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

      {/* One alternating `thumb` slot per handle; the anchors stay ours. */}
      <If when={thumbSlot() === undefined}>
        <Handle
          disabled={props.disabled}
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

      {/* Range accessibility: one element per thumb, over the track and under the indicator. */}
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
 * NOTE: one tree — the orientation lives inside the style expressions, because a body-level
 * branch would freeze a mounted handle on its mount-time axis (components run once, styles
 * re-evaluate).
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
 * The default thumb bar (androidx SliderDefaults.Thumb): 4dp, narrowing to 2dp while pressed,
 * dragged or focused (snap, no transition). Exported so a `thumb` slot can compose it under
 * caller art; call it from JSX/slots so the handle colour stays reactive.
 */
export function SliderThumb(props: {
  state: SliderState
  size?: SliderSize
  /** Standard container observation, forwarded to the bar. */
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
  // One tree: the orientation lives in the style expression (a body-level branch would
  // freeze a mounted thumb on its mount-time axis).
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

/** Props of the mounted value indicator: where and what to draw. */
interface ValueIndicatorProps {
  shown: boolean
  onExited: () => void
  /** The active handle's position, in % of the track width. */
  pct: number
  text: string
  testID?: string
}

/**
 * The slider's value indicator — the visual cue that the handle is pressed (accessibility.md).
 * Fresh per drag, so the enter motion plays on every appearance.
 *
 * NOTE: the pill sits `bottomSpace` above the handle top; a zero-size anchor wrapped each digit
 * onto its own line, and the pill cannot carry a class translate (the motion owns its
 * transform), so the `-translate-x-1/2` sits on a wrapper. Paddings and the corner are house
 * values — no active token row sizes the container.
 */
/**
 * The pill's enter motion: opacity 0→1 with a 4pt rise (a re-grab reverses from the held
 * progress).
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
  const md = useMaterialTheme()
  const colors = () => sliderColors({}, tokens)
  const pill = createMotion({
    enter: pillEnter(),
    ...enterTransientFrom(md),
  })

  // `exiting` marks a fade-out in flight; `seq` invalidates stale fades, so only the latest
  // reports the unmount.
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
      // Spelled out so the exit starts where the channels really are: a release during the
      // enter reverses the held progress instead of jumping to rest.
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
    <View
      testID={props.testID}
      // Decorative: the slider's own `accessibilityValue` speaks the number, so the bubble must
      // not become a second text stop (iOS hides a pressable ancestor's children; Android would
      // expose the Text on its own).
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
      {/* The wrapper carries `-translate-x-1/2`: nsh's TransformStep takes numeric translates only,
          and the motion owns the pill's transform while it plays. */}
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
