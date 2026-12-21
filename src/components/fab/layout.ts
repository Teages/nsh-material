/**
 * The FAB family's pure placement math: the drawn box's paint, the clipped content layer's box and
 * the canvas-drawn root's box.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/specs.md
 * - .agents/skills/material-design/references/components/extended-fab/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Fab,ExtendedFab}*Tokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { SpringSpec } from '../../foundation/token/keys'
import { noTransitionWhenReduced } from '../../foundation/motion'
import { springTransition } from '../../foundation/style'

/** The theme's easing curve, as the transition props take it. */
export type FabTransitionCurve = NonNullable<ViewStyle['transitionTimingFunction']>

/** The surface transition both containers ride: `fastEffects` on the theme's standard curve. */
export interface FabSurfaceTransition {
  spring: SpringSpec
  standard: FabTransitionCurve
}

/** Everything the drawn box takes from the size row and the live state. */
export interface FabBoxStyleInput extends FabSurfaceTransition {
  /** `container.height` of the size row. */
  height: number
  /** `container.width`; `null` = the labeled form hugs its content. */
  width: number | null
  /** The row's corner radius, resolved against the height. */
  corner: number
  /** `container.color`. */
  background: string
  /** `container.elevation`, re-tinted with `container.shadowColor` (`./colors`' `rowShadow`). */
  shadow: { boxShadow?: string }
}

/**
 * The press host: the drawn box itself, so its `hoverStyle`/`activeStyle` fill the silhouette and
 * its `hitSlop` grows the 48dp target. No `overflow` here: a host that clips cuts its own web
 * `hitSlop` with it (the slop is a child of the view on that backend).
 */
export function fabBoxStyle(input: FabBoxStyleInput): ViewStyle {
  return {
    height: input.height,
    width: input.width ?? undefined,
    borderRadius: input.corner,
    backgroundColor: input.background,
    ...input.shadow,
    transitionProperty: 'backgroundColor, boxShadow, borderRadius',
    ...springTransition(input.spring, input.standard),
    ...noTransitionWhenReduced(),
  }
}

/** Everything the clipped content layer takes: the ink's frame, the paddings and the row. */
export interface FabContentStyleInput {
  /** The row's corner radius: the ink and the fading label are cut to the silhouette. */
  corner: number
  /** `leadingSpace`; `null` for the icon-only sets. */
  leadingSpace: number | null
  /** `trailingSpace`; `null` for the icon-only sets. */
  trailingSpace: number | null
  /** The label is in the row. */
  startAligned: boolean
  /** `iconLabelSpace`; `null` for the icon-only sets. */
  iconLabelSpace: number | null
}

/**
 * The clipped layer inside the host, filling it: it holds the ink (which needs a shaped clip) and the
 * label (which overhangs the shrinking box while it fades on collapse). `flexGrow` + `alignSelf`
 * keep it the host's box, so a labeled form still hugs its content.
 */
export function fabContentStyle(input: FabContentStyleInput): ViewStyle {
  return {
    flexGrow: 1,
    alignSelf: 'stretch',
    borderRadius: input.corner,
    paddingLeft: input.leadingSpace ?? undefined,
    paddingRight: input.trailingSpace ?? undefined,
    flexDirection: 'row',
    alignItems: 'center',
    // While the label is in the row, start-aligned padding keeps the icon put.
    justifyContent: input.startAligned
      ? 'flex-start'
      : 'center',
    columnGap: input.iconLabelSpace ?? undefined,
    overflow: 'hidden',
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
}

export function fabCanvasFaceStyle(input: FabCanvasFaceStyleInput): ViewStyle {
  return {
    height: input.height,
    width: input.width,
    // The focus ring still outlines the resting circular box.
    borderRadius: input.corner,
    backgroundColor: input.background,
    // The elevation shadow is drawn by the oversized canvas along the morphed
    // path; a View boxShadow would cast the circular box behind the cookie.
    // It snaps with the interaction state (there is no CSS box-shadow transition).
    boxShadow: 'none',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    transitionProperty: 'backgroundColor',
    ...springTransition(input.spring, input.standard),
    ...noTransitionWhenReduced(),
  }
}
