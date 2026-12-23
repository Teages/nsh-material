/**
 * The Slider's pure placement math: the segment margins, the end-stop offsets, the stops' skip
 * tests, the vertical transposition, the inset icon's edge and the handle's focus-ring frame.
 * Numbers in, boxes out.
 *
 * References:
 * - .agents/skills/material-design/references/components/sliders/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Slider.kt
 */

import type { ViewStyle } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'

/** A stop's center sits `lerp(corner, length - corner, g)` from the min end (androidx drawTrack). */
export function sliderStopCenterShift(
  g: number,
  cornerLeading: number,
  cornerTrailing: number,
): number {
  return cornerLeading * (1 - g) - cornerTrailing * g
}

/** The stop offsets skip the handle squares and the centered seam. */
export interface SliderStopFilter {
  /** The axis length in px; pre-layout 0 never skips anything. */
  axisLength: number
  /** The centered seam's own token (the 6dp dead zone at the center axis). */
  seam: number
  cornerLeading: number
  cornerTrailing: number
  /** The ends' fractions, 0..1, each with its own gap (half its thumb + the leading-space token). */
  ends: { fraction: number, gap: number }[]
}

/** A stop inside a handle's gap (half thumb + 6dp) is skipped; pre-layout nothing is. */
export function sliderStopInHandleGap(g: number, filter: SliderStopFilter): boolean {
  const w = filter.axisLength
  if (w <= 0)
    return false
  const px = g * w + sliderStopCenterShift(g, filter.cornerLeading, filter.cornerTrailing)
  return filter.ends.some(end => Math.abs(px - end.fraction * w) < end.gap)
}

/** A stop inside the centered seam — the 6dp dead zone at the center axis (androidx tickCenterGap). */
export function sliderStopInCenterSeam(
  g: number,
  centered: boolean,
  filter: Pick<SliderStopFilter, 'axisLength' | 'seam'>,
): boolean {
  return centered
    && filter.axisLength > 0
    && Math.abs(g - 0.5) * filter.axisLength < filter.seam
}

/**
 * Whether a track segment survives androidx's pixel threshold: its visible length after the gaps
 * must exceed its corner (or inner corner) threshold. Before layout (`axisLength` 0) a non-empty
 * span still renders; an empty span never does.
 */
export function sliderSegmentVisible(input: {
  /** The segment's span along the track, in fractions (0..1). */
  span: number
  /** The track's length in px; 0 before `onLayout` fires. */
  axisLength: number
  /** The segment's total gap along the track, in px. */
  gap: number
  /** The corner threshold, in px. */
  threshold: number
}): boolean {
  if (input.span <= 0)
    return false
  if (input.axisLength <= 0)
    return true
  return input.span * input.axisLength - input.gap > input.threshold
}

/** The four margins that hold a segment off the handle and its neighbour. */
export interface SliderSegmentGaps {
  leading: number
  trailing: number
  activeLeading: number
  activeTrailing: number
}

/**
 * The segment margins: androidx's ThumbTrackGapSize where a handle abuts the segment, the 6dp
 * token seam where two segments meet (at exactly 0.5 both do — androidx's
 * !isThumbAfter/BeforeCenter).
 */
export function sliderSegmentGaps(input: {
  range: boolean
  centered: boolean
  /** The first end's fraction, 0..1. */
  fraction: number
  /** The gap at the low end of the drawn span: half its thumb + the leading-space token. */
  gapLo: number
  /** The gap at the high end of the drawn span. */
  gapHi: number
  /** The centered seam's token. */
  seam: number
}): SliderSegmentGaps {
  const { range, centered, fraction, gapLo, gapHi, seam } = input
  return {
    leading: !centered || fraction <= 0.5
      ? gapLo
      : seam,
    trailing: !centered || fraction >= 0.5
      ? gapHi
      : seam,
    activeLeading: range || (centered && fraction < 0.5)
      ? gapLo
      : 0,
    activeTrailing: centered && fraction <= 0.5
      ? 0
      : gapHi,
  }
}

/** A vertical track's drawn span, in fractions measured from the TOP of the track. */
export interface SliderScreenSpan {
  top: number
  bottom: number
  /** The handle's own fraction, from the top. */
  fraction: number
}

/**
 * The vertical span, measured from the top: the direction flip happens here so the markup stays
 * direction-agnostic.
 */
export function sliderScreenSpan(input: {
  /** The first end's fraction measured from the top. */
  fraction: number
  centered: boolean
  minAtTop: boolean
}): SliderScreenSpan {
  const { fraction, centered, minAtTop } = input
  if (!centered) {
    return minAtTop
      ? { top: 0, bottom: fraction, fraction }
      : { top: fraction, bottom: 1, fraction }
  }
  return {
    top: Math.min(fraction, 0.5),
    bottom: Math.max(fraction, 0.5),
    fraction,
  }
}

/** A vertical track's four margins, transposed from {@link SliderSegmentGaps}. */
export interface SliderVerticalGaps {
  above: number
  below: number
  activeTop: number
  activeBottom: number
}

export function sliderVerticalGaps(input: {
  /** The first end's fraction measured from the top. */
  fraction: number
  centered: boolean
  minAtTop: boolean
  gap: number
  seam: number
}): SliderVerticalGaps {
  const { fraction, centered, minAtTop, gap, seam } = input
  if (centered) {
    return {
      above: fraction > 0.5
        ? seam
        : gap,
      below: fraction < 0.5
        ? seam
        : gap,
      activeTop: fraction < 0.5
        ? gap
        : 0,
      activeBottom: fraction > 0.5
        ? gap
        : 0,
    }
  }
  return {
    above: gap,
    below: gap,
    activeTop: minAtTop
      ? 0
      : gap,
    activeBottom: minAtTop
      ? gap
      : 0,
  }
}

/** Which ends of a vertical track wear the track's own outer corners. */
export function sliderVerticalOuter(input: {
  centered: boolean
  minAtTop: boolean
}): { top: boolean, bottom: boolean } {
  return {
    top: !input.centered && input.minAtTop,
    bottom: !input.centered && !input.minAtTop,
  }
}

/**
 * Guidelines §Inset icon: a low value cannot hold the icon on the active segment, so it moves onto
 * the inactive track (named icons switch to on-secondary-container there).
 */
export function sliderInsetOnInactive(input: {
  axisLength: number
  iconSize: number | undefined
  padding: number | undefined
  fraction: number
  gap: number
}): boolean {
  const { axisLength, iconSize, padding, fraction, gap } = input
  if (axisLength <= 0 || iconSize === undefined || padding === undefined)
    return false
  return fraction * axisLength - gap < padding + iconSize
}

/** The inset icon's padding edge: the min end, or the far end once it moved. */
export function sliderInsetEdge(input: {
  vertical: boolean
  minAtTop: boolean
  onInactive: boolean
  padding: number | undefined
}): Pick<ViewStyle, 'top' | 'bottom' | 'left' | 'right'> {
  const { vertical, minAtTop, onInactive, padding } = input
  const atMin = !onInactive
  if (vertical) {
    const atTop = minAtTop
      ? atMin
      : !atMin
    return atTop
      ? { top: padding }
      : { bottom: padding }
  }
  return atMin
    ? { left: padding }
    : { right: padding }
}

/**
 * The anchor box a handle or a `thumb` slot is centred in, at its end's position. One definition
 * for both, so the default bar and a caller's slot cannot drift apart.
 */
export function sliderAnchorBox(input: {
  vertical: boolean
  /** The end's fraction, 0..1. */
  fraction: number
  /** The same fraction measured from the top (vertical only). */
  yFraction: number
  /** `handle.width`: the resting bar width the anchor is centred on. */
  width: number
  /** `active.handle.height`: the bar row's height. */
  height: number
}): ViewStyle {
  const { vertical, fraction, yFraction, width, height } = input
  return {
    pointerEvents: 'none',
    position: 'absolute',
    ...(vertical
      ? {
          top: `${yFraction * 100}%`,
          marginTop: -width / 2,
          height: width,
          left: 0,
          right: 0,
          alignItems: 'center',
          justifyContent: 'center',
        }
      : {
          left: `${fraction * 100}%`,
          marginLeft: -width / 2,
          width,
          top: 0,
          height,
          alignItems: 'center',
          justifyContent: 'center',
        }),
  }
}

/**
 * The handle's keyboard focus ring: the sys indicator (3dp of `secondary`, 2dp outside the
 * handle), read the same way the other families without a `focus.indicator` row read it.
 *
 * NOTE: no `outlineStyle` — the frame's class owns it (`outline-none` at rest,
 * `group-focus-visible/<name>:outline-solid` while the keyboard holds the focus), because the
 * frame is no focus stop and cannot carry `focusVisibleStyle`.
 */
export function sliderFocusRing(md: BaseTheme): ViewStyle | null {
  const thickness = md.sys.state.focusIndicator.thickness()
  const offset = md.sys.state.focusIndicator.outerOffset()
  if (thickness === null || offset === null)
    return null
  return {
    outlineWidth: thickness,
    outlineColor: md.sys.color.secondary(),
    outlineOffset: offset,
  }
}

/**
 * The concentric frame the ring rides: the RESTING bar's own cross-section, so the outline stays
 * put while the bar narrows (4 → 2dp) and the two stay concentric.
 */
export function sliderHandleRingFrame(input: {
  vertical: boolean
  /** `handle.width`: the resting bar width, the cross-section the ring frames. */
  width: number
  /** `active.handle.height`: the bar row's length along the handle. */
  height: number
  radius: number
}): ViewStyle {
  const { vertical, width, height, radius } = input
  return {
    pointerEvents: 'none',
    width: vertical
      ? height
      : width,
    height: vertical
      ? width
      : height,
    borderRadius: radius,
    alignItems: 'center',
    justifyContent: 'center',
  }
}
