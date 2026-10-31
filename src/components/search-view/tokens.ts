/**
 * The SearchView's component tokens (md.comp.search-view.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("surfaceContainerHigh")` → `sys.color.surfaceContainerHigh`,
 * resolved in the scope that reads the view); the docked scrim's OPACITY is a
 * literal copied from androidx's ScrimTokens (0.32). Geometry (header heights,
 * the full-screen/docked shapes and size budgets, the 12dp contained stage
 * margins, the divider thickness and motion) stays in
 * ./tokens/search-view.json; the color tables are not in the JSON any more.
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

import { defineComponentTokens } from "../../foundation/component-tokens";
import type { ComponentTokenTree } from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import type { RoleName } from "../../foundation/theme";

/** A reference to a system color role. Returning the NODE (not its value) is
 * what keeps the token a live reference instead of a copied string. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<string> {
  return (md: BaseTheme) => md.sys.color[role];
}

/** `md.comp.search-view.*` — the SearchView's token definitions. */
export const SEARCH_VIEW_TOKENS = defineComponentTokens("search-view", {
  container: color("surfaceContainerHigh"),
  background: color("surfaceContainerLow"),
  divider: color("outline"),
  scrim: {
    color: color("scrim"),
    // androidx ScrimTokens.ContainerOpacity = 0.32 (the JSON's scrim block).
    opacity: 0.32,
  },
  header: {
    inputText: color("onSurface"),
    supportingText: color("onSurfaceVariant"),
    leadingIcon: color("onSurface"),
    trailingIcon: color("onSurfaceVariant"),
  },
});

/** The SearchView token tree's type (what ./search-view's color resolver reads). */
export type SearchViewTokenTree = ComponentTokenTree<typeof SEARCH_VIEW_TOKENS.def>;
