/**
 * Component tokens for the scroll field.
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/ScrollField.kt
 */

import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'

export const SCROLL_FIELD_TOKEN_NAME = 'scrollField'

export interface ScrollFieldTokenContract {
  readonly container: {
    readonly color: StaticColor
    readonly height: number
    readonly shape: CornerToken
  }
  readonly item: { readonly height: number }
  readonly content: { readonly color: AnimatedColor }
  readonly selectedContent: { readonly color: AnimatedColor }
  readonly disabled: {
    readonly container: { readonly color: StaticColor }
    readonly content: { readonly color: StaticColor }
    readonly selectedContent: { readonly color: StaticColor }
    readonly alpha: number
  }
}

export const SCROLL_FIELD_TOKENS: ComponentDefaults<ScrollFieldTokenContract> = {
  container: {
    color: md => md.sys.color.surfaceContainerLowest,
    height: 120,
    shape: 'large',
  },
  item: { height: 52 },
  content: {
    color: md => md.sys.color.outline,
  },
  selectedContent: {
    color: md => md.sys.color.onSurface,
  },
  disabled: {
    container: {
      color: md => md.sys.color.surfaceContainerLowest,
    },
    content: {
      color: md => md.sys.color.onSurface,
    },
    // NOTE: keep the equal default colors separately overridable, as in ScrollFieldColors.
    selectedContent: {
      color: md => md.sys.color.onSurface,
    },
    alpha: 0.38,
  },
}
