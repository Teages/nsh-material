/**
 * Slider's reactive read model: the signals a pointer, a key or the a11y stepper writes, and the
 * reads over props and tokens they are combined with. Every member is a closure over the SAME
 * props object — the component body runs once, so a style expression is where a read becomes a
 * dependency. Placement math stays out: each render layer calls `./layout` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/sliders/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Slider.kt
 */

import type { ViewRef } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { SliderColors, SliderInteraction, SliderSizeGeometry } from './data'
import type { SliderRange } from './geometry'
import type { SliderTokenContract } from './tokens'
import type { SliderEnd, SliderProps, SliderState } from './types'

import { signal } from 'nsh'
import { sliderColors, sliderHandleWidth, sliderSize } from './data'
import {
  sliderEndBounds,
  sliderFractionOf,
  sliderStepSize,
  sliderStopGrid,
} from './geometry'

export function createSliderModel(
  props: SliderProps,
  tokens: ComponentTokenTree<SliderTokenContract>,
) {
  // nsh looks a context up once: the caller binds `tokens` in the component body, so the model
  // takes it as an argument rather than looking anything up itself.
  const dragEnd = signal<SliderEnd>(0)
  const activeEnd = signal<SliderEnd>(0)
  /** The active axis in px, from the root's layout (the gesture's own measure is separate). */
  const axisLength = signal(0)
  const focused = signal(false)
  /** In range mode, the thumb holding the focus: only it narrows, and the keys drive it. */
  const focusEnd = signal<SliderEnd | null>(null)
  const hovered = signal(false)
  const dragging = signal(false)
  // Pointer down before a drag claims (specs.md Pressed narrows the handle).
  const pressed = signal(false)
  const labelMounted = signal(false)
  /** Each end's measured thumb-slot size (0 until measured or with no slot): the gap follows it. */
  const thumbSlot0 = signal({ width: 0, height: 0 })
  const thumbSlot1 = signal({ width: 0, height: 0 })
  /** The track host's view ref, written by the root's `ref` callback and read by the gesture. */
  const trackHost: { node: ViewRef | undefined } = { node: undefined }

  const range = (): SliderRange => ({
    min: props.min ?? 0,
    max: props.max ?? 100,
  })
  const isRange = () => props.value2 !== undefined
  // NOTE: vertical and centered apply to standard single-mode sliders only (guidelines: no vertical
  // or centered range; androidx ships neither).
  const vertical = () => props.orientation === 'vertical' && !isRange()
  const centered = () => props.centered === true && !isRange()
  const minAtTop = () => vertical() && props.topToBottom === true
  /** The caller's `track` slot replaces the whole default layer (§ index's track comment). */
  const trackSlotted = () => props.track !== undefined

  const sizeRow = (): SliderSizeGeometry => sliderSize(props.size ?? 'xs', tokens)
  const stopSize = () => tokens.stopIndicator.size()
  const stopShape = () => tokens.stopIndicator.shape()
  const stopTrailingSpace = () => tokens.stopIndicator.trailingSpace()
  /** `active.handle.shape` — the default bar's corner; `SliderThumb` reads `handle.shape` itself. */
  const handleShape = () => tokens.active.handle.shape()
  const innerCorner = () => tokens.active.track.innerCorner.cornerSize()
  /** `active.handle.leading-space`: the gap a segment keeps off the handle. */
  const gapToken = () => tokens.active.handle.leadingSpace()
  const restHandleWidth = () => tokens.handle.width()
  const activeHandleWidth = () => tokens.active.handle.width()
  /** One end's measured thumb-slot size (0 until laid out, or with no slot). */
  const thumbSlotSize = (end: SliderEnd) => (end === 1
    ? thumbSlot1()
    : thumbSlot0())
  /** Records an end's measured thumb-slot size; the gap follows it live (no remount). */
  const setThumbSlotSize = (end: SliderEnd, width: number, height: number) => {
    const slot = end === 1
      ? thumbSlot1
      : thumbSlot0
    const current = slot()
    if (current.width === width && current.height === height)
      return
    slot.set({ width, height })
  }
  /**
   * androidx's ThumbTrackGapSize: half the thumb's extent along the track + the leading-space
   * token. The measured `thumb` slot supplies the extent; with no slot (or before it measures)
   * the active handle width stands in, keeping the default 4dp-bar geometry.
   */
  const gapPx = (end: SliderEnd = 0) => {
    const measured = thumbSlotSize(end)
    const extent = vertical()
      ? measured.height
      : measured.width
    return (extent > 0
      ? extent
      : activeHandleWidth()) / 2 + gapToken()
  }
  /** The handle's vertical offset from the box top: the bar is taller than the track. */
  const trackTop = () => (sizeRow().handle - sizeRow().track) / 2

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
  const endEngaged = (end: SliderEnd) =>
    ((dragging() || pressed()) && dragEnd() === end)
    || focusEnd() === end
    || (!isRange() && focused() && end === 0)
  const colors = (): SliderColors =>
    sliderColors({
      disabled: props.disabled === true,
      interaction: interaction(),
    }, tokens)

  /** The two bar widths a handle alternates between (androidx halves the thumb width and it SNAPS). */
  const handleWidths = () => ({
    rest: props.disabled === true
      ? tokens.disabled.handle.width()
      : sliderHandleWidth(false, tokens, interaction()),
    interacted: sliderHandleWidth(true, tokens, interaction()),
  })

  /** The two ends' fractions, 0..1. */
  const frac0 = () => sliderFractionOf(props.value, range())
  const frac1 = () => sliderFractionOf(props.value2 ?? props.value, range())
  /** One end's fraction, 0..1 (`end` 1 = `value2`). */
  const fracOf = (end: SliderEnd) => (end === 1
    ? frac1()
    : frac0())
  /** The sorted span in range mode; the center axis..value when centered. */
  const drawnLo = () => {
    if (centered())
      return Math.min(frac0(), 0.5)
    return isRange()
      ? Math.min(frac0(), frac1())
      : 0
  }
  const drawnHi = () => {
    if (centered())
      return Math.max(frac0(), 0.5)
    return isRange()
      ? Math.max(frac0(), frac1())
      : frac0()
  }
  /** An end's fraction measured from the TOP of a vertical track. */
  const yFracOf = (end: SliderEnd) => {
    const f = fracOf(end)
    return minAtTop()
      ? f
      : 1 - f
  }

  const stepSize = () => sliderStepSize(props.step)
  const endValue = (end: SliderEnd) => (end === 1
    ? props.value2 ?? props.value
    : props.value)
  const endBounds = (end: SliderEnd) => sliderEndBounds(end, {
    ...range(),
    range: isRange(),
    value: props.value,
    value2: props.value2,
  })
  /** The step-grid fractions the stops layer draws. */
  const stopGrid = () => sliderStopGrid({
    ...range(),
    range: isRange(),
    centered: centered(),
    step: props.step,
  })

  /** Reports a moved end through the caller's callback (a range pair stays in slot order). */
  const applyEnd = (end: SliderEnd, next: number) => {
    if (isRange()) {
      props.onChangeRange?.(end === 0
        ? [next, props.value2 ?? props.value]
        : [props.value, next])
    }
    else {
      props.onChange?.(next)
    }
  }

  // Built inside the calling JSX expression so every field is a live read.
  const slotState = (fraction: number, end: SliderEnd = 0): SliderState => {
    const row = sizeRow()
    const colorsNow = colors()
    return {
      value: props.value,
      value2: props.value2,
      fraction,
      dragged: dragging(),
      focused: focused(),
      disabled: props.disabled === true,
      orientation: vertical()
        ? 'vertical'
        : 'horizontal',
      trackHeight: row.track,
      inactiveTrackHeight: row.inactiveTrack,
      handleWidth: gapPx(end),
      handleGap: gapToken(),
      trackCorner: {
        leading: row.trackCornerLeading,
        trailing: row.trackCornerTrailing,
      },
      stopIndicator: {
        size: stopSize(),
        trailingSpace: stopTrailingSpace(),
        color: colorsNow.endStop,
      },
      activeTrackColor: colorsNow.activeTrack,
      inactiveTrackColor: colorsNow.inactiveTrack,
      endStopColor: colorsNow.endStop,
    }
  }

  return {
    props,
    trackHost,
    dragEnd,
    activeEnd,
    axisLength,
    focused,
    focusEnd,
    hovered,
    dragging,
    pressed,
    labelMounted,
    thumbSlotSize,
    setThumbSlotSize,
    range,
    isRange,
    vertical,
    centered,
    minAtTop,
    trackSlotted,
    sizeRow,
    stopSize,
    stopShape,
    stopTrailingSpace,
    handleShape,
    innerCorner,
    gapToken,
    gapPx,
    restHandleWidth,
    activeHandleWidth,
    trackTop,
    interaction,
    endEngaged,
    colors,
    handleWidths,
    frac0,
    frac1,
    fracOf,
    drawnLo,
    drawnHi,
    yFracOf,
    stepSize,
    endValue,
    endBounds,
    stopGrid,
    applyEnd,
    slotState,
  }
}

export type SliderModel = ReturnType<typeof createSliderModel>
