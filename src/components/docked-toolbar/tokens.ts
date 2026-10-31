/**
 * The DockedToolbar family's component tokens (md.comp.docked-toolbar.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("primaryContainer")` → `sys.color.primaryContainer`, resolved in
 * the scope that reads the toolbar) or an explicit DERIVATION
 * (`layer("onSurface", 0.38)` → the disabled content). Geometry (64dp
 * full-width container, 16/16 leading/trailing space, 32/4 spacing, the 48dp
 * corner-full items), the arrangements, the FAB projection, the exit motion and
 * the overflow behavior stay in ./tokens.json's `docked` block;
 * its color tables are not in the JSON any more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the hub `components/toolbars/specs.md` snapshot (2026-05-18:
 * `md.comp.toolbar.docked` + the `md.comp.toolbar.standard` and
 * `.vibrant` color sets) — every docked value is hub-sourced.
 *
 * PLATFORM NOTE: Compose ships NO docked/plain Toolbar — the MD3 spec's docked
 * family exists only on the site (the Expressive update replaced the baseline
 * bottom app bar with it) and androidx `FloatingToolbar.kt` has no counterpart,
 * so there is no androidx row to cross-check for this component. The item
 * metrics reuse the shared standard set's 48dp button treatment.
 *
 * - **standard** (the low-emphasis default): container `surface-container`
 *   (`container.color` AND `button.container.color` — the item fill merges with
 *   the bar), selected pill `secondary-container`, content
 *   `on-surface-variant`, selected content `on-secondary-container` (the icon
 *   and label-text rows agree), state layers riding the content colors, and the
 *   disabled content `on-surface` @0.38 (`disabled.icon`/`label-text`).
 * - **vibrant** (high-emphasis, "can also indicate a temporary change in the
 *   page behavior, such as entering edit mode"): container and item
 *   `primary-container`, selected pill `surface-container`, content
 *   `on-primary-container`, selected content `on-surface`, state layers riding
 *   those content colors, disabled content `on-surface` @0.38 (identical to the
 *   standard set).
 * - **no disabled container row** in either set: the item keeps its per-state
 *   fill at full opacity, so the tree has no disabled container leaf.
 * - **state-layer opacities** are the md.sys state rates read through
 *   ./theme's `STATE_LAYER_OPACITY` (sys.json: 0.08/0.1/0.1), never duplicated.
 * - **focus indicator**: no toolbar set publishes focus-indicator rows (nor do
 *   the sys numeric values exist), so only the focus state layer renders.
 * - **per-branch selection preserved**: the element-icon fade reads the
 *   STANDARD row's `disabled.opacity` regardless of `variant` — that is the
 *   pre-migration renderer's logic, kept verbatim (both variants carry the same
 *   0.38, so the rendered value is unchanged either way).
 *
 * Leaf contracts: `DockedToolbarTokenContract` below (declared BEFORE the
 * defaults) is the per-leaf slot classification, and NONE of this family's
 * leaves is `AnimatedColor`. The container rows (plain AND selected) feed the
 * bar/row `backgroundColor` but also the `stateLayerBackground(...)`
 * hover/focus composites; the content rows paint through the Icon's Canvas
 * color; the state-layer rows feed those composites, the ripple ink and the
 * Android `android.ripple` color; and the disabled content's `withAlpha`
 * derivation lands in the Icon paint. Every consumer path is static, so every
 * leaf is `StaticColor` — no cast-based widening.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.docked-toolbar.<standard|vibrant>.container
 *   md.comp.docked-toolbar.<standard|vibrant>.content
 *   md.comp.docked-toolbar.<standard|vibrant>.stateLayer
 *   md.comp.docked-toolbar.<standard|vibrant>.selected.{container,content,stateLayer}
 *   md.comp.docked-toolbar.<standard|vibrant>.disabled.{content,opacity}
 *
 * The variant groups mirror the API's `variant` prop and the two hub color
 * sets; the selected and disabled groups keep the same shape as
 * ../floating-toolbar/tokens.ts so the two members of the family read alike.
 */

import { derive } from "../../foundation/component-tokens";
import type {
  ComponentDefaults,
  ComponentTokenTree,
  Derive,
  StaticColor,
} from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import { withAlpha } from "../../foundation/theme";
import type { RoleName } from "../../foundation/theme";

/** The shared disabled content opacity (standard AND vibrant:
 * disabled.icon/label-text.color = on-surface @0.38). */
export const DOCKED_TOOLBAR_DISABLED_OPACITY = 0.38;

/** A reference to a system color role. Returning the NODE (not its value) is
 * what keeps the token a live reference instead of a copied string. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<string> {
  return (md) => md.sys.color[role];
}

/** A system role at an opacity — a derivation, because it composes two tokens
 * (the disabled content: on-surface @0.38). */
function layer(role: RoleName, opacity: number): Derive<string> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/** `md.comp.docked-toolbar.*` — the DockedToolbar's public value contract,
 * declared BEFORE its defaults (the Card pilot's pattern). Every leaf is
 * static (see the header's leaf-contract note). */
export interface DockedToolbarStateTokenContract {
  container: StaticColor;
  content: StaticColor;
  stateLayer: StaticColor;
}

/** One color configuration's rows (md.comp.toolbar.<standard|vibrant>), also
 * carrying its selected and disabled groups. */
export interface DockedToolbarColorSetTokenContract {
  container: StaticColor;
  content: StaticColor;
  stateLayer: StaticColor;
  selected: DockedToolbarStateTokenContract;
  disabled: {
    content: StaticColor;
    opacity: number;
  };
}

/** `md.comp.docked-toolbar.*` — the DockedToolbar's token contract. */
export interface DockedToolbarTokenContract {
  standard: DockedToolbarColorSetTokenContract;
  vibrant: DockedToolbarColorSetTokenContract;
}

/** One color configuration's rows (md.comp.toolbar.<standard|vibrant>). */
function colorSet(set: {
  container: RoleName;
  content: RoleName;
  stateLayer: RoleName;
  selectedContainer: RoleName;
  selectedContent: RoleName;
  selectedStateLayer: RoleName;
}): ComponentDefaults<DockedToolbarColorSetTokenContract> {
  return {
    container: color(set.container),
    content: color(set.content),
    stateLayer: color(set.stateLayer),
    selected: {
      container: color(set.selectedContainer),
      content: color(set.selectedContent),
      stateLayer: color(set.selectedStateLayer),
    },
    disabled: {
      // disabled.icon/label-text.color = on-surface @0.38 (both sets).
      content: layer("onSurface", DOCKED_TOOLBAR_DISABLED_OPACITY),
      // The element-icon fade (see the header's per-branch note).
      opacity: DOCKED_TOOLBAR_DISABLED_OPACITY,
    },
  };
}

/** `md.comp.docked-toolbar.*` — the DockedToolbar's token definitions,
 * CHECKED against the contract above (the annotation fixes the public value
 * type without changing a single design value). */
export const DOCKED_TOOLBAR_TOKENS: ComponentDefaults<DockedToolbarTokenContract> = {
  // md.comp.toolbar.standard: container/button.container surface-container;
  // selected.button.container secondary-container; icon/label-text
  // on-surface-variant; selected.icon/label-text on-secondary-container;
  // state layers ride the content colors.
  standard: colorSet({
    container: "surfaceContainer",
    content: "onSurfaceVariant",
    stateLayer: "onSurfaceVariant",
    selectedContainer: "secondaryContainer",
    selectedContent: "onSecondaryContainer",
    selectedStateLayer: "onSecondaryContainer",
  }),
  // md.comp.toolbar.vibrant: container/button.container primary-container;
  // selected.button.container surface-container; icon/label-text
  // on-primary-container; selected.icon/label-text on-surface; state layers
  // ride the content colors.
  vibrant: colorSet({
    container: "primaryContainer",
    content: "onPrimaryContainer",
    stateLayer: "onPrimaryContainer",
    selectedContainer: "surfaceContainer",
    selectedContent: "onSurface",
    selectedStateLayer: "onSurface",
  }),
};

/** The DockedToolbar token tree's type (what ./docked-toolbar's color
 * resolvers read) — from the explicit contract, never inferred from the
 * defaults. */
export type DockedToolbarTokenTree = ComponentTokenTree<DockedToolbarTokenContract>;
