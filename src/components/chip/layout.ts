/**
 * Chip's pure placement math: the hub's edge paddings, the drawn container, the clipped content
 * layer, the shaped clip the ink draws in and the delete slot's box. Numbers in, style objects out.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { AnimatedColor } from '../../foundation/token/component-tokens'

/** The hub Measurements-table paddings (not token rows). */
export const PADDING_EDGE = 16
export const PADDING_EDGE_WITH_ELEMENT = 8
/** The hub's input-chip "Left padding for avatar 4dp". */
export const PADDING_EDGE_WITH_AVATAR = 4
export const PADDING_BETWEEN = 8
/** The hub Input-chip row: "Target size for close icon: Min 48dp". */
export const DELETE_TARGET = 48
/**
 * The two-action minimum chip width: the 48dp close target's reach must not
 * interfere with the primary action (chips/guidelines.md: minimum width 88dp).
 */
export const MIN_TWO_ACTION_WIDTH = 88

/** Which slots are present: the edge padding follows them (a selected check counts as leading). */
export interface ChipEdgePadding {
  /** The input chip's avatar is mounted (it takes precedence over `icon`, and its edge is 4dp). */
  avatar: boolean
  leading: boolean
  trailing: boolean
  /** A separate remove action: its own target sits in the trailing padding. */
  twoActions: boolean
  iconSize: number
  /** The space between the label and the remove glyph; the baseline `PADDING_BETWEEN` when omitted. */
  gap?: number
}

/** The content row's left/right padding from the slots present. */
export function chipEdgePadding(p: ChipEdgePadding): { left: number, right: number } {
  return {
    left: p.avatar
      ? PADDING_EDGE_WITH_AVATAR
      : p.leading
        ? PADDING_EDGE_WITH_ELEMENT
        : PADDING_EDGE,
    right: p.twoActions
      ? PADDING_EDGE_WITH_ELEMENT + p.iconSize + (p.gap ?? PADDING_BETWEEN)
      : p.trailing
        ? PADDING_EDGE_WITH_ELEMENT
        : PADDING_EDGE,
  }
}

/** The drawn container: the press host itself, so its state layers fill the chip. */
export interface ChipContainerFrameInput {
  /** `container.height` of the set. */
  height: number
  /** `shape().radius`, which the shape motion springs. */
  radius: number
  /** `outlined.outline.width`. */
  outlineWidth: number
  /** `outline.color`; undefined = no border. */
  outlineColor: AnimatedColor | undefined
  /** `container.color`; undefined = transparent. */
  container: string | undefined
  /** `container.elevation.boxShadow`. */
  shadow: string | undefined
  paddingLeft: number
  paddingRight: number
  /** The minimum container width; omitted = no minimum. */
  minWidth?: number
  /** The space between the row's elements; the baseline `PADDING_BETWEEN` when omitted. */
  gap?: number
}

export function chipContainerFrame(input: ChipContainerFrameInput): ViewStyle {
  return {
    height: input.height,
    paddingLeft: input.paddingLeft,
    paddingRight: input.paddingRight,
    ...(input.minWidth !== undefined
      ? { minWidth: input.minWidth }
      : {}),
    borderRadius: input.radius,
    borderWidth: input.outlineColor
      ? input.outlineWidth
      : 0,
    borderColor: input.outlineColor,
    backgroundColor: input.container,
    boxShadow: input.shadow,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: input.gap ?? PADDING_BETWEEN,
    alignSelf: 'flex-start',
  }
}

/**
 * The face the pressed ink draws in: the container's box, clipped to its rounded frame and taking no
 * pointer. An overlay, so the host's own box (padding, border, content) is untouched; the host
 * itself must not clip, or a web `hitSlop` (a child of the view on that backend) is cut with it.
 */
export function chipInkFace(radius: number): ViewStyle {
  return {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: radius,
    overflow: 'hidden',
    pointerEvents: 'none',
  }
}

/** The ink's shaped clip, inside a host that must not clip itself (the delete action's). */
export function chipInkClip(radius: number): ViewStyle {
  return {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: radius,
    overflow: 'hidden',
    pointerEvents: 'none',
  }
}

/**
 * The separate remove action's box: the glyph itself, its 48dp target grown by `hitSlop`. No clip
 * here: the action's own `hitSlop` would be cut with it (its ink draws in `chipInkClip`).
 */
export function chipDeleteActionBox(p: {
  containerHeight: number
  iconSize: number
}): ViewStyle {
  const glyph = p.iconSize
  return {
    position: 'absolute',
    top: (p.containerHeight - glyph) / 2,
    right: PADDING_EDGE_WITH_ELEMENT,
    width: glyph,
    height: glyph,
    borderRadius: glyph / 2,
    alignItems: 'center',
    justifyContent: 'center',
  }
}

/** A trailing / remove glyph's slot: the icon's square, centered. */
export function chipGlyphBox(iconSize: number): ViewStyle {
  return {
    width: iconSize,
    height: iconSize,
    borderRadius: iconSize / 2,
    alignItems: 'center',
    justifyContent: 'center',
  }
}
