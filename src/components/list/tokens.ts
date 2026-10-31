/**
 * The List family's component tokens (md.comp.list.*), covering the row's
 * container, text and icon rows in every item state, plus the
 * `md.comp.list.expand.*` chip rows.
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("onSurface")` → `sys.color.onSurface`, resolved in the scope
 * that reads the row) or an explicit DERIVATION (`layer("onSurface", 0.38)` →
 * a disabled row). Geometry — heights, spacing, the expressive shape ladder,
 * the segmented gap, the icon size and the expand chip's size — stays in
 * ./tokens.json; the color tables are not in the JSON any more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the hub `components/lists/specs.md` snapshot (2026-05-18:
 * the "List - Common" md.comp.list set, 171 tokens, plus the 8-token
 * `md.comp.list.expand` set) and cross-checked against androidx material3
 * `ListItem.kt` / `ListItemDefaults.kt` / `tokens/ListTokens.kt` (v29.0.0,
 * snapshot fee45fa42fcd938da8c54fc9252e6a5af6709746). The hub wins on
 * conflicts; the deltas recorded in the old JSON's color columns are kept
 * here:
 *
 * - **enabled rows** (both sources agree on every applied row): container
 *   surface; headline on-surface; supporting, overline, trailing-supporting
 *   text and both icon slots on-surface-variant.
 * - **selected rows**: container secondary-container with ALL content on
 *   on-secondary-container (label/supporting/overline/trailing-supporting and
 *   both icons) — androidx `ItemSelected*` agrees on every pair.
 * - **state layer**: on-surface for SELECTED and unselected rows alike
 *   (androidx `InteractiveListItem` ripples with the default content color ≈
 *   on-surface — agree). The state-layer OPACITIES (hover 0.08 / focus 0.10 /
 *   pressed 0.10) are sys rates read through `STATE_LAYER_OPACITY`, never
 *   duplicated here; the pressed layer IS the ink ripple.
 * - **unselected trailing icon**: the hub and androidx both carry
 *   `unselected.trailing-icon.color` = on-surface, but androidx's
 *   `defaultListItemColors` never reads it (trailing content resolves
 *   on-surface-variant) and its selection-list context is unstated on the
 *   hub — transcribed, NOT applied: selection controls compose through the
 *   slots and own their colors. There is deliberately no leaf for it.
 * - **selected interaction icons**: the hub's selected
 *   hover/focus/pressed leading/trailing-icon rows read on-surface (≠ the
 *   selected rest on-secondary-container) while the paired label rows keep
 *   on-secondary-container — an apparent hub inconsistency. Transcribed, not
 *   applied: interaction feedback rides the row's state layer and children are
 *   not recolored per hover/focus. No leaf.
 * - **disabled**: content (label/supporting/overline/icons) is on-surface
 *   @0.38 and a SELECTED disabled container goes on-surface @0.38 — androidx
 *   `ItemDisabled*` agrees on the content pairs, but its
 *   `defaultListItemColors` keeps the container surface (never dims, even
 *   selected); the hub row is applied and the androidx default recorded here.
 *   An unselected disabled container keeps surface (no row changes it, both
 *   sources agree). The disabled STATE-LAYER rows (on-surface @0.1) are
 *   unreachable — the engine skips hover/focus/active for disabled views —
 *   so they are not modelled.
 * - **expand** (md.comp.list.expand): group/item container surface, chip
 *   container surface collapsed / surface-container expanded, chip icon
 *   on-surface in both states. The set names no glyphs, chip geometry or
 *   motion — those renderer decisions stay in ./tokens.json §expand.
 * - **divider**: the hub deprecates all component-nested divider tokens in
 *   favor of the standalone md.comp.divider set (outline-variant); ./divider
 *   owns that color, so there is no list divider color leaf.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.list.container
 *   md.comp.list.text.{headline,supporting,overline,trailing}
 *   md.comp.list.leadingIcon
 *   md.comp.list.trailingIcon
 *   md.comp.list.selected.container
 *   md.comp.list.selected.text.{headline,supporting,overline,trailing}
 *   md.comp.list.selected.leadingIcon
 *   md.comp.list.selected.trailingIcon
 *   md.comp.list.stateLayer
 *   md.comp.list.disabled.content
 *   md.comp.list.disabled.selectedContainer
 *   md.comp.list.expand.itemContainer
 *   md.comp.list.expand.chipIcon
 *   md.comp.list.expand.chip.{collapsed,expanded}
 *
 * The per-state groups are deliberately explicit: the unselected and selected
 * rows (and the expand chip's two states) are separate leaves, so a theme can
 * retune one row without disturbing its siblings.
 *
 * ## Animated slots (AnimatedNode-capable leaves)
 *
 * The TEXT rows (`text.{headline,supporting,overline,trailing}` and their
 * `selected.text.*` twins), `expand.itemContainer` and the expand chip's
 * `chip.{collapsed,expanded}` containers are the family's ANIMATED leaves:
 * their sole consumers are Text `color` and View `backgroundColor` fields
 * nsh animates, so a theme override may supply an `AnimatedNode`
 * (`TokenNode<AnimatedColor>`). Everything else stays static (`string`):
 * the containers feed the pre-composited `blend(...)` hover/focus
 * state-layer backgrounds, the icon slots feed the Canvas-drawn Icon, the
 * state layer goes through `withAlpha` (the Android ripple) and the ripple
 * ink beside those blends, and the disabled pair is a `withAlpha`
 * derivation (the Dialog scrim ruling).
 */

import { derive } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  ComponentTokenTree,
  Derive,
} from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import { withAlpha } from "../../foundation/theme";
import type { RoleName } from "../../foundation/theme";

/** A reference to a system color role. Returning the NODE (not its value) is
 * what keeps the token a live reference instead of a copied string. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<string> {
  return (md) => md.sys.color[role];
}

/** A reference whose consumed slot nsh animates — the text rows' Text
 * `color` and the expand containers' View `backgroundColor`. The node
 * passes through unchanged. */
function animatedColor(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/** A system role at an opacity — a derivation, because it composes two
 * tokens (the disabled rows: on-surface @0.38). */
function layer(role: RoleName, opacity: number): Derive<string> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/** `md.comp.list.*` — the List's token definitions. */
export const LIST_TOKENS = {
  // md.comp.list.list-item.container.color = surface (androidx
  // ItemContainerColor agrees); an unselected disabled row keeps it.
  container: color("surface"),
  text: {
    // md.comp.list.list-item.label-text.color = on-surface.
    headline: animatedColor("onSurface"),
    // supporting-text / overline / trailing-supporting-text = on-surface-variant.
    supporting: animatedColor("onSurfaceVariant"),
    overline: animatedColor("onSurfaceVariant"),
    trailing: animatedColor("onSurfaceVariant"),
  },
  // leading-icon / trailing-icon = on-surface-variant.
  leadingIcon: color("onSurfaceVariant"),
  trailingIcon: color("onSurfaceVariant"),
  selected: {
    // list-item.selected.container.color = secondary-container.
    container: color("secondaryContainer"),
    text: {
      // The selected label/supporting/overline/trailing-supporting rows are
      // one token in the hub (and androidx).
      headline: animatedColor("onSecondaryContainer"),
      supporting: animatedColor("onSecondaryContainer"),
      overline: animatedColor("onSecondaryContainer"),
      trailing: animatedColor("onSecondaryContainer"),
    },
    leadingIcon: color("onSecondaryContainer"),
    trailingIcon: color("onSecondaryContainer"),
  },
  // (hover|focus|pressed).state-layer.color = on-surface for selected AND
  // unselected rows; the pressed row is the ink ripple at the pressed rate.
  stateLayer: color("onSurface"),
  disabled: {
    // disabled.(label-text|supporting-text|overline|leading-icon|
    // trailing-icon).color = on-surface @0.38 (androidx ItemDisabled* agree) —
    // the same pair for the selected.disabled rows.
    content: layer("onSurface", 0.38),
    // selected.disabled.container.color = on-surface @0.38 (hub applied;
    // androidx keeps the container surface — the delta is recorded above).
    selectedContainer: layer("onSurface", 0.38),
  },
  expand: {
    // md.comp.list.expand.expanded.list-item.container.color = surface.
    itemContainer: animatedColor("surface"),
    // collapsed/expanded.list-item.trailing-icon.icon.color = on-surface.
    chipIcon: color("onSurface"),
    chip: {
      // collapsed...trailing-icon.container.color = surface;
      // expanded...trailing-icon.container.color = surface-container.
      collapsed: animatedColor("surface"),
      expanded: animatedColor("surfaceContainer"),
    },
  },
};

/** The List token tree's type (what ./list's color resolvers read). */
export type ListTokenTree = ComponentTokenTree<typeof LIST_TOKENS>;
