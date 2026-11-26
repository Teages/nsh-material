/**
 * LoadingIndicator's reactive read model: the clamped footprint edges, androidx's active-indicator
 * scale and the active indicator's paint. Every member is a closure over the SAME props object and
 * the token tree — the component body runs once, so a style expression or a canvas draw is where a
 * read becomes a dependency. Placement math stays out: the layers call `./geometry` with these
 * reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/loading-indicator/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/LoadingIndicator.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   LoadingIndicatorTokens.kt
 */

import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { LoadingIndicatorTokenContract } from './tokens'

import { clampFootprint } from './geometry'

/** The props the model reads: `size` sizes the footprint, `color` overrides the active indicator. */
export interface LoadingIndicatorModelProps {
  size?: number
  color?: AnimatedColor
}

export function createLoadingIndicatorModel(
  props: LoadingIndicatorModelProps,
  tokens: ComponentTokenTree<LoadingIndicatorTokenContract>,
) {
  // nsh looks a context up once: the caller binds `tokens` in the component body, so the model
  // takes it as an argument rather than looking anything up itself.
  // Closures, so a later `size`/token change resizes the canvas.
  const width = () => clampFootprint(props.size ?? tokens.container.width())
  const height = () => clampFootprint(props.size ?? tokens.container.height())
  // androidx ActiveIndicatorScale = indicator size / min(container w, h) = 38/48.
  const indicatorScale = () =>
    tokens.activeIndicator.size()
    / Math.min(tokens.container.width(), tokens.container.height())
  const color = () => props.color ?? tokens.activeIndicator.color()

  return { width, height, indicatorScale, color }
}
