/**
 * The Scroll Field's component tokens — registration key `scrollField`,
 * namespace `comp.scrollField.*`.
 *
 * References (under .agents/skills/material-3/references/):
 * - androidx-material3/ScrollField.kt
 *
 * m3.material.io has no scroll-field page, so there is no
 * `md.comp.scroll-field` hub namespace: the rows are the androidx
 * `ScrollFieldColors` property names and the `ScrollFieldDefaults` constants,
 * camelCased into the token tree. The disabled colors are separate rows (not
 * aliases) and the alpha stays its own literal, so a theme may retune one
 * without the others; the renderer composes them with `withAlpha`.
 *
 * Override paths:
 *
 *   comp.scrollField.container.{color,height,shape}
 *   comp.scrollField.item.height
 *   comp.scrollField.content.color
 *   comp.scrollField.selectedContent.color
 *   comp.scrollField.disabled.{container.color,content.color,
 *                              selectedContent.color,alpha}
 */

import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'

/** The registration key / override address (`comp.scrollField.*`). */
export const SCROLL_FIELD_TOKEN_NAME = 'scrollField'

/**
 * The Scroll Field's PUBLIC value contract, declared BEFORE the defaults.
 *
 * `content`/`selectedContent` land only in the row Texts' `color`
 * (`AnimatedColor`). `container`/`disabled.*.color` feed the `withAlpha`
 * disabled compositions, so they stay `StaticColor`; `disabled.alpha` is the
 * androidx 0.38 literal.
 */
export interface ScrollFieldTokenContract {
  readonly container: {
    /** Static: the wheel fill AND the `withAlpha` disabled composition. */
    readonly color: StaticColor
    readonly height: number
    /** The androidx `ShapeDefaults.Large` corner token. */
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

/**
 * `comp.scrollField.*` — the generic wheel's token definitions, checked
 * against the contract above.
 */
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
    // Its OWN row, not an alias of disabled.content.
    selectedContent: {
      color: md => md.sys.color.onSurface,
    },
    alpha: 0.38,
  },
}
