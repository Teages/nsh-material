/**
 * The Switch's pure placement math: the focus ring, the track chrome and its web face, the clipped
 * ink, the handle slot and its circle, the state-layer circle, the glyph overlay and the press host's
 * frame. Numbers in, style objects out.
 *
 * References:
 * - .agents/skills/material-design/references/components/switch/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/{Switch.kt,tokens/SwitchTokens.kt}
 */

import type { AnimatedValue, ViewStyle } from 'nsh'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { SwitchTokenContract } from './tokens'

/** specs.md Focused › Focus indicator; the pinned `md.sys.state` rows are null. */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2

/**
 * The `focus.indicator.*` ring as an OUTLINE outside the track; the 3dp / 2dp
 * fallbacks apply while the sys rows are null. A non-positive thickness draws nothing.
 */
export function switchFocusIndicator(
  tokens: ComponentTokenTree<SwitchTokenContract>,
): ViewStyle {
  const thickness = tokens.focus.indicator.thickness() ?? FOCUS_RING_THICKNESS
  const offset = tokens.focus.indicator.offset() ?? FOCUS_RING_OFFSET
  if (thickness <= 0)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/** The painted track (border, fill, handle); on web it is inset inside the press host. */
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

/**
 * The 52×32 pill: absolute inside the web hit box, the host's own box elsewhere. On web it sits
 * inside the expanded hit box, unclickable so the host owns the hit; elsewhere it fills the host.
 */
export function switchFaceFrame(input: {
  width: number
  height: number
  /** The web border-box outset; 0 on native, where the face fills the host. */
  outset: number
  chrome: ViewStyle
}): ViewStyle {
  if (input.outset === 0) {
    return {
      width: input.width,
      height: input.height,
      ...input.chrome,
    }
  }
  return {
    position: 'absolute',
    top: input.outset,
    right: input.outset,
    bottom: input.outset,
    left: input.outset,
    pointerEvents: 'none',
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

/** The web focus ring, drawn on the visual track (the host there is only the hit box). */
export function switchRingFrame(input: {
  outset: number
  radius: number
  ring: ViewStyle
}): ViewStyle {
  return {
    position: 'absolute',
    top: input.outset,
    right: input.outset,
    bottom: input.outset,
    left: input.outset,
    borderRadius: input.radius,
    pointerEvents: 'none',
    // A projected frame, not a stop: the control's `focused` gate stands in.
    ...input.ring,
  }
}

/** The press host: the 52×32 track, or the web's expanded 48dp border box around it. */
export function switchHostFrame(input: {
  width: number
  height: number
  /** The web border-box outset; 0 on native, where `hitSlop` grows the target instead. */
  outset: number
  disabled: boolean
}): ViewStyle {
  // accessibility.md Cursor: a hand pointer while the control can be used.
  const cursor = input.disabled
    ? 'default' as const
    : 'pointer' as const
  if (input.outset === 0) {
    return {
      width: input.width,
      height: input.height,
      cursor,
    }
  }
  // Negative margins keep the margin box on the 52×32 track.
  return {
    width: input.width + input.outset * 2,
    height: input.height + input.outset * 2,
    marginTop: -input.outset,
    marginRight: -input.outset,
    marginBottom: -input.outset,
    marginLeft: -input.outset,
    cursor,
    // The spec ring is drawn on the visual track, not this hit box.
    outlineStyle: 'none' as const,
  }
}
