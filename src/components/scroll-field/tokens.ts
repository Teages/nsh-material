/**
 * The Scroll Field's component tokens — registration key `scrollField`,
 * namespace `comp.scrollField.*`.
 *
 * m3.material.io has NO scroll-field page (catalog-only; the AndroidX
 * Material3 source is the only specification), so there is no
 * `md.comp.scroll-field` hub namespace and NO hub row names to invent. The
 * rows below are the androidx `ScrollFieldColors` property names and the
 * `ScrollFieldDefaults` constants transcribed verbatim, camelCased into the
 * token tree:
 *
 *   comp.scrollField.container.{color,height,shape}
 *   comp.scrollField.item.height
 *   comp.scrollField.content.color
 *   comp.scrollField.selectedContent.color
 *   comp.scrollField.disabled.{container.color,content.color,
 *                              selectedContent.color,alpha}
 *
 * Sources: androidx `ScrollField.kt` `ScrollFieldDefaults` (2026) —
 * `ScrollFieldHeight` 120dp, `ItemHeight` 52dp, `shape = ShapeDefaults.Large`;
 * `defaultScrollFieldColors`: container `surfaceContainerLowest`, content
 * `outline`, selected content `onSurface`; the disabled rows are the
 * `DisabledAlpha` 0.38 compositions (the container is
 * `surfaceContainerLowest` at the same alpha, the content and selected
 * content both `onSurface` at it). The disabled colors are separate rows
 * (not aliases): androidx publishes `disabledContainerColor`,
 * `disabledContentColor` and `disabledSelectedContentColor` separately, so a
 * theme may move one without the others. The alpha stays its own literal row
 * so a theme can retune the derivation; the renderer composes the disabled
 * rows with `withAlpha` (the bottom-sheet scrim precedent).
 *
 * No hub-derived provenance exists to record beyond the citation above; the
 * behavior/approximation notes stay in ./token-data.ts.
 */

import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/component-tokens'
import type { CornerToken } from '../../foundation/theme'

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
    // ScrollFieldDefaults.defaultScrollFieldColors.containerColor.
    color: md => md.sys.color.surfaceContainerLowest,
    // ScrollFieldDefaults.ScrollFieldHeight = 120dp.
    height: 120,
    // ScrollFieldDefaults.shape = ShapeDefaults.Large.
    shape: 'large',
  },
  // ScrollFieldDefaults.ItemHeight = 52dp.
  item: { height: 52 },
  // defaultScrollFieldColors.contentColor.
  content: {
    color: md => md.sys.color.outline,
  },
  // defaultScrollFieldColors.selectedContentColor.
  selectedContent: {
    color: md => md.sys.color.onSurface,
  },
  disabled: {
    // disabledContainerColor = surfaceContainerLowest.copy(DisabledAlpha).
    container: {
      color: md => md.sys.color.surfaceContainerLowest,
    },
    // disabledContentColor = onSurface.copy(DisabledAlpha).
    content: {
      color: md => md.sys.color.onSurface,
    },
    // disabledSelectedContentColor = onSurface.copy(DisabledAlpha) — its OWN
    // row, not an alias of disabled.content.
    selectedContent: {
      color: md => md.sys.color.onSurface,
    },
    // DisabledAlpha = 0.38f.
    alpha: 0.38,
  },
}
