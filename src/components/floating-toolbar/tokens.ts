/**
 * The FloatingToolbar family's component tokens (md.comp.floating-toolbar.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("secondaryContainer")` → `sys.color.secondaryContainer`,
 * resolved in the scope that reads the toolbar) or an explicit DERIVATION
 * (`layer("onSurface", 0.38)` → the disabled content). Geometry (64dp
 * cross-size, 8dp content padding, 4dp between-space, the 48dp corner-full
 * items, the expanded label metrics), elevation, motion, overflow behavior and
 * the notExposed sets stay in ./tokens.json; the applied
 * color tables are not in the JSON any more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the hub `components/toolbars/` snapshot (2026-05-18:
 * `md.comp.toolbar.floating` + the `md.comp.toolbar.standard` color set),
 * cross-checked against androidx material3 `FloatingToolbar.kt` +
 * `FloatingToolbarDefaults` + `tokens/FloatingToolbarTokens.kt` (v12_0_0). The
 * hub wins on conflicts; the hub-vs-androidx deltas recorded in the old JSON's
 * color columns are kept here:
 *
 * - **container**: `surface-container` — the container color row lives in the
 *   STANDARD set, not the floating set (the floating set's own color rows are
 *   deprecated: "moving to the color token set"). legacyDelta: the pre-rebuild
 *   `md-surface-container-high` is replaced by `surface-container`.
 * - **unselected**: container `surface-container` (the same role as the toolbar
 *   fill, so the pill merges with the bar), content and state layer
 *   `on-surface-variant`. legacyDelta: the pre-rebuild state layers tinted
 *   `md-on-surface`; the standard set pins `on-surface-variant` — applied.
 * - **selected**: container `secondary-container`, content and state layer
 *   `on-secondary-container` (the standard set's selected hovered/focused/
 *   pressed state-layer rows all read the content color).
 * - **disabled**: content `on-surface` @0.38 (the standard set's
 *   disabled.icon/label-text rows). There is NO disabled container row — the
 *   item keeps its per-state fill at full opacity (the androidx
 *   `DisabledActiveContainerColor = SelectedContainerColor` pattern), so the
 *   tree carries no disabled container leaf. legacyDelta: the pre-rebuild
 *   faded the WHOLE cell (`disabled:opacity-38`); the rebuild colors the
 *   CONTENT only (an element icon, which owns its own color, still fades at
 *   `disabled.opacity`).
 * - **state-layer opacities** are the md.sys state rates read through
 *   ./theme's `STATE_LAYER_OPACITY` (sys.json: 0.08/0.1/0.1), never duplicated
 *   in the JSON or here.
 * - **focus indicator**: the toolbar sets carry no focus-indicator rows (and
 *   sys.json records the missing numeric values), so only the focus state
 *   layer is rendered — the rebuilt Button precedent.
 * - **the vibrant colorway is NOT applied**: `md.comp.toolbar.vibrant.*` is
 *   transcribed under the JSON's notExposed.vibrantColorway (the API has no
 *   colorway prop; the rebuild contract keeps the API unchanged).
 *
 * ## Paths (the override keys)
 *
 *   md.comp.floating-toolbar.container
 *   md.comp.floating-toolbar.unselected.{container,content,stateLayer}
 *   md.comp.floating-toolbar.selected.{container,content,stateLayer}
 *   md.comp.floating-toolbar.disabled.{content,opacity}
 *
 * The per-state groups are deliberately explicit: every row the resolver reads
 * is its own leaf, so a theme can retune one state without disturbing its
 * siblings. `disabled.opacity` is the fade for caller-supplied ELEMENT icons
 * (a named icon is recolored through `disabled.content`); it is the same 0.38
 * the content derivation applies.
 *
 * Leaf contracts: `FloatingToolbarTokenContract` below (declared BEFORE the
 * defaults) is the per-leaf slot classification. The bar's own `container`
 * leaf is `AnimatedColor` — its only consumer is the bar View's
 * `backgroundColor` — so a theme may override it with an `AnimatedNode`. The
 * rest stay `StaticColor`: the item/trigger fills (`unselected.container`,
 * `selected.container`) also feed the `stateLayerBackground(...)` hover/focus
 * composites; the content rows paint through the Icon's Canvas color AND the
 * expanded label's Text `color` (mixed consumers = static); the state-layer
 * rows feed those composites, the ripple ink and the Android `android.ripple`
 * color; and the disabled content's `withAlpha` derivation lands in the Icon
 * paint.
 */

import { derive } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenTree,
  Derive,
  StaticColor,
} from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import { withAlpha } from "../../foundation/theme";
import type { RoleName } from "../../foundation/theme";

/** The standard set's disabled content opacity (md.comp.toolbar.standard
 * disabled.icon/label-text.color = on-surface @0.38). */
export const FLOATING_TOOLBAR_DISABLED_OPACITY = 0.38;

/** A STATIC reference to a system color role. Returning the NODE (not its
 * value) is what keeps the token a live reference instead of a copied string.
 * STATIC because the item fills feed the `stateLayerBackground(...)` state
 * composites, the content rows paint through the Icon's Canvas color, and the
 * state layers feed the composites/ripple. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<string> {
  return (md) => md.sys.color[role];
}

/** A reference whose only consumer is the bar View's `backgroundColor` —
 * the node passes through unchanged (`AnimatedColor`). */
function animatedColor(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/** A system role at an opacity — a derivation, because it composes two tokens
 * (the disabled content: on-surface @0.38). */
function layer(role: RoleName, opacity: number): Derive<string> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/** `md.comp.floating-toolbar.*` — the FloatingToolbar's public value
 * contract, declared BEFORE its defaults (the Card pilot's pattern). */

/** One selection row (selected or unselected). */
export interface FloatingToolbarStateTokenContract {
  /** Static: the fill also feeds the `stateLayerBackground(...)`
   * hover/focus composites. */
  container: StaticColor;
  /** Static: the Icon Canvas paint and the expanded label's Text color. */
  content: StaticColor;
  /** Static: the composites, the ripple ink, the Android ripple color. */
  stateLayer: StaticColor;
}

/** `md.comp.floating-toolbar.*` — the FloatingToolbar's token contract. */
export interface FloatingToolbarTokenContract {
  /** The bar View's `backgroundColor` only (animated). */
  container: AnimatedColor;
  unselected: FloatingToolbarStateTokenContract;
  selected: FloatingToolbarStateTokenContract;
  disabled: {
    /** Static: the Icon Canvas paint (the @0.38 `withAlpha` DEFAULT does
     * not lock the slot). */
    content: StaticColor;
    opacity: number;
  };
}

/** `md.comp.floating-toolbar.*` — the FloatingToolbar's token definitions,
 * CHECKED against the contract above (the annotation fixes the public value
 * type without changing a single design value). */
export const FLOATING_TOOLBAR_TOKENS: ComponentDefaults<FloatingToolbarTokenContract> = {
  // md.comp.toolbar.standard.container.color = surface-container. ANIMATED:
  // the bar View's `backgroundColor` is the only consumer.
  container: animatedColor("surfaceContainer"),
  unselected: {
    // md.comp.toolbar.standard.button.container.color — the toolbar's own
    // surface-container role (the pill merges with the bar). STATIC: the
    // row fill also feeds the stateLayerBackground(...) composites.
    container: color("surfaceContainer"),
    // md.comp.toolbar.standard.icon / label-text.color. STATIC: paints the
    // Icon's Canvas color (and the expanded label's Text color).
    content: color("onSurfaceVariant"),
    // unselected.(hovered|focused|pressed).state-layer.color — the content
    // color (the pre-rebuild on-surface layer was corrected by the token row).
    // STATIC: the composites, the ripple ink and the android ripple color.
    stateLayer: color("onSurfaceVariant"),
  },
  selected: {
    // md.comp.toolbar.standard.selected.button.container.color. STATIC: the
    // row fill also feeds the stateLayerBackground(...) composites.
    container: color("secondaryContainer"),
    // selected.icon / label-text.color. STATIC: the Icon's Canvas color.
    content: color("onSecondaryContainer"),
    // selected.(hovered|focused|pressed).state-layer.color. STATIC: the
    // composites, the ripple ink and the android ripple color.
    stateLayer: color("onSecondaryContainer"),
  },
  disabled: {
    // disabled.icon/label-text.color = on-surface @0.38.
    content: layer("onSurface", FLOATING_TOOLBAR_DISABLED_OPACITY),
    // The element-icon fade (an element owns its color, so it cannot be
    // recolored through `content`).
    opacity: FLOATING_TOOLBAR_DISABLED_OPACITY,
  },
};

/** The FloatingToolbar token tree's type (what ./floating-toolbar's color
 * resolver reads) — from the explicit contract, never inferred from the
 * defaults. */
export type FloatingToolbarTokenTree = ComponentTokenTree<FloatingToolbarTokenContract>;
