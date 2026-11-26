/**
 * Chip's pure placement math: the hub's edge paddings, the 48dp hit-target outset, the web hit box,
 * the inset visual face and the delete slot's boxes. Numbers in, style objects out.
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

import { hitSlopForTarget } from '../../foundation/style'

/** The hub Measurements-table paddings (not token rows). */
export const PADDING_EDGE = 16
export const PADDING_EDGE_WITH_ELEMENT = 8
/** The hub's input-chip "Left padding for avatar 4dp". */
export const PADDING_EDGE_WITH_AVATAR = 4
export const PADDING_BETWEEN = 8
/** The hub Input-chip row: "Target size for close icon: Min 48dp". */
export const DELETE_TARGET = 48

/** Which slots are present: the edge padding follows them (a selected check counts as leading). */
export interface ChipEdgePadding {
  /** The input chip's avatar is mounted (it takes precedence over `icon`, and its edge is 4dp). */
  avatar: boolean
  leading: boolean
  trailing: boolean
  /** A separate remove action: its own target sits in the trailing padding. */
  twoActions: boolean
  iconSize: number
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
      ? PADDING_EDGE_WITH_ELEMENT + p.iconSize + PADDING_BETWEEN
      : p.trailing
        ? PADDING_EDGE_WITH_ELEMENT
        : PADDING_EDGE,
  }
}

/**
 * Web grows the border box to the 48dp target (`elementFromPoint` ignores hitSlop); the outset is
 * the slop a native chip already applies.
 */
export function chipWebOutset(containerHeight: number): number {
  return hitSlopForTarget(containerHeight, containerHeight) ?? 0
}

/** The remove glyph's extra hit box on web (18dp icon → 48dp target). */
export function chipDeleteOutset(iconSize: number): number {
  return (DELETE_TARGET - iconSize) / 2
}

/** The web root's border box: the 48dp target around the visual chip. */
export function chipHitBox(p: {
  height: number
  outset: number
  paddingLeft: number
  paddingRight: number
}): ViewStyle {
  const o = p.outset
  return {
    // Border box is the 48dp target; negative margins keep the margin box on the visual chip.
    height: p.height + o * 2,
    marginTop: -o,
    marginRight: -o,
    marginBottom: -o,
    marginLeft: -o,
    paddingTop: o,
    paddingBottom: o,
    paddingLeft: p.paddingLeft + o,
    paddingRight: p.paddingRight + o,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    columnGap: PADDING_BETWEEN,
    alignSelf: 'flex-start' as const,
    position: 'relative' as const,
    // The spec ring is drawn on the visual face, not this hit box.
    outlineStyle: 'none' as const,
  }
}

/** The visual face's frame inside the web hit box (and the projected focus ring's). */
export function chipInsetFrame(outset: number, radius: number): ViewStyle {
  return {
    position: 'absolute',
    top: outset,
    right: outset,
    bottom: outset,
    left: outset,
    borderRadius: radius,
  }
}

/** The separate remove action's box: the 48dp target on web, the glyph itself on native. */
export function chipDeleteActionBox(p: {
  web: boolean
  containerHeight: number
  iconSize: number
  outset: number
}): ViewStyle {
  const glyph = p.iconSize
  if (p.web) {
    return {
      position: 'absolute',
      top: (p.containerHeight - glyph) / 2 - p.outset,
      right: PADDING_EDGE_WITH_ELEMENT - p.outset,
      width: DELETE_TARGET,
      height: DELETE_TARGET,
      alignItems: 'center',
      justifyContent: 'center',
    }
  }
  return {
    position: 'absolute',
    top: (p.containerHeight - glyph) / 2,
    right: PADDING_EDGE_WITH_ELEMENT,
    width: glyph,
    height: glyph,
    borderRadius: glyph / 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  }
}

/** The web remove action's inner face: the glyph's round clipping frame. */
export function chipDeleteInnerBox(iconSize: number): ViewStyle {
  return {
    width: iconSize,
    height: iconSize,
    borderRadius: iconSize / 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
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
