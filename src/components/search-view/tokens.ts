/**
 * The SearchView's component tokens (md.comp.search-view.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("surfaceContainerHigh")` → `sys.color.surfaceContainerHigh`,
 * resolved in the scope that reads the view); the docked scrim's OPACITY is a
 * literal copied from androidx's ScrimTokens (0.32). Leaf contracts: the
 * PUBLIC value contract is `SearchViewTokenContract` below (declared before
 * the defaults; `SEARCH_VIEW_TOKENS` is checked against it). The stage/panel
 * fills and the divider land on View `backgroundColor` slots and the query
 * text on the Input's Text `color` (`AnimatedColor` — an override may supply
 * an AnimatedNode); the header's leading/trailing icons draw on the static
 * `Icon` paint (the trailing one also feeds the action targets'
 * `withAlpha`/ripple/ink state machinery), the query placeholder reads the
 * non-animatable `placeholderTextColor`, and the scrim leaf is
 * `withAlpha`-composited at read time — all STATIC. Geometry (header
 * heights, the full-screen/docked shapes and size budgets, the 12dp contained
 * stage margins, the divider thickness and motion) stays in ./tokens.json;
 * the color tables are not in the JSON any more.
 * Rows the embedded SearchBar already owns stay in ./search-bar.json and are
 * consumed by reference (the JSON's `consumed` block).
 *
 * ## Where the tables come from
 *
 * Transcribed from the MD3 search-view token set (hub
 * `components/search/specs.md` snapshot 2026-05-21, cross-checked against
 * androidx material3 `tokens/SearchViewTokens.kt` + `SearchBar.kt` v0_210).
 * The hub wins on conflicts; deltas are recorded here:
 *
 * - **container**: surface-container-high at level3 (the header bar stage and
 *   the docked panels; the full-screen surface casts no shadow).
 * - **contained background**: surface-container-low behind the bar in the
 *   contained full-screen style (the results area).
 * - **header rows**: input text on-surface, supporting text
 *   on-surface-variant, leading icon on-surface, trailing icon
 *   on-surface-variant — the view set's own rows, mirroring the bar set.
 * - **divider**: outline (the divided/baseline style's bar/results separator).
 * - **docked scrim**: scrim @ 0.32 — hub-silent numerically; androidx
 *   `dockedDropdownScrimColor = ScrimTokens.ContainerColor.copy(alpha =
 *   ContainerOpacity)` (ScrimTokens.kt v0_117). Applied to the docked layout
 *   only; the full-screen layout needs no scrim.
 * - **deprecated surface tint**: the hub's container.surface-tint-layer.color
 *   row is deprecated (opacity-based → tonal surfaces; androidx v0_210 dropped
 *   it); no tint token exists — the container color is the applied treatment.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.search-view.container
 *   md.comp.search-view.background
 *   md.comp.search-view.divider
 *   md.comp.search-view.scrim.{color,opacity}
 *   md.comp.search-view.header.{inputText,supportingText,leadingIcon,trailingIcon}
 */

import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenTree,
  StaticColor,
} from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import type { RoleName } from "../../foundation/theme";

/** `md.comp.search-view.*` — the SearchView's PUBLIC value contract, declared
 * BEFORE its defaults. The single source for the component read
 * (`useCompTokens<SearchViewTokenContract>`), the resolver tree
 * (`SearchViewTokenTree`), the app's `md.comp.search-view.*` and its
 * overrides; the defaults below are CHECKED against it, never inferred back
 * from `typeof SEARCH_VIEW_TOKENS`. */
export interface SearchViewTokenContract {
  /** The header stage / docked panel fill → View `backgroundColor` (its
   * only consumer). */
  container: AnimatedColor;
  /** The full-screen results area behind the bar → View `backgroundColor`
   * only. */
  background: AnimatedColor;
  /** The divided style's bar/results separator → View `backgroundColor`
   * only. */
  divider: AnimatedColor;
  scrim: {
    /** Static: the resolver composes it with the opacity below via
     * `withAlpha` at read time. */
    color: StaticColor;
    /** androidx ScrimTokens.ContainerOpacity = 0.32 (the JSON's scrim
     * block). */
    opacity: number;
  };
  header: {
    /** The query text — the Input's animatable Text `color` (its only
     * consumer). */
    inputText: AnimatedColor;
    /** Static: the query placeholder reads `placeholderColor`. */
    supportingText: StaticColor;
    /** Static: the Canvas-drawn Icon's paint color. */
    leadingIcon: StaticColor;
    /** Static: the Icon paint + the action targets' `withAlpha`/ripple/ink
     * layers. */
    trailingIcon: StaticColor;
  };
}

/** A reference to a system color role. Returning the NODE (not its value) is
 * what keeps the token a live reference instead of a copied string. STATIC:
 * the scrim is `withAlpha`-composited and the header icons paint on the
 * static `Icon` API (the trailing one also runs the action targets' state
 * machinery). */
function color(role: RoleName): (md: BaseTheme) => TokenNode<StaticColor> {
  return (md) => md.sys.color[role];
}

/** A reference whose consumed slot is a View `backgroundColor`/`borderColor`
 * or a Text `color` — nsh animates all three, so the node passes through
 * unchanged. */
function animatedColor(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/** `md.comp.search-view.*` — the SearchView's token definitions, CHECKED
 * against the contract above (a wrong or missing default is a compile
 * error; the public type never comes from `typeof SEARCH_VIEW_TOKENS`). */
export const SEARCH_VIEW_TOKENS: ComponentDefaults<SearchViewTokenContract> = {
  // The header stage / docked panel fills (View backgrounds).
  container: animatedColor("surfaceContainerHigh"),
  // The full-screen results area behind the bar (a View background).
  background: animatedColor("surfaceContainerLow"),
  // The divided style's bar/results separator (a View background).
  divider: animatedColor("outline"),
  scrim: {
    // STATIC: composed with the opacity below via `withAlpha`.
    color: color("scrim"),
    // androidx ScrimTokens.ContainerOpacity = 0.32 (the JSON's scrim block).
    opacity: 0.32,
  },
  header: {
    // The query text — the Input's animatable Text `color`.
    inputText: animatedColor("onSurface"),
    // STATIC: the query placeholder reads placeholderTextColor.
    supportingText: color("onSurfaceVariant"),
    // STATIC: the Icon paint.
    leadingIcon: color("onSurface"),
    // STATIC: the Icon paint + the action targets' withAlpha/ripple/ink.
    trailingIcon: color("onSurfaceVariant"),
  },
};

/** The SearchView token tree's type (what ./search-view's color resolver
 * reads) — from the explicit contract, never inferred from the defaults'
 * narrow expressions. */
export type SearchViewTokenTree = ComponentTokenTree<SearchViewTokenContract>;
