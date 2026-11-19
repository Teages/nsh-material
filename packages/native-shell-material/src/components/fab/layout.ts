/**
 * The FAB family's pure placement math: the drawn face's box and paint, the web hit host's box and
 * the canvas-drawn root's box.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/specs.md
 * - .agents/skills/material-design/references/components/extended-fab/specs.md
 * - .agents/skills/material-3/references/androidx-material3/FloatingActionButton.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Fab,ExtendedFab}*Tokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { SpringSpec } from '../../foundation/token/keys'
import type { FabHostFrame } from './geometry'
import { noTransitionWhenReduced } from '../../foundation/motion'
import { springTransition } from '../../foundation/style'

/** The theme's easing curve, as the transition props take it. */
export type FabTransitionCurve = NonNullable<ViewStyle['transitionTimingFunction']>

/** The surface transition both containers ride: `fastEffects` on the theme's standard curve. */
export interface FabSurfaceTransition {
  spring: SpringSpec
  standard: FabTransitionCurve
}

/** Everything the drawn face takes from the size row, the live state and the caller. */
export interface FabFaceStyleInput extends FabSurfaceTransition {
  /** `container.height` of the size row. */
  height: number
  /** `container.width`; `null` = the labeled form hugs its content. */
  width: number | null
  /** `leadingSpace`; `null` for the icon-only sets. */
  leadingSpace: number | null
  /** `trailingSpace`; `null` for the icon-only sets. */
  trailingSpace: number | null
  /** The row's corner radius, resolved against the height. */
  corner: number
  /** `container.color`. */
  background: string
  /** `container.elevation`, re-tinted with `container.shadowColor` (`./colors`' `rowShadow`). */
  shadow: { boxShadow?: string }
  /** The label is in the row. */
  startAligned: boolean
  /** `iconLabelSpace`; `null` for the icon-only sets. */
  iconLabelSpace: number | null
}

export function fabFaceStyle(input: FabFaceStyleInput): ViewStyle {
  return {
    height: input.height,
    width: input.width ?? undefined,
    paddingLeft: input.leadingSpace ?? undefined,
    paddingRight: input.trailingSpace ?? undefined,
    borderRadius: input.corner,
    backgroundColor: input.background,
    ...input.shadow,
    flexDirection: 'row',
    alignItems: 'center',
    // While the label is in the row, start-aligned padding keeps the icon put.
    justifyContent: input.startAligned
      ? 'flex-start'
      : 'center',
    columnGap: input.iconLabelSpace ?? undefined,
    transitionProperty: 'backgroundColor, boxShadow, borderRadius',
    ...springTransition(input.spring, input.standard),
    ...noTransitionWhenReduced(),
    overflow: 'hidden',
  }
}

/**
 * Web paints hover/focus/press from these signals: the hit host is the 48dp
 * target and stays transparent, so a host style would fill the wrong box.
 */
export function fabWebPaint(input: {
  disabled: boolean
  /** `disabledContainer` — the 12% composite. */
  disabledContainer: string
  /** The hover/focus composite (`./colors`' `layerBackground`), undefined at rest. */
  background: string | undefined
  /** The interaction row's channel (`./colors`' `rowShadow`). */
  shadow: { boxShadow?: string }
  /** The set's keyboard ring; `{}` while the sys thickness/offset rows are null. */
  ring: ViewStyle
}): ViewStyle {
  if (input.disabled) {
    return {
      backgroundColor: input.disabledContainer,
      boxShadow: 'none',
    }
  }
  return {
    ...(input.background != null
      ? { backgroundColor: input.background }
      : {}),
    ...input.shadow,
    // The ring follows the visual face, not the transparent hit host: a
    // projected frame cannot carry `focusVisibleStyle`.
    ...input.ring,
  }
}

/** The web host box: the 48dp target's frame, its margins and the centred face. */
export function fabHostStyle(frame: FabHostFrame): ViewStyle {
  return {
    width: frame.width,
    height: frame.height,
    marginTop: frame.marginTop,
    marginRight: frame.marginRight,
    marginBottom: frame.marginBottom,
    marginLeft: frame.marginLeft,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  }
}

/** Everything the canvas-drawn root takes from the regular row and the live state. */
export interface FabCanvasFaceStyleInput extends FabSurfaceTransition {
  /** `container.height`. */
  height: number
  /** `container.width`. */
  width: number
  /** The resting silhouette's radius (a circle: half the height). */
  corner: number
  /** `container.color`, or `transparent` while the cookie's bites must not be painted. */
  background: string
  /** `container.elevation`, re-tinted with `container.shadowColor` (`./colors`' `rowShadow`). */
  shadow: { boxShadow?: string }
}

export function fabCanvasFaceStyle(input: FabCanvasFaceStyleInput): ViewStyle {
  return {
    height: input.height,
    width: input.width,
    // The resting silhouette is a circle, and the shadow follows that box.
    borderRadius: input.corner,
    backgroundColor: input.background,
    ...input.shadow,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    transitionProperty: 'backgroundColor, boxShadow',
    ...springTransition(input.spring, input.standard),
    ...noTransitionWhenReduced(),
  }
}
