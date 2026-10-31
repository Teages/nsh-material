/**
 * The SearchBar's component tokens (md.comp.search-bar.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("onSurface")` → `sys.color.onSurface`, resolved in the scope
 * that reads the bar); the state-layer OPACITIES are literals copied from the
 * sys state tokens (hover 0.08 / pressed 0.1, sys.json
 * state.stateLayerOpacity). Leaf contracts: the PUBLIC value contract is
 * `SearchBarTokenContract` below (declared before the defaults;
 * `SEARCH_BAR_TOKENS` is checked against it). `inputText` lands on the
 * Input's animatable Text `color` (`AnimatedColor` — an override may supply
 * an AnimatedNode); everything else feeds a static consumer — the hover
 * composite `blend`s the state layer into the fill, the trailing actions run
 * the layer through the Android ripple / `ripple.ink` / `withAlpha` state
 * machinery, the icons draw on the static `Icon` paint, the query placeholder
 * reads the non-animatable `placeholderTextColor`, and the recorded-not-
 * applied pressed/focus rows have no animated slot — so those leaves stay
 * `StaticColor`. Geometry (56dp pill, level3 elevation, the contained/divided
 * spacing rows and the margin morph) stays in ./tokens.json; the color
 * tables are not in the JSON any more.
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

import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenTree,
  StaticColor,
} from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import type { RoleName } from "../../foundation/theme";

/** `md.comp.search-bar.*` — the SearchBar's PUBLIC value contract, declared
 * BEFORE its defaults. The single source for the component read
 * (`useCompTokens<SearchBarTokenContract>`), the resolver tree
 * (`SearchBarTokenTree`), the app's `md.comp.search-bar.*` and its
 * overrides; the defaults below are CHECKED against it, never inferred back
 * from `typeof SEARCH_BAR_TOKENS`. */
export interface SearchBarTokenContract {
  /** Static: the pill View `backgroundColor` is only one consumer — the
   * hover composite `blend(...)`s the state layer into this fill. */
  container: StaticColor;
  hover: {
    /** Static: the `blend(...)` input. */
    stateLayer: StaticColor;
    /** md.sys.state.hover.state-layer-opacity (sys.json: 0.08). */
    opacity: number;
  };
  pressed: {
    /** Static: a recorded row with no applied consumer — the pressed
     * indication rides the trailing actions' own content-color machinery,
     * which composes through `withAlpha` (no animated slot). */
    stateLayer: StaticColor;
    /** md.sys.state.pressed.state-layer-opacity (sys.json: 0.1). */
    opacity: number;
  };
  /** Static: the Canvas-drawn Icon's paint color. */
  leadingIcon: StaticColor;
  /** Static: the Icon paint AND the trailing actions' ripple / `withAlpha`
   * / ink layers. */
  trailingIcon: StaticColor;
  /** The query text — the Input's animatable Text `color` (its only
   * consumer). */
  inputText: AnimatedColor;
  /** Static: the query placeholder reads `placeholderColor` (not
   * animatable). */
  supportingText: StaticColor;
  /** Static: transcribed, not applied to the render (see the header) — no
   * animated slot exists. */
  focusIndicator: StaticColor;
}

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
  return (md) => md.sys.color[role];
}

/** `md.comp.search-bar.*` — the SearchBar's token definitions, CHECKED
 * against the contract above (a wrong or missing default is a compile
 * error; the public type never comes from `typeof SEARCH_BAR_TOKENS`). */
export const SEARCH_BAR_TOKENS: ComponentDefaults<SearchBarTokenContract> = {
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

/** The SearchBar token tree's type (what ./search-bar's color resolver
 * reads) — from the explicit contract, never inferred from the defaults'
 * narrow expressions. */
export type SearchBarTokenTree = ComponentTokenTree<SearchBarTokenContract>;
