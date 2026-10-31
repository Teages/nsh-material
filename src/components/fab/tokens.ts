/**
 * The FAB family's component tokens (md.comp.fab.*).
 *
 * These are the token DEFINITIONS: every enabled leaf is a REFERENCE to a
 * system role (`color("primaryContainer")` → `sys.color.primaryContainer`,
 * resolved in the scope that reads the FAB); the disabled pair is an explicit
 * DERIVATION (`layer("onSurface", 0.12)` / `… 0.38`). The public value
 * contract (`FabTokenContract`) is declared before the defaults and every leaf
 * is checked against it. Sizes, shapes, elevation
 * and the press/motion behavior stay in ./tokens.json — the color columns
 * are not in that JSON any more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the MD3 Expressive FAB token sets (hub
 * `components/floating-action-button/specs.md` + `components/extended-fab/
 * specs.md` snapshots 2026-05-18, cross-checked against androidx material3
 * FloatingActionButton.kt v0_11_0). The hub wins on conflicts; deltas are
 * recorded here, never silently merged:
 *
 * - **API names predate the Expressive rename**: the hub's DEFAULT color style
 *   is `md.comp.fab.primary-container` ("Primary container & On primary
 *   container (default)"); the API's `primary` colorway means that set. Same
 *   for `secondary`/`tertiary` (`*-container`). `surface` is the baseline
 *   surface style (hub: "Not recommended with expressive FABs") and keeps a
 *   level-3 container elevation — NOT the optional lowered rows (see below).
 * - **androidx**: FloatingActionButtonDefaults.containerColor resolves through
 *   FabPrimaryContainerTokens.ContainerColor (and the per-set equivalents);
 *   elevation() defaults come from the same (unvendored) token files. The Kt
 *   defaults agree with the hub rows quoted here.
 * - **disabled has NO hub token rows** in any FAB set, and hub accessibility
 *   says "Don't disable the FAB. If the action represented in the FAB is
 *   unavailable, the FAB shouldn't appear." The `disabled` prop stays for API
 *   compatibility (fab-menu); the treatment is the md.sys.state defaults
 *   (container on-surface @0.12, content @0.38), matching the pre-rebuild
 *   classes. The level-0 disabled elevation is NOT a hub token either — it
 *   follows the Button comp-set precedent and lives in ./tokens.json.
 * - **surface elevation delta**: the legacy build applied level 1 to the whole
 *   surface colorway. The hub's surface `container.elevation` is level 3 (the
 *   lowered L1/L2 rows are OPTIONAL and `notExposed`);
 *   androidx `loweredElevation()` (L1/L2) matches those optional rows, not the
 *   default. The hub default is applied; the elevation lives in
 *   ./tokens.json.
 * - **not transcribed**: `md.comp.fab.surface.container.surface-tint-layer.color`
 *   (md.sys.color.surface-tint) — the hub marks it deprecated (opacity-based →
 *   tonal surfaces update); surfaces use the container role directly.
 * - **not exposed** (recorded, not defined here): the NEW plain
 *   primary/secondary/tertiary color styles
 *   (`md.comp.fab.(primary|secondary|tertiary)`) — container
 *   `sys.color.(primary|secondary|tertiary)`, content
 *   `sys.color.on-(primary|secondary|tertiary)`, state layer the same on-*
 *   color. The API's "primary/secondary/tertiary" names are taken by the
 *   container colorways (the hub's renamed defaults); one name carrying both
 *   meanings would break every existing caller. ./tokens.json
 *   `notExposed.plainColorStyles` keeps the rest of the record.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.fab.<primary|secondary|tertiary|surface>.
 *       {container,content,stateLayer,disabledContainer,disabledContent}
 *
 * The colorway is the `variant` prop; `stateLayer` always equals `content`
 * (hub FAB states: "the state layer color is the same as the icon color").
 *
 * ## Animated slots (AnimatedNode-capable leaves)
 *
 * NONE — the 2026-10-31 per-leaf audit (joint with ./fab-menu, which reads
 * this same tree through `fabMenuAnchorColors`) kept the whole table
 * `StaticColor`: the container feeds the pre-composited `blend(...)`
 * hover/focus state-layer backgrounds in both components (and the
 * [[AnimatedFab]] draws it through the JS Canvas `fillStyle` path), the
 * content feeds the Canvas-drawn icon beside the label Text, the state
 * layer goes through `withAlpha` (the Android ripple color) and the
 * ripple ink, and the disabled pair is a `withAlpha` derivation (the
 * Dialog scrim ruling) — the declared contract keeps every leaf
 * `StaticColor`.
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
  return (md: BaseTheme) => md.sys.color[role];
}

/** A system role at an opacity — a derivation, because it composes two tokens
 * (the md.sys.state disabled set: on-surface @0.12 / @0.38). */
function layer(role: RoleName, opacity: number): Derive<string> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/** The disabled container/content pair every colorway shares
 * (md.comp.fab.*.disabled container/content — md.sys.state defaults; no
 * disabled rows exist in any hub FAB set, see the header). */
const DISABLED_CONTAINER = layer("onSurface", 0.12);
const DISABLED_CONTENT = layer("onSurface", 0.38);

/** One colorway's rows: the container/content pair, the state layer (the
 * content color in every FAB set) and the shared disabled pair. */
function colorway(container: RoleName, content: RoleName) {
  return {
    container: color(container),
    content: color(content),
    stateLayer: color(content),
    disabledContainer: DISABLED_CONTAINER,
    disabledContent: DISABLED_CONTENT,
  };
}

/**
 * The FAB family's PUBLIC value contract, declared BEFORE the defaults.
 *
 * Every leaf has a static consumer: the containers feed `blend(...)` and the
 * AnimatedFab's JS Canvas `fillStyle`, the content paints through the Icon's
 * Canvas color beside the label Text, the state layer goes through `withAlpha`
 * and the ripple ink, and the disabled pair is a `withAlpha` derivation.
 */
export interface FabColorwayTokenContract {
  container: StaticColor;
  content: StaticColor;
  stateLayer: StaticColor;
  disabledContainer: StaticColor;
  disabledContent: StaticColor;
}

export interface FabTokenContract {
  primary: FabColorwayTokenContract;
  secondary: FabColorwayTokenContract;
  tertiary: FabColorwayTokenContract;
  surface: FabColorwayTokenContract;
}

/** `md.comp.fab.*` — the FAB family's token definitions, checked against the
 * contract above. */
export const FAB_TOKENS: ComponentDefaults<FabTokenContract> = {
  // md.comp.fab.primary-container.* — the hub's DEFAULT color style.
  primary: colorway("primaryContainer", "onPrimaryContainer"),
  // md.comp.fab.secondary-container.*
  secondary: colorway("secondaryContainer", "onSecondaryContainer"),
  // md.comp.fab.tertiary-container.*
  tertiary: colorway("tertiaryContainer", "onTertiaryContainer"),
  // md.comp.fab.surface.* — baseline style; icon.color = primary.
  surface: colorway("surfaceContainerHigh", "primary"),
};

/** The FAB token tree's type (what ./fab's color resolver reads) — from the
 * declared contract, never inferred from the defaults' narrow expressions. */
export type FabTokenTree = ComponentTokenTree<FabTokenContract>;
