/**
 * The Switch's pure placement math: the focus ring, the track chrome and its face, the clipped ink,
 * the handle slot and its circle, the state-layer circle, the glyph overlay and the press host's
 * frame. Numbers in, style objects out.
 *
 * References:
 * - .agents/skills/material-design/references/components/switch/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Switch.kt,tokens/SwitchTokens.kt}
 */

import type { AnimatedValue, ViewStyle } from 'nsh'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { SwitchTokenContract } from './tokens'

/**
 * The `focus.indicator.*` ring as an OUTLINE outside the track. A null row or a non-positive
 * thickness draws nothing.
 */
export function switchFocusIndicator(
  tokens: ComponentTokenTree<SwitchTokenContract>,
): ViewStyle {
  const thickness = tokens.focus.indicator.thickness()
  const offset = tokens.focus.indicator.offset()
  if (thickness === null || offset === null || thickness <= 0)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/** The painted track (border, fill, handle). */
export function switchTrackChrome(input: {
  radius: number
  outlineWidth: number
  /** null = no outline row; the border paints transparent. */
  outline: AnimatedColor | null
  fill: string
  /** `transitionDuration` / `transitionTimingFunction` for the fill and the border. */
  transition: ViewStyle
}): ViewStyle {
  return {
    borderRadius: input.radius,
    borderWidth: input.outlineWidth,
    borderColor: input.outline ?? 'transparent',
    backgroundColor: input.fill,
    flexDirection: 'row',
    alignItems: 'center',
    transitionProperty: 'backgroundColor, borderColor',
    ...input.transition,
  }
}

/** The 52×32 pill: the host's own box (the host IS the track). */
export function switchFaceFrame(input: {
  width: number
  height: number
  chrome: ViewStyle
}): ViewStyle {
  return {
    width: input.width,
    height: input.height,
    ...input.chrome,
  }
}

/** The non-Android ink, clipped to the track's rounded frame (the outline sits outside it). */
export function switchInkFrame(input: {
  outlineWidth: number
  radius: number
}): ViewStyle {
  return {
    pointerEvents: 'none',
    position: 'absolute',
    top: -input.outlineWidth,
    left: -input.outlineWidth,
    right: -input.outlineWidth,
    bottom: -input.outlineWidth,
    borderRadius: input.radius,
    overflow: 'hidden',
  }
}

/** The constant handle box the slide owns: its rest inset, its size and the slide's translateX. */
export function switchHandleSlotFrame(input: {
  /** The rest inset in border-box coordinates (the outline width is already subtracted). */
  inset: number
  size: number
  x: AnimatedValue
}): ViewStyle {
  return {
    marginLeft: input.inset,
    width: input.size,
    height: input.size,
    transform: [
      { translateX: input.x },
    ],
  }
}

/** The hover/focus circle over the handle, riding the slot's translateX. */
export function switchStateLayerFrame(input: {
  circle: { size: number, inset: number }
  radius: number
  color: string
}): ViewStyle {
  return {
    position: 'absolute',
    left: input.circle.inset,
    top: input.circle.inset,
    width: input.circle.size,
    height: input.circle.size,
    borderRadius: input.radius,
    backgroundColor: input.color,
    pointerEvents: 'none',
  }
}

/** The handle circle: the center-origin scale spreads every diameter about the slot's center. */
export function switchHandleCircleFrame(input: {
  radius: number
  color: AnimatedColor
  scale: AnimatedValue
  /** `transitionDuration` / `transitionTimingFunction` for the fill. */
  transition: ViewStyle
}): ViewStyle {
  return {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: input.radius,
    backgroundColor: input.color,
    transform: [
      { scale: input.scale },
    ],
    transitionProperty: 'backgroundColor',
    ...input.transition,
  }
}

/** A resident glyph layer, centered in the slot so the scale never resizes the glyph. */
export function switchGlyphFrame(opacity: AnimatedValue): ViewStyle {
  return {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    opacity,
  }
}

/**
 * The press host: the drawn 52×32 track itself, grown to the 48dp target by `hitSlop`. No clip here:
 * a host that clips cuts its own web `hitSlop` with it (the ink has its own shaped frame). The
 * radius is the track's so the focus ring (`focusVisibleStyle`, an outline) follows the pill.
 */
export function switchHostFrame(input: {
  width: number
  height: number
  /** `track.shape` resolved against the height. */
  radius: number
  disabled: boolean
}): ViewStyle {
  // accessibility.md Cursor: a hand pointer while the control can be used.
  const cursor = input.disabled
    ? 'default' as const
    : 'pointer' as const
  return {
    width: input.width,
    height: input.height,
    borderRadius: input.radius,
    cursor,
  }
}
