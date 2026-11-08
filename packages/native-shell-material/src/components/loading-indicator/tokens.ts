/**
 * The Loading Indicator's component tokens (`md.comp.loading-indicator.*`):
 * the container footprint and the active indicator's size and color.
 *
 * References:
 * - .agents/skills/material-design/references/components/loading-indicator/
 *   {specs,guidelines}.md
 * - .agents/skills/material-3/references/androidx-material3/LoadingIndicator.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   LoadingIndicatorTokens.kt
 *
 * Override paths:
 *
 *   md.comp.loadingIndicator.activeIndicator.{color,size}
 *   md.comp.loadingIndicator.container.{height,width,shape}
 *   md.comp.loadingIndicator.contained.container.color
 */

import type {
  AnimatedColor,
  ComponentDefaults,
} from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'

/** A shape row: `md.sys.shape.corner.*`, including the `full` alias. */
export type LoadingIndicatorCorner = CornerToken | 'full'

/**
 * The loading indicator's PUBLIC value contract.
 *
 * The colors land in slots nsh can animate (CanvasPaint + View
 * backgroundColor), so they are `AnimatedColor`; the geometry rows are plain
 * numbers / corner tokens.
 */
export interface LoadingIndicatorTokenContract {
  activeIndicator: {
    color: AnimatedColor
    size: number
  }
  container: {
    height: number
    width: number
    shape: LoadingIndicatorCorner
  }
  contained: {
    container: { color: AnimatedColor }
    activeIndicator: { color: AnimatedColor }
  }
}

/**
 * `md.comp.loading-indicator.*` — the indicator's token definitions, checked
 * against the contract above.
 */
export const LOADING_INDICATOR_TOKENS: ComponentDefaults<LoadingIndicatorTokenContract> = {
  activeIndicator: {
    color: md => md.sys.color.primary,
    size: 38,
  },
  container: {
    height: 48,
    width: 48,
    shape: 'full',
  },
  contained: {
    container: {
      color: md => md.sys.color.primaryContainer,
    },
    activeIndicator: {
      color: md => md.sys.color.onPrimaryContainer,
    },
  },
}
