/**
 * The rich Tooltip's component tokens (md.comp.rich-tooltip.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("primary")` → `sys.color.primary`, resolved in the scope that
 * reads the tooltip). The public value contract
 * (`RichTooltipTokenContract`) is declared before the defaults and every leaf
 * is checked against it. Geometry — elevation, shape, padding, the fixed pill
 * width, the gaps and the action's min height/padding — and the typography
 * roles stay design data in ./tokens.json (`rich.*`) and are read
 * there. The action's state-layer OPACITIES are the system rows
 * (`sys.state.stateLayerOpacity.*`), applied by the component through
 * ./theme's `STATE_LAYER_OPACITY`; they are not component color tokens.
 *
 * ## Where the tables come from
 *
 * Transcribed from the hub `components/tooltips/specs.md` snapshot
 * (md.comp.rich-tooltip, 35 rows, lastmod 2026-01-30), cross-checked against
 * androidx material3 `tokens/RichTooltipTokens.kt` (VERSION v0_210, snapshot
 * fee45fa42) + `Tooltip.kt` `RichTooltipColors`. The hub wins on conflicts;
 * deltas are recorded here and in docs/tokens.md, never silently merged.
 *
 * - **container**: `md.comp.rich-tooltip.container.color` =
 *   `md.sys.color.surface-container` = androidx
 *   `RichTooltipTokens.ContainerColor SurfaceContainer` (v0_210; agree).
 * - **subhead**: `md.comp.rich-tooltip.subhead.color` =
 *   `md.sys.color.on-surface-variant` = androidx
 *   `RichTooltipTokens.SubheadColor` (agree).
 * - **supporting-text**: `md.comp.rich-tooltip.supporting-text.color` =
 *   `md.sys.color.on-surface-variant` = androidx
 *   `RichTooltipTokens.SupportingTextColor` (agree).
 * - **action label**: `md.comp.rich-tooltip.action.label-text.color` =
 *   `md.sys.color.primary`; the hover/focus/pressed label rows are ALL primary
 *   too (androidx `ActionLabelTextColor` / `ActionHoverLabelTextColor` /
 *   `ActionFocusLabelTextColor` / `ActionPressedLabelTextColor` agree — the
 *   label never changes color), so the four hub rows collapse into ONE
 *   `action.labelText` leaf rather than four identical paths.
 * - **action state layer**: the six `action.(hover|focus|pressed).state-layer`
 *   rows are `md.sys.color.primary` at `md.sys.state.(hover|focus|pressed).
 *   state-layer-opacity` (androidx agrees), so they collapse into ONE
 *   `action.stateLayer` color leaf; the opacities stay the system rows read by
 *   the component (0.08 / 0.1 / 0.1).
 *
 * ## Hub-vs-androidx deltas recorded in the JSON
 *
 * - **legacyDelta.richPalette** (spec-forced visual change, NOT an androidx
 *   delta): the pre-rebuild pill used inverse-surface / inverse-on-surface /
 *   inverse-primary; the CURRENT hub set and androidx v0_210 both publish
 *   surface-container / on-surface-variant / primary. The token defaults below
 *   are the current palette on both sides.
 * - **deprecated**: `md.comp.rich-tooltip.container.surface-tint-layer.color`
 *   (md.sys.color.surface-tint) is hub-annotated deprecated ("Surfaces no
 *   longer use surface-tint layers for tinting, please use the desired surface
 *   role directly as the container color") — transcribed in the JSON, NOT a
 *   token here.
 * - **notApplied.richContainerShadowColor**: `container.shadow-color`
 *   (md.sys.color.shadow) is ruled out repo-wide (elevationStyle bakes its
 *   shadow colors), so the elevation carries no color token.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.rich-tooltip.container
 *   md.comp.rich-tooltip.subhead
 *   md.comp.rich-tooltip.supportingText
 *   md.comp.rich-tooltip.action.labelText
 *   md.comp.rich-tooltip.action.stateLayer
 *
 * Leaf contracts (declared in `RichTooltipTokenContract` below): the
 * subhead/supportingText/action.labelText leaves are
 * `AnimatedColor` — their only consumers are the Text `color` slots — so a
 * theme may override them with an `AnimatedNode`. The rest stay `StaticColor`:
 * the container feeds the pill's View `backgroundColor` and the caret's
 * animatable paint, but ALSO the `stateLayerBackground(...)` hover/focus
 * composites over the action row; and the action state layer feeds those
 * composites, the `withAlpha` pressed ripple and the ink.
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
 * value) is what keeps the token a live reference instead of a copied string.
 * STATIC because the container blends into the action's hover/focus composites
 * and the state layer feeds the composites/ripple. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<string> {
  return (md) => md.sys.color[role];
}

/** A reference whose only consumer is a Text `color` slot (the headline,
 * the body and the action label) — the node passes through unchanged
 * (`AnimatedColor`). */
function animatedColor(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/**
 * The rich Tooltip's PUBLIC value contract, declared BEFORE the defaults.
 *
 * The subhead/supportingText/action.labelText land only in Text `color` slots
 * (`AnimatedColor`). The container also blends into the action's hover/focus
 * `stateLayerBackground(...)` composites, and the action state layer feeds
 * those composites plus the `withAlpha` ripple and ink, so both stay
 * `StaticColor`.
 */
export interface RichTooltipTokenContract {
  container: StaticColor;
  subhead: AnimatedColor;
  supportingText: AnimatedColor;
  action: {
    labelText: AnimatedColor;
    stateLayer: StaticColor;
  };
}

/** `md.comp.rich-tooltip.*` — the rich Tooltip's token definitions, checked
 * against the contract above. */
export const RICH_TOOLTIP_TOKENS: ComponentDefaults<RichTooltipTokenContract> = {
  // md.comp.rich-tooltip.container.color. STATIC: it also blends into the
  // action row's hover/focus stateLayerBackground(...) composites.
  container: color("surfaceContainer"),
  // md.comp.rich-tooltip.subhead.color. ANIMATED: the headline Text's color.
  subhead: animatedColor("onSurfaceVariant"),
  // md.comp.rich-tooltip.supporting-text.color. ANIMATED: the body Text's
  // color.
  supportingText: animatedColor("onSurfaceVariant"),
  action: {
    // The four action label rows (rest/hover/focus/pressed) are all primary.
    // ANIMATED: the action label Text's color.
    labelText: animatedColor("primary"),
    // The six action state-layer rows are primary at the sys opacities.
    // STATIC: the hover/focus composites, the pressed withAlpha ripple and
    // the ink read it.
    stateLayer: color("primary"),
  },
};

/** The rich Tooltip token tree's type (what ./rich-tooltip's color resolver
 * reads) — from the declared contract, never inferred from the defaults'
 * narrow expressions. */
export type RichTooltipTokenTree = ComponentTokenTree<RichTooltipTokenContract>;
