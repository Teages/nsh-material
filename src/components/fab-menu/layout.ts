/**
 * The FAB menu's pure style construction: the anchor's box and surface, the row's box, the row's
 * hover/focus paint, and the web anchor's and the scroll wrapper's boxes. Values in, styles out.
 *
 * References:
 * - .agents/skills/material-design/references/components/fab-menu/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButtonMenu.kt
 */

import type { ViewStyle } from 'nsh'
import type { SpringSpec } from '../../foundation/token/keys'
import type { BaseTheme } from '../../foundation/token/material-theme'
import { noTransitionWhenReduced } from '../../foundation/motion'
import { springTransition } from '../../foundation/style'

/** NOTE: no fab-menu `focus.indicator` row exists; the ring reads the sys rows. */
// FIXME(nsh): a row ringed near the panel edge flips to the inset ring ONLY in an
// overflowing column. The engine's focus_ring.rs (:91-138) judges per clipping
// ancestor against the ancestor frame, requiring the ring's outer edge
// (outlineWidth + outlineOffset, default 3 + 2 = 5dp) to clear the boundary by
// >= 4.5dp (TOLERANCE 0.5) and never reading padding. A menu that fits renders its
// rows directly under the Overlay with no clipping ancestor, so both the outer
// focus rings and the hover/focus elevation shadows paint intact. An overflowing
// menu mounts the Scroll (0 inset on all sides) inside the `overflow: hidden`
// wrapper below, and the first and last rows flip inward there. The M3 fab-menu
// states spec (specs.md:268) draws the outward ring, and the menu shares the FAB's
// trailing edge anchor (specs.md:293-295); no padding is added here so that
// alignment stays true. Keep `outerOffset()`: once the engine is fixed the outward
// ring returns on its own.
export function fabMenuFocusRing(md: BaseTheme): ViewStyle {
  const thickness = md.sys.state.focusIndicator.thickness()
  const offset = md.sys.state.focusIndicator.outerOffset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: md.sys.color.secondary(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/** The theme's easing curve, as the transition props take it. */
export type FabMenuTransitionCurve = NonNullable<ViewStyle['transitionTimingFunction']>

/** The surface transition both surfaces ride: `fastEffects` on the theme's standard curve. */
export interface FabMenuSurfaceTransition {
  spring: SpringSpec
  standard: FabMenuTransitionCurve
}

/** An elevation row's resolved box shadow as a style channel (`null` = no shadow). */
export function fabMenuShadowStyle(shadow: string | null): { boxShadow?: string } {
  return shadow === null
    ? {}
    : { boxShadow: shadow }
}

/** Everything the anchor's container takes from the current form and the live state. */
export interface FabMenuAnchorStyleInput extends FabMenuSurfaceTransition {
  /** `container.height` of the open close-button row or the closed size row. */
  height: number
  /** `container.width`; `null` = the labeled closed form hugs its content. */
  width: number | null
  /** `leadingSpace`; `null` for the close button and the icon-only closed form. */
  paddingLeft: number | null
  /** `trailingSpace`; `null` for the close button and the icon-only closed form. */
  paddingRight: number | null
  /** `iconLabelSpace`; `null` while the label is not in the row. */
  columnGap: number | null
  /** The current form's corner radius, resolved against its height. */
  corner: number
  /** `container.color` of the current form's set. */
  background: string
  /** The current form's resting elevation, re-tinted (`./anchor-colors`' `fabMenuAnchorShadow`). */
  shadow: { boxShadow?: string }
}

export function fabMenuAnchorStyle(input: FabMenuAnchorStyleInput): ViewStyle {
  return {
    height: input.height,
    width: input.width ?? undefined,
    paddingLeft: input.paddingLeft ?? undefined,
    paddingRight: input.paddingRight ?? undefined,
    columnGap: input.columnGap ?? undefined,
    borderRadius: input.corner,
    backgroundColor: input.background,
    ...input.shadow,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    // The transform approximates the official FastSpatial progress spring.
    transitionProperty: 'backgroundColor, boxShadow, borderRadius',
    ...springTransition(input.spring, input.standard),
    ...noTransitionWhenReduced(),
    // NOTE: no `overflow: hidden` here — a host that clips cuts its own web
    // `hitSlop`; the ink draws in `fabMenuAnchorInkClip`'s overlay instead.
  }
}

/**
 * The anchor's ink overlay clip: fills the face and follows its corner radius on the same spring.
 * The host itself must not clip, or a web `hitSlop` (a child of the view on that backend) is cut
 * with it.
 */
export function fabMenuAnchorInkClip(input: { corner: number } & FabMenuSurfaceTransition): ViewStyle {
  return {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: input.corner,
    transitionProperty: 'borderRadius',
    ...springTransition(input.spring, input.standard),
    ...noTransitionWhenReduced(),
    overflow: 'hidden',
    pointerEvents: 'none',
  }
}

/** Everything one menu row takes from the item row and the live state. */
export interface FabMenuItemStyleInput extends FabMenuSurfaceTransition {
  /** `container.height`. */
  height: number
  /** androidx's `FabMenuItemMinWidth` floor (the hub publishes none). */
  minWidth: number
  /** `leadingSpace`. */
  paddingLeft: number
  /** `trailingSpace`. */
  paddingRight: number
  /** `iconLabelSpace`. */
  columnGap: number
  /** The row's corner radius, resolved against its height. */
  corner: number
  /** `container.color` of the current set. */
  background: string
  /** The row's resting elevation, re-tinted (`./colors`' `fabMenuRowShadow`). */
  shadow: { boxShadow?: string }
}

export function fabMenuItemStyle(input: FabMenuItemStyleInput): ViewStyle {
  return {
    height: input.height,
    minWidth: input.minWidth,
    paddingLeft: input.paddingLeft,
    paddingRight: input.paddingRight,
    columnGap: input.columnGap,
    borderRadius: input.corner,
    backgroundColor: input.background,
    ...input.shadow,
    flexDirection: 'row',
    alignItems: 'center',
    transitionProperty: 'backgroundColor, boxShadow',
    ...springTransition(input.spring, input.standard),
    // Clips this row's ink to its own rounded frame.
    overflow: 'hidden',
  }
}

/** A row's hover/focus fill over its opaque container, with the interaction row's elevation. */
export function fabMenuRowPaint(
  background: string,
  shadow: { boxShadow?: string },
): ViewStyle {
  return {
    backgroundColor: background,
    ...shadow,
  }
}

/** The web menu's overlay anchor: the panel's width, the FAB's trailing edge, no hits. */
export function fabMenuWebAnchorStyle(input: { width: number, height: number }): ViewStyle {
  return {
    position: 'absolute',
    end: 0,
    top: 0,
    width: input.width,
    height: input.height,
    pointerEvents: 'none',
  }
}

/** The column's clipping wrapper: the rows scroll when the window cannot hold them. */
export function fabMenuScrollWrapperStyle(cap: number): ViewStyle {
  return {
    maxHeight: cap,
    // The wrapper clips; the Scroll inside shrinks to the cap and scrolls.
    overflow: 'hidden',
    flexDirection: 'column',
    alignItems: 'stretch',
  }
}
