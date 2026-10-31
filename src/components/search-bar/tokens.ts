/**
 * The SearchBar's component tokens (md.comp.search-bar.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("onSurface")` → `sys.color.onSurface`, resolved in the scope
 * that reads the bar); the state-layer OPACITIES are literals copied from the
 * sys state tokens (hover 0.08 / pressed 0.1, sys.json
 * state.stateLayerOpacity). Per-leaf typing: `inputText` lands on the
 * Input's animatable Text `color` (`animatedColor(...)` — an override may
 * supply an AnimatedNode); everything else feeds a static consumer — the
 * hover composite `blend`s the state layer into the fill, the trailing
 * actions run the layer through the Android ripple / `ripple.ink` /
 * `withAlpha` state machinery, the icons draw on the static `Icon` paint,
 * the query placeholder reads the non-animatable `placeholderTextColor`, and
 * the recorded-not-applied focus indicator has no animated slot — so those
 * leaves stay `color(...)` (`StaticColor`). Geometry (56dp pill, level3
 * elevation, the contained/divided spacing rows and the margin morph) stays
 * in ./tokens.json; the color tables are not in the JSON any more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the MD3 search-bar token set (hub
 * `components/search/specs.md` snapshot 2026-05-21, cross-checked against
 * androidx material3 `SearchBar.kt` + `tokens/SearchBarTokens.kt` v0_210).
 * The hub wins on conflicts; deltas are recorded here:
 *
 * - **leading icon**: on-surface (the legacy build drew on-surface-variant;
 *   hub + androidx agree on on-surface).
 * - **trailing icon / supporting text**: on-surface-variant; input text
 *   on-surface; both body-large (typescale stays in the JSON).
 * - **hover layer**: on-surface at the sys hover opacity, pre-composited into
 *   the opaque surface-container-high fill (flat blend — no overlay child).
 * - **pressed layer**: on-surface at the sys pressed opacity. The BAR itself
 *   is not a press target (it hosts a live input), so the pressed rows apply
 *   to its interactive CHILDREN — the trailing action/target layers ride the
 *   trailing-icon content color, not this bar-level token.
 * - **focus indicator**: secondary, transcribed but NOT rendered — the sys
 *   thickness/offset values are absent from both snapshots (the JSON's focus
 *   block records the sys-values gap). Exposed as a token because the color
 *   resolver reports it.
 * - **deprecated surface tint**: the hub's container.surface-tint-layer.color
 *   row is deprecated (opacity-based → tonal surfaces); the container color
 *   row is the applied treatment, so no tint token exists.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.search-bar.container
 *   md.comp.search-bar.hover.{stateLayer,opacity}
 *   md.comp.search-bar.pressed.{stateLayer,opacity}
 *   md.comp.search-bar.{leadingIcon,trailingIcon,inputText,supportingText}
 *   md.comp.search-bar.focusIndicator
 */

import type { AnimatedColor, ComponentTokenTree, StaticColor } from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import type { RoleName } from "../../foundation/theme";

/** A reference to a system color role. Returning the NODE (not its value) is
 * what keeps the token a live reference instead of a copied string. STATIC:
 * icons paint on the static `Icon` API, the state layers run through
 * `withAlpha`/`blend`/the ripples, and the placeholder reads the non-
 * animatable `placeholderTextColor`. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<StaticColor> {
  return (md: BaseTheme) => md.sys.color[role];
}

/** A reference whose consumed slot is animatable — the query text rides the
 * Input's Text `color`. */
function animatedColor(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md: BaseTheme) => md.sys.color[role];
}

/** `md.comp.search-bar.*` — the SearchBar's token definitions. */
export const SEARCH_BAR_TOKENS = {
  // STATIC: the hover composite `blend`s the state layer into this fill.
  container: color("surfaceContainerHigh"),
  hover: {
    // STATIC: the blend input.
    stateLayer: color("onSurface"),
    // md.sys.state.hover.state-layer-opacity (sys.json: 0.08).
    opacity: 0.08,
  },
  pressed: {
    // Recorded rows — the pressed indication rides the trailing actions'
    // own content-color machinery (see the header); no animated slot.
    stateLayer: color("onSurface"),
    // md.sys.state.pressed.state-layer-opacity (sys.json: 0.1).
    opacity: 0.1,
  },
  // STATIC: the Icon paint takes a ColorValue.
  leadingIcon: color("onSurface"),
  // STATIC: the Icon paint AND the actions' ripple/withAlpha/ink layers.
  trailingIcon: color("onSurfaceVariant"),
  // The query text — the Input's animatable Text `color`.
  inputText: animatedColor("onSurface"),
  // STATIC: the query placeholder reads placeholderTextColor (not
  // animatable).
  supportingText: color("onSurfaceVariant"),
  // Transcribed, not applied to the render (see the header) — no animated
  // slot exists.
  focusIndicator: color("secondary"),
};

/** The SearchBar token tree's type (what ./search-bar's color resolver reads). */
export type SearchBarTokenTree = ComponentTokenTree<typeof SEARCH_BAR_TOKENS>;
