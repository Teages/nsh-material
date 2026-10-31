/**
 * The Split Button's component tokens (md.comp.split-button.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("primary")` → `sys.color.primary`, resolved in the scope that
 * reads the split button) or an explicit DERIVATION (`layer("onSurface", 0.38)`
 * → the disabled content). Sizes, shapes, elevation, the menu-icon offsets and
 * the motion rows stay design data in ./tokens.json — the color
 * tables are not in the JSON any more.
 *
 * ## Where the tables come from
 *
 * The hub's split-button page defines NO new color tokens: "Split buttons use
 * the same colors and state layers as buttons", and "the split button color
 * doesn't change when selected — only a state layer is applied". The four
 * configurations therefore reuse the CURRENT md.comp.button.* sets' unselected
 * rows (hub `components/split-button/specs.md` snapshot 2026-05-21 +
 * `components/buttons/specs.md`, cross-checked against androidx material3
 * tokens v0_11_0 `ButtonTokens.kt`/`{Filled,FilledTonal,Elevated,Outlined}
 * ButtonTokens.kt` and `SplitButton.kt`). The hub wins on conflicts; deltas are
 * recorded here, never silently merged.
 *
 * - **filled / tonal / elevated**: disabled container `on-surface` @0.10,
 *   disabled content `on-surface` @0.38 (hub). androidx v0_11_0 uses
 *   `OnSurfaceVariant` @0.38 for the disabled content — the hub says
 *   on-surface, hub applied (the same ruling as ./button-tokens.ts).
 * - **outlined**: the border is `outline-variant` (baseline M3 used
 *   `md-outline`; the hub token supersedes it — the pre-rebuild build used
 *   md-outline and the rebuild corrected it). Unlike the button set, the split
 *   button's disabled outlined border stays `outline-variant` at FULL alpha per
 *   the hub token; androidx dims it — recorded delta, hub applied.
 * - **divider (recorded approximation, NOT an official token)**: no snapshot
 *   defines a divider color. The pre-rebuild approximation is transcribed as
 *   tokens: filled/tonal/elevated use the variant's content color @20%,
 *   outlined uses `md-outline` at full alpha, and every variant's disabled
 *   divider is `on-surface` @0.12 (the md.sys disabled container opacity). It
 *   is rendered as the 1pt hairline of the joined-pill treatment.
 * - **joined-pill deviation (kept, visual only)**: the hub lays the two buttons
 *   side by side with a 2dp between-space; this component joins them under one
 *   pill with that hairline divider. No color token changes because of it.
 * - **state layers**: hover 8% / focus 10% / pressed 10% of the content color
 *   (`md.sys.state.*`), resolved through STATE_LAYER_OPACITY in ./theme — never
 *   duplicated here. No per-state color row exists: only the layer changes.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.split-button.<filled|tonal|elevated|outlined>.
 *       {container,content,stateLayer,outline,divider}
 *   md.comp.split-button.<variant>.disabled.
 *       {container,content,outline,divider}
 *
 * `container` accepts null (the outlined variant's transparent rest container,
 * and its disabled container); `outline` accepts null (every non-outlined
 * variant, enabled and disabled). The disabled rows color no `stateLayer` (the
 * engine skips hover/focus/active while disabled); the resolver reports the
 * variant's enabled layer for completeness.
 *
 * ## Leaf contracts
 *
 * The PUBLIC value contract is `SplitButtonVariantTokenContract` /
 * `SplitButtonTokenContract` below (declared before the defaults;
 * `SPLIT_BUTTON_TOKENS` is checked against them). The border and divider
 * leaves are the set's ANIMATED slots: `outline` (enabled and disabled)
 * lands only on the joined pill frame's View `borderColor`, and EVERY
 * variant's `divider` — the outlined plain reference AND the
 * filled/tonal/elevated `layer()` approximations — lands only on the
 * hairline divider View's `backgroundColor`, so a theme override may supply
 * an `AnimatedNode` on any of them (a derived DEFAULT does not constrain its
 * slot). Every other leaf stays `StaticColor`: the containers (disabled
 * included — `stateLayerBackground` reads whatever container the state
 * resolves to) feed the hover/focus composites, the content feeds the
 * Canvas-drawn icons beside the label Text, and the state layer goes
 * through `withAlpha` (the Android ripple) and the ripple ink.
 */

import { derive } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenTree,
  Derive,
  StaticColor,
} from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import { withAlpha } from "../../foundation/theme";
import type { RoleName } from "../../foundation/theme";

/** One configuration's PUBLIC value contract (the override surface of
 * `md.comp.split-button.<variant>.*`). Declared BEFORE the defaults; see the
 * header's leaf-contracts note for the per-slot classification. */
export interface SplitButtonVariantTokenContract {
  /** Static: the segment View `backgroundColor` is only one consumer — the
   * hover/focus `stateLayerBackground(...)` composite reads it too. `null` =
   * the outlined variant's transparent rest container. */
  container: StaticColor | null;
  /** Static: the Canvas-drawn Icon color beside the label Text. */
  content: StaticColor;
  /** Static: `withAlpha` (the Android ripple color) and the ripple ink. */
  stateLayer: StaticColor;
  /** The joined pill frame's View `borderColor` (its only consumer);
   * `null` = no border (every non-outlined variant). */
  outline: AnimatedColor | null;
  /** The hairline divider View's `backgroundColor` (its only consumer). */
  divider: AnimatedColor;
  disabled: {
    /** Static: the disabled fill also flows through the
     * `stateLayerBackground(...)` composite (`layerBg` reads the resolver's
     * container row). `null` = the outlined variant stays transparent. */
    container: StaticColor | null;
    /** Static: the Canvas-drawn Icon color beside the label Text. */
    content: StaticColor;
    /** The disabled border → View `borderColor` only; `null` = none. */
    outline: AnimatedColor | null;
    /** The disabled divider → the hairline View `backgroundColor` only. */
    divider: AnimatedColor;
  };
}

/** `md.comp.split-button.*` — the Split Button family's PUBLIC value
 * contract, the single source for the component read
 * (`useCompTokens<SplitButtonTokenContract>`), the resolver tree
 * (`SplitButtonTokenTree`), the app's `md.comp.split-button.*` and its
 * overrides. Never derived from `typeof SPLIT_BUTTON_TOKENS`. */
export interface SplitButtonTokenContract {
  filled: SplitButtonVariantTokenContract;
  tonal: SplitButtonVariantTokenContract;
  elevated: SplitButtonVariantTokenContract;
  outlined: SplitButtonVariantTokenContract;
}

/** A reference to a system color role. Returning the NODE (not its value) is
 * what keeps the token a live reference instead of a copied string. STATIC:
 * the containers feed the `stateLayerBackground(...)` composites and the
 * content feeds the Canvas-drawn icons. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<StaticColor> {
  return (md) => md.sys.color[role];
}

/** A reference whose consumed slot accepts an `AnimatedNode` — the outlined
 * border (View `borderColor`) and its divider (View `backgroundColor`).
 * The node passes through unchanged. */
function animatedColor(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/** A system role at an opacity — a derivation, because it composes two tokens
 * (the disabled rows and the divider approximation). */
function layer(role: RoleName, opacity: number): Derive<StaticColor> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/** The disabled pair every variant shares: container on-surface @0.10, content
 * on-surface @0.38 (md.comp.button.*.disabled.*). */
const DISABLED_CONTAINER = layer("onSurface", 0.1);
const DISABLED_CONTENT = layer("onSurface", 0.38);

/** The disabled divider approximation every variant shares (on-surface @0.12
 * = the md.sys disabled container opacity). */
const DISABLED_DIVIDER = layer("onSurface", 0.12);

/** `md.comp.split-button.*` — the Split Button's token definitions, CHECKED
 * against the contract above (a wrong or missing default is a compile
 * error; the public type never comes from `typeof SPLIT_BUTTON_TOKENS`). */
export const SPLIT_BUTTON_TOKENS: ComponentDefaults<SplitButtonTokenContract> = {
  filled: {
    container: color("primary"),
    content: color("onPrimary"),
    stateLayer: color("onPrimary"),
    outline: null,
    // No official divider token — the content color at 20%.
    divider: layer("onPrimary", 0.2),
    disabled: {
      container: DISABLED_CONTAINER,
      content: DISABLED_CONTENT,
      outline: null,
      divider: DISABLED_DIVIDER,
    },
  },
  tonal: {
    container: color("secondaryContainer"),
    content: color("onSecondaryContainer"),
    stateLayer: color("onSecondaryContainer"),
    outline: null,
    divider: layer("onSecondaryContainer", 0.2),
    disabled: {
      container: DISABLED_CONTAINER,
      content: DISABLED_CONTENT,
      outline: null,
      divider: DISABLED_DIVIDER,
    },
  },
  elevated: {
    container: color("surfaceContainerLow"),
    content: color("primary"),
    stateLayer: color("primary"),
    outline: null,
    divider: layer("primary", 0.2),
    disabled: {
      container: DISABLED_CONTAINER,
      content: DISABLED_CONTENT,
      outline: null,
      divider: DISABLED_DIVIDER,
    },
  },
  outlined: {
    // The outlined variant draws no container (transparent).
    container: null,
    content: color("onSurfaceVariant"),
    stateLayer: color("onSurfaceVariant"),
    outline: color("outlineVariant"),
    // md-outline at full alpha (the no-token approximation).
    divider: animatedColor("outline"),
    disabled: {
      container: null,
      content: DISABLED_CONTENT,
      // The hub token keeps the border at full alpha while disabled.
      outline: animatedColor("outlineVariant"),
      divider: DISABLED_DIVIDER,
    },
  },
};

/** The Split Button token tree's type (what the color resolver reads) — from
 * the explicit contract, never inferred from the defaults' narrow
 * expressions. */
export type SplitButtonTokenTree = ComponentTokenTree<SplitButtonTokenContract>;
