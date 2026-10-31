/**
 * The Scroll Field's component tokens (md.comp.scroll-field.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("outline")` → `sys.color.outline`, resolved in the scope that
 * reads the field). The public value contract (`ScrollFieldTokenContract`) is
 * declared before the defaults and every leaf is checked against it.
 * Height (120dp), item slot (52dp), shape
 * (ShapeDefaults.Large), typography and the behavior notes stay in
 * ./tokens.json; the color table is not in the JSON any more.
 *
 * ## Where the rows come from
 *
 * m3.material.io has NO scroll-field page (catalog-only), so the only
 * specification is androidx material3 `ScrollField.kt` /
 * `ScrollFieldDefaults` (2026). No hub rows exist to invent; the androidx
 * rows are transcribed verbatim:
 *
 * - **defaultScrollFieldColors**: container `surfaceContainerLowest`, content
 *   `outline`, selected content `onSurface`.
 * - **disabled**: the content rows are `onSurface` at
 *   `ScrollFieldDefaults.DisabledAlpha` = 0.38 (for both the unselected and
 *   the selected row); the container is `surfaceContainerLowest` at the same
 *   alpha. The alpha stays a literal leaf so a theme can retune it; the
 *   disabled colors are composed from it in ./scroll-field (the
 *   bottom-sheet scrim.color/opacity precedent) rather than frozen as three
 *   derived strings.
 * - `disabledContent` is its OWN role reference (`onSurface`) instead of
 *   reusing `selectedContent`: the two androidx rows happen to meet at
 *   on-surface today, but they are separate token rows and a theme may move
 *   one without moving the other.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.scroll-field.colors.{container,content,selectedContent,
 *                                  disabledContent,disabledAlpha}
 *
 * Leaf contracts (declared in `ScrollFieldTokenContract` below):
 * `content`/`selectedContent` are `AnimatedColor` — their
 * every consumer is the row Texts' `color`, which nsh animates, so a theme
 * may override them with an `AnimatedNode`. `container`/`disabledContent`
 * stay `StaticColor`: the disabled rows are composed from them through
 * `withAlpha` in the renderer (the alpha stays its own leaf — the
 * bottom-sheet scrim precedent), so the same leaves feed a static
 * composition. The public `*Color` props all land directly in animatable
 * slots and are typed `AnimatedColor` there.
 */

import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenTree,
  StaticColor,
} from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import type { RoleName } from "../../foundation/theme";

/** A STATIC reference to a system color role. Returning the NODE (not its
 * value) is what keeps the token a live reference instead of a copied
 * string. STATIC: the disabled rows compose these through `withAlpha`. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<string> {
  return (md) => md.sys.color[role];
}

/** A reference whose every consumer is the row Text's `color` — the node
 * passes through unchanged (`AnimatedColor`). */
function animatedColor(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/**
 * The Scroll Field's PUBLIC value contract, declared BEFORE the defaults.
 *
 * `content`/`selectedContent` land only in the row Texts' `color`
 * (`AnimatedColor`). `container`/`disabledContent` feed the `withAlpha`
 * disabled compositions, so they stay `StaticColor`; `disabledAlpha` is the
 * literal 0.38.
 */
export interface ScrollFieldTokenContract {
  colors: {
    container: StaticColor;
    content: AnimatedColor;
    selectedContent: AnimatedColor;
    disabledContent: StaticColor;
    disabledAlpha: number;
  };
}

/** `md.comp.scroll-field.*` — the generic wheel's token definitions, checked
 * against the contract above. */
export const SCROLL_FIELD_TOKENS: ComponentDefaults<ScrollFieldTokenContract> = {
  colors: {
    // ScrollFieldDefaults.defaultScrollFieldColors.containerColor.
    container: color("surfaceContainerLowest"),
    // defaultScrollFieldColors.contentColor.
    content: animatedColor("outline"),
    // defaultScrollFieldColors.selectedContentColor.
    selectedContent: animatedColor("onSurface"),
    // The disabled content rows (unselected AND selected) resolve on-surface
    // at DisabledAlpha — kept as its own reference, not `selectedContent`.
    disabledContent: color("onSurface"),
    // ScrollFieldDefaults.DisabledAlpha = 0.38f.
    disabledAlpha: 0.38,
  },
};

/** The Scroll Field token tree's type (what ./scroll-field's color resolver
 * reads) — from the declared contract, never inferred from the defaults'
 * narrow expressions. */
export type ScrollFieldTokenTree = ComponentTokenTree<ScrollFieldTokenContract>;
