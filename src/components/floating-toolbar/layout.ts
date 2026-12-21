/**
 * The floating toolbar's pure placement math: the 48dp action cell, the pill's padded box, the
 * group wrapper, the caller slots and the scroll run. Numbers in, style objects out.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingToolbar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/FloatingToolbarTokens.kt
 */

import type { ViewStyle } from 'nsh'
import { floatingToolbarMainEndPad } from './geometry'

/** The hub ships one toolbar spec, so the ring helper lives with the docked set's box math. */
export { toolbarFocusRing } from '../docked-toolbar/layout'

/** androidx FloatingToolbarDefaults.ContentPadding: 8 on all four sides. */
export const CONTENT_PADDING = 8
/** 24dp icons in 48dp cells (androidx ContentPadding kdoc). */
export const ITEM_ICON_SIZE = 24
export const ITEM_CELL = 48
/** Expanded labeled metrics: hub-silent, 8dp side padding + 8dp icon-label gap. */
const EXPANDED_PADDING = 8
const EXPANDED_ICON_LABEL_SPACE = 8
/** Vertical expanded: the label sits under the icon at the container's gap. */
const EXPANDED_STACK_SPACE = 4

/**
 * One action cell: the 48dp cell is a minimum on both axes (androidx
 * `widthIn(min = ContainerSize)`), so a vertical label grows the width instead
 * of being clipped to a 48dp circle; the label grows the main axis.
 */
export function floatingToolbarItemBox(input: {
  horizontal: boolean
  /** The label is in the tree (expanded or collapsing), so the cell reserves its padding. */
  labeled: boolean
}): ViewStyle {
  const { horizontal, labeled } = input
  return {
    height: horizontal
      ? ITEM_CELL
      : undefined,
    minHeight: ITEM_CELL,
    minWidth: ITEM_CELL,
    // Horizontal 8dp inline padding; vertical labeled cells need it too so the
    // text clears the 24dp corners on a wider-than-48 cell.
    paddingLeft: labeled
      ? EXPANDED_PADDING
      : 0,
    paddingRight: labeled
      ? EXPANDED_PADDING
      : 0,
    columnGap: horizontal && labeled
      ? EXPANDED_ICON_LABEL_SPACE
      : 0,
    rowGap: !horizontal && labeled
      ? EXPANDED_STACK_SPACE
      : 0,
    flexDirection: horizontal
      ? 'row'
      : 'column',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    // corner-full cell: floating toolbars avoid square icon buttons.
    borderRadius: ITEM_CELL / 2,
    // No `overflow: hidden` here: a vertical labeled cell grows past 48dp and
    // the pill capsule clips the morph at its own radius. The ink and hover
    // layers carry their own shaped clip instead.
  }
}

/** The hover state layer as a child box (its own ink, so the fill's transition never eases it in). */
export function floatingToolbarHoverLayer(backgroundColor: string): ViewStyle {
  return {
    pointerEvents: 'none',
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor,
    borderRadius: ITEM_CELL / 2,
  }
}

/** The ink's shaped clip, inside a cell that must not clip its changing content box. */
export function floatingToolbarInkClip(): ViewStyle {
  return {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: ITEM_CELL / 2,
    overflow: 'hidden',
    pointerEvents: 'none',
  }
}

/**
 * The pill's own box: the cross-axis cap, the token end spaces (lengthened on the
 * scroll run) and the main-axis overflow cap.
 */
export function floatingToolbarPillBox(input: {
  horizontal: boolean
  /** Any mode but `"none"` caps the main axis at the host's run. */
  capped: boolean
  /** `overflow: "scroll"` and not collapsed: the end pads clear the full-round cap. */
  scroll: boolean
  maxSize: number | undefined
  cross: number
  radius: number
  leadingSpace: number
  trailingSpace: number
  betweenSpace: number
}): ViewStyle {
  const { horizontal, capped, scroll, maxSize, cross, radius } = input
  const endPad = (base: number) => floatingToolbarMainEndPad({
    base,
    scroll,
    cross,
    cell: ITEM_CELL,
  })
  return {
    height: horizontal
      ? cross
      : undefined,
    // androidx `.widthIn(min = ContainerSize)`: a vertical label can grow the
    // capsule's width past the 64dp cross minimum.
    minWidth: horizontal
      ? undefined
      : cross,
    // Overflow/scroll modes cap the main axis at the host's run (or 100% of the
    // parent when no `maxSize` is given).
    maxWidth: horizontal
      ? capped
        ? maxSize ?? '100%'
        : undefined
      : undefined,
    maxHeight: !horizontal
      ? capped
        ? maxSize ?? '100%'
        : undefined
      : undefined,
    // container.leading/trailing-space + androidx's ContentPadding; scroll mode
    // lengthens the main-axis ends so a peeking icon clears the cap.
    paddingTop: horizontal
      ? CONTENT_PADDING
      : endPad(CONTENT_PADDING),
    paddingBottom: horizontal
      ? CONTENT_PADDING
      : endPad(CONTENT_PADDING),
    paddingLeft: horizontal
      ? endPad(input.leadingSpace)
      : input.leadingSpace,
    paddingRight: horizontal
      ? endPad(input.trailingSpace)
      : input.trailingSpace,
    gap: input.betweenSpace,
    flexDirection: horizontal
      ? 'row'
      : 'column',
    // Hug the items (guidelines Resizing/Floating) — no forced `alignSelf`, so
    // a centred parent centres the group while the pill still sizes to content.
    alignItems: horizontal
      ? 'flex-start'
      : 'center',
    borderRadius: radius,
    // Clips the morph to the pill so a growing label cannot paint across its neighbour.
    overflow: 'hidden',
  }
}

/** The group wrapper: the pill and its paired FAB, translated as one on the scroll exit. */
export function floatingToolbarGroupBox(input: {
  horizontal: boolean
  /** The FAB's own between-space, or 0 when the caller passed no FAB. */
  fabGap: number
  hidden: boolean
  hideDistance: number
}): ViewStyle {
  const { horizontal, fabGap, hidden, hideDistance } = input
  return {
    flexDirection: horizontal
      ? 'row'
      : 'column',
    alignItems: 'center',
    gap: fabGap,
    transform: [
      {
        translateX: hidden && !horizontal
          ? hideDistance
          : 0,
        translateY: hidden && horizontal
          ? hideDistance
          : 0,
      },
    ],
    transitionProperty: 'transform',
  }
}

/** A caller slot's wrapper: it keeps its own size and its own Tab stops. */
export function floatingToolbarSlotBox(): ViewStyle {
  return {
    flexShrink: 0,
    justifyContent: 'center',
    alignItems: 'center',
  }
}

/** The paired FAB's wrapper: the element sizes itself, the wrapper only centres it. */
export function floatingToolbarFabBox(): ViewStyle {
  return {
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
  }
}

/** The scroll viewport: it shrinks into the capped main-axis run. */
export function floatingToolbarScrollBox(input: {
  horizontal: boolean
}): ViewStyle {
  return {
    flexShrink: 1,
    maxWidth: input.horizontal
      ? '100%'
      : undefined,
    maxHeight: input.horizontal
      ? undefined
      : '100%',
    minWidth: 0,
    minHeight: 0,
  }
}

/** The scroll content row: the segments at the container's own between-space. */
export function floatingToolbarScrollRowBox(input: {
  horizontal: boolean
  betweenSpace: number
}): ViewStyle {
  return {
    flexDirection: input.horizontal
      ? 'row'
      : 'column',
    gap: input.betweenSpace,
    alignItems: 'flex-start',
  }
}

/** The overflow trigger's anchor wrapper: the menu anchors on the 48dp cell. */
export function floatingToolbarOverflowAnchorBox(): ViewStyle {
  return {
    position: 'relative',
    width: ITEM_CELL,
    height: ITEM_CELL,
  }
}

/** The overflow trigger's cell: the same round 48dp target as an action. */
export function floatingToolbarOverflowCell(container: string): ViewStyle {
  return {
    width: ITEM_CELL,
    height: ITEM_CELL,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    backgroundColor: container,
    borderRadius: ITEM_CELL / 2,
    overflow: 'hidden',
  }
}
