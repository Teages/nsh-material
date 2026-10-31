/**
 * The Connected Button Group's component tokens
 * (md.comp.button-group.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("secondaryContainer")` → `sys.color.secondaryContainer`,
 * resolved in the scope that reads the segment) or an explicit DERIVATION
 * (`layer("onSurface", 0.38)` → the disabled content). The public value
 * contract (`ButtonGroupTokenContract`) is declared before the defaults and
 * every leaf is checked against it. Sizes, shapes, metrics,
 * the press-expand motion and the behavior rows stay design data in
 * ./tokens.json — the color tables are not in the JSON any more.
 *
 * ## Where the tables come from
 *
 * The hub's button-group page defines NO color properties: "Button groups have
 * no color properties. They can use the default button or toggle button color
 * styles, like filled, tonal, and outlined." The applied rows therefore project
 * the replaced segmented-button set (hub
 * `components/button-groups/specs.md` + `components/segmented-buttons/specs.md`
 * snapshots 2026-05-18, cross-checked against androidx material3
 * `OutlinedSegmentedButtonTokens.kt` v0_11_0 and `ButtonGroup.kt`). The hub
 * sets the requirements; deltas are recorded here, never silently merged.
 *
 * - **selected**: container `secondary-container`, content
 *   `on-secondary-container`; the state layer rides the content color (every
 *   per-state row equals it, so only the layer changes).
 * - **unselected**: content `on-surface` with NO container token
 *   (transparent). The segment composites over the app surface, so a flat state
 *   layer renders as the semi-transparent layer color over whatever sits behind
 *   (theme stateLayerBackground's null-container branch). The pre-rebuild
 *   `md-surface` group fill — a joined-pill leftover — has no token row and is
 *   gone.
 * - **disabled**: content on-surface @0.38 (hub + androidx agree). The hub has
 *   NO disabled container row; androidx keeps the selected container when a
 *   segment disables selected (`DisabledActiveContainerColor =
 *   SelectedContainerColor`, full opacity) and draws the unselected one
 *   transparent — androidx behavior applied. The pre-rebuild whole-segment 38%
 *   opacity fade is replaced by these rows; a caller-owned icon element or
 *   `content` node (the escape hatches, caller owns the color) still fades at
 *   the content opacity, which is why `contentOpacity` exists as a leaf beside
 *   the derived content color.
 * - **removed with the joined pill (recorded legacyDelta)**: the 1pt md-outline
 *   group border, the 1pt hairline dividers and the md-surface group fill. The
 *   connected sets carry NO outline, divider or group-fill tokens — the
 *   official layout is separate rounded segments over a 2dp gap, and a
 *   background behind them would paint the gaps. The former disabled divider
 *   row (on-surface @0.12) rode those removed dividers and went with them.
 * - **state layers / focus indicator**: hover 8% / focus 10% / pressed 10%
 *   (`md.sys.state.*`) resolve through STATE_LAYER_OPACITY in ./theme — never
 *   duplicated here. The hub's pressed row cites the FOCUS opacity
 *   (numerically equal, 0.1). The focus-indicator color `secondary` and its
 *   thickness/outer-offset tokens are notExposed: neither snapshot carries the
 *   numbers (see sys.json's focusIndicator note), so only the focus state layer
 *   renders — consistent with the rebuilt Button precedent.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.button-group.<selected|unselected>.{container,content,stateLayer}
 *   md.comp.button-group.<selected|unselected>.disabled.
 *       {container,content,contentOpacity}
 *
 * `container` accepts null (the unselected transparent row, enabled and
 * disabled). The disabled rows color no `stateLayer` (the engine skips
 * hover/focus/active while disabled); the resolver reports the enabled
 * same-selection layer for completeness.
 *
 * ## Animated slots (AnimatedNode-capable leaves)
 *
 * NONE — the 2026-10-31 per-leaf audit kept the whole table `StaticColor`
 * because every leaf has a static consumer: the container feeds the
 * pre-composited `stateLayerBackground(...)` hover/focus blends (and the
 * unselected rows are null), the content feeds the Canvas-drawn icon
 * beside the label Text, and the state layer goes through `withAlpha`
 * (the Android ripple color) and the ripple ink — the declared contract keeps
 * them `StaticColor`.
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

/** A reference to a system color role. Returning the NODE (not its value) is
 * what keeps the token a live reference instead of a copied string. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<string> {
  return (md) => md.sys.color[role];
}

/** A system role at an opacity — a derivation, because it composes two tokens
 * (the disabled content @0.38; the selected disabled container at its full 1.0
 * opacity, the androidx row). */
function layer(role: RoleName, opacity: number): Derive<string> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/** The hub's `disabled.label-text.opacity` / `disabled.with-icon.icon.opacity`
 * row (0.38) — the value the derived content color bakes in, and the value a
 * caller-owned icon element or `content` node fades at (it owns its color, so
 * the token color cannot apply to it). */
const DISABLED_CONTENT_OPACITY = 0.38;

/**
 * The Connected Button Group's PUBLIC value contract, declared BEFORE the
 * defaults.
 *
 * Every leaf has a static consumer (`stateLayerBackground`, the Canvas-drawn
 * icon beside the label, `withAlpha` ripples/ink), so all colors are
 * `StaticColor`. `container` is nullable: the unselected rows are the
 * transparent/no-container rows; `contentOpacity` is the literal 0.38.
 */
export interface ButtonGroupStateTokenContract {
  container: StaticColor | null;
  content: StaticColor;
  stateLayer: StaticColor;
  disabled: {
    container: StaticColor | null;
    content: StaticColor;
    contentOpacity: number;
  };
}

export interface ButtonGroupTokenContract {
  selected: ButtonGroupStateTokenContract;
  unselected: ButtonGroupStateTokenContract;
}

/** `md.comp.button-group.*` — the Connected Button Group's token definitions,
 * checked against the contract above. */
export const BUTTON_GROUP_TOKENS: ComponentDefaults<ButtonGroupTokenContract> = {
  selected: {
    container: color("secondaryContainer"),
    content: color("onSecondaryContainer"),
    // The layer rides the content color (every per-state row equals it).
    stateLayer: color("onSecondaryContainer"),
    disabled: {
      // androidx: a selected segment keeps its fill at full opacity.
      container: layer("secondaryContainer", 1),
      content: layer("onSurface", DISABLED_CONTENT_OPACITY),
      contentOpacity: DISABLED_CONTENT_OPACITY,
    },
  },
  unselected: {
    // No unselected container token — androidx draws Color.Transparent.
    container: null,
    content: color("onSurface"),
    stateLayer: color("onSurface"),
    disabled: {
      container: null,
      content: layer("onSurface", DISABLED_CONTENT_OPACITY),
      contentOpacity: DISABLED_CONTENT_OPACITY,
    },
  },
};

/** The Connected Button Group token tree's type (what the color resolver
 * reads) — from the declared contract, never inferred from the defaults'
 * narrow expressions. */
export type ButtonGroupTokenTree = ComponentTokenTree<ButtonGroupTokenContract>;
