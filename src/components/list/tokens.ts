/**
 * The List family's component tokens (md.comp.list.*), covering the row's
 * container, text and icon rows in every item state, plus the
 * `md.comp.list.expand.*` chip rows.
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`(md) => md.sys.color.onSurface`, resolved in the scope that reads the
 * row) or an explicit DERIVATION
 * (`derive((md) => withAlpha(md.sys.color.onSurface(), 0.38))` → a disabled
 * row). Geometry — heights, spacing, the expressive shape ladder, the segmented
 * gap, the icon size and the expand chip's size — stays in ./tokens.json; the
 * color tables are not in the JSON any more.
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
 * ## Leaf contracts
 *
 * The PUBLIC value contract is `ListTokenContract` below (declared before the
 * defaults; `LIST_TOKENS` is checked against it). The TEXT rows
 * (`text.{headline,supporting,overline,trailing}` and their `selected.text.*`
 * twins), `expand.itemContainer` and the expand chip's
 * `chip.{collapsed,expanded}` containers are the family's ANIMATED leaves
 * (`AnimatedColor`): their sole consumers are Text `color` and View
 * `backgroundColor` fields nsh animates, so a theme override may supply an
 * `AnimatedNode`. Everything else stays `StaticColor`: the containers
 * (selected/disabled included) feed the pre-composited `blend(...)` hover/focus
 * state-layer backgrounds, the icon slots feed the Canvas-drawn Icon, the state
 * layer goes through `withAlpha` (the Android ripple) and the ripple ink beside
 * those blends, and the disabled CONTENT row feeds both the Text colors and the
 * icon paints (a mixed leaf stays static).
 */

import { derive } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from "../../foundation/component-tokens";
import { withAlpha } from "../../foundation/theme";

/** The four text rows of one row state — every leaf's only consumer is a
 * Text `color`, which nsh animates (`AnimatedColor`). */
export interface ListTextTokenContract {
  /** The label text color (headline) → Text `color`. */
  headline: AnimatedColor;
  /** The supporting text color → Text `color`. */
  supporting: AnimatedColor;
  /** The overline color → Text `color`. */
  overline: AnimatedColor;
  /** The trailing meta text color → Text `color`. */
  trailing: AnimatedColor;
}

/** One row state's own color group (the root's unselected rows and the
 * `selected` twin share the shape — the resolver reads either through the
 * same `row` handle). */
export interface ListRowTokenContract {
  /** Static: the View `backgroundColor` is only one consumer — the
   * hover/focus `blend(...)` composites read it too. */
  container: StaticColor;
  text: ListTextTokenContract;
  /** Static: the Canvas-drawn Icon's paint color. */
  leadingIcon: StaticColor;
  /** Static: the Canvas-drawn Icon's paint color. */
  trailingIcon: StaticColor;
}

/** `md.comp.list.*` — the List family's PUBLIC value contract, declared
 * BEFORE its defaults. The single source for the component read
 * (`useCompTokens<ListTokenContract>`), the resolver trees
 * (`ComponentTokenTree<ListTokenContract>`), the app's `md.comp.list.*` and its overrides; the
 * defaults below are CHECKED against it, never inferred back from
 * `typeof LIST_TOKENS`. */
export interface ListTokenContract extends ListRowTokenContract {
  selected: ListRowTokenContract;
  /** Static: `withAlpha` (the Android ripple color), the ripple ink and the
   * hover/focus `blend(...)` composites consume it. */
  stateLayer: StaticColor;
  disabled: {
    /** Static: a MIXED leaf — it feeds the four Text `color` slots AND the
     * two icon paints while disabled. */
    content: StaticColor;
    /** Static: the disabled selected fill also feeds the hover/focus
     * `blend(...)` composites (the resolver blends whatever container the
     * state resolves to). */
    selectedContainer: StaticColor;
  };
  expand: {
    /** The expand group's surface → View `backgroundColor` only. */
    itemContainer: AnimatedColor;
    /** Static: the Canvas-drawn Icon's paint color. */
    chipIcon: StaticColor;
    chip: {
      /** The collapsed chip fill → View `backgroundColor` only. */
      collapsed: AnimatedColor;
      /** The expanded chip fill → View `backgroundColor` only. */
      expanded: AnimatedColor;
    };
  };
}

/** `md.comp.list.*` — the List's token definitions, CHECKED against the
 * contract above (a wrong or missing default is a compile error; the public
 * type never comes from `typeof LIST_TOKENS`). */
export const LIST_TOKENS: ComponentDefaults<ListTokenContract> = {
  // md.comp.list.list-item.container.color = surface (androidx
  // ItemContainerColor agrees); an unselected disabled row keeps it.
  container: (md) => md.sys.color.surface,
  text: {
    // md.comp.list.list-item.label-text.color = on-surface.
    headline: (md) => md.sys.color.onSurface,
    // supporting-text / overline / trailing-supporting-text = on-surface-variant.
    supporting: (md) => md.sys.color.onSurfaceVariant,
    overline: (md) => md.sys.color.onSurfaceVariant,
    trailing: (md) => md.sys.color.onSurfaceVariant,
  },
  // leading-icon / trailing-icon = on-surface-variant.
  leadingIcon: (md) => md.sys.color.onSurfaceVariant,
  trailingIcon: (md) => md.sys.color.onSurfaceVariant,
  selected: {
    // list-item.selected.container.color = secondary-container.
    container: (md) => md.sys.color.secondaryContainer,
    text: {
      // The selected label/supporting/overline/trailing-supporting rows are
      // one token in the hub (and androidx).
      headline: (md) => md.sys.color.onSecondaryContainer,
      supporting: (md) => md.sys.color.onSecondaryContainer,
      overline: (md) => md.sys.color.onSecondaryContainer,
      trailing: (md) => md.sys.color.onSecondaryContainer,
    },
    leadingIcon: (md) => md.sys.color.onSecondaryContainer,
    trailingIcon: (md) => md.sys.color.onSecondaryContainer,
  },
  // (hover|focus|pressed).state-layer.color = on-surface for selected AND
  // unselected rows; the pressed row is the ink ripple at the pressed rate.
  stateLayer: (md) => md.sys.color.onSurface,
  disabled: {
    // disabled.(label-text|supporting-text|overline|leading-icon|
    // trailing-icon).color = on-surface @0.38 (androidx ItemDisabled* agree) —
    // the same pair for the selected.disabled rows.
    content: derive((md) => withAlpha(md.sys.color.onSurface(), 0.38)),
    // selected.disabled.container.color = on-surface @0.38 (hub applied;
    // androidx keeps the container surface — the delta is recorded above).
    selectedContainer: derive((md) => withAlpha(md.sys.color.onSurface(), 0.38)),
  },
  expand: {
    // md.comp.list.expand.expanded.list-item.container.color = surface.
    itemContainer: (md) => md.sys.color.surface,
    // collapsed/expanded.list-item.trailing-icon.icon.color = on-surface.
    chipIcon: (md) => md.sys.color.onSurface,
    chip: {
      // collapsed...trailing-icon.container.color = surface;
      // expanded...trailing-icon.container.color = surface-container.
      collapsed: (md) => md.sys.color.surface,
      expanded: (md) => md.sys.color.surfaceContainer,
    },
  },
};
