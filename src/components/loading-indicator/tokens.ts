/**
 * `md.comp.loadingIndicator.*`: the container footprint and the active
 * indicator's size and colour.
 *
 * References:
 * - .agents/skills/material-design/references/components/loading-indicator/
 *   {specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/LoadingIndicator.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   LoadingIndicatorTokens.kt
 */

import type {
  AnimatedColor,
  ComponentDefaults,
} from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'

/** A shape row: `md.sys.shape.corner.*`, including the `full` alias. */
export type LoadingIndicatorCorner = CornerToken | 'full'

/**
 * The loading indicator's public value contract.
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
