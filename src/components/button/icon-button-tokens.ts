/**
 * The IconButton family's component tokens (md.comp.icon-button.*).
 *
 * Token DEFINITIONS: every color leaf is a REFERENCE to a system role
 * (`color("primary")` → `sys.color.primary`, resolved in the scope that reads
 * the button) or an explicit DERIVATION (`layer("onSurface", 0.38)` → the
 * disabled content). Sizes, width configurations, shapes and springs stay in
 * ./icon-button.json; the color tables are not in the JSON any more.
 *
 * ## Sources and deltas
 *
 * Hub `components/icon-buttons/specs.md` (snapshot 2026-05-21), cross-checked
 * against androidx material3 tokens v0_11_0
 * (`{Standard,Filled,FilledTonal,Outlined}IconButtonTokens.kt` +
 * `IconButton.kt`). The hub wins on conflicts:
 *
 * - **standard** has NO container tokens at rest — the hub's states section says
 *   the standard container is "invisible at rest, but visible when the state
 *   layer is applied", and its disabled image is captioned "Disabled (10% state
 *   layer)". The 0.10 on-surface disabled container is transcribed from that
 *   caption; androidx renders a transparent disabled container (delta).
 * - **filled** agrees with androidx on every row. NOTE: it differs from the
 *   DEPRECATED `md.comp.filled-icon-button` set (surface-container-highest
 *   unselected container, primary unselected icon) the legacy implementation
 *   used.
 * - **tonal** agrees with androidx on every row.
 * - **outlined**: only the UNSELECTED state carries an outline
 *   (`outline-variant`); the selected state fills `inverse-surface` and drops
 *   the border (the fill replaces it). The disabled outline stays
 *   `outline-variant` at FULL opacity per the hub token — androidx dims it to
 *   38% (delta recorded here, hub applied). The disabled selected container is
 *   `on-surface` @0.10.
 * - **tinted** is COMPONENT-OWNED (the catalog checklist's "Tinted" example,
 *   docs/catalog-rebuild.md §6): the hub publishes exactly four color styles,
 *   so there are no tinted color rows to transcribe. The pinned-source meaning
 *   is androidx `IconButton.kt`'s documented sample pair ("IconButton with a
 *   color tint", `TintedIconButtonSample`): a standard icon button whose
 *   container is tinted via `IconButtonDefaults.iconButtonColors` — transcribed
 *   here as primary-container / on-primary-container unselected, primary /
 *   on-primary selected (the legacy rows, unchanged).
 *
 * ## Paths (the override keys)
 *
 *   md.comp.icon-button.<variant>.<unselected|selected>.
 *       {container,content,stateLayer,outline}
 *   md.comp.icon-button.<variant>.disabled.
 *       {container,selectedContainer,content,outline}
 *
 * `container`/`outline` accept null (transparent / no border). The disabled
 * rows carry BOTH containers because which one applies depends on `selected`
 * (the selected outlined toggle fills instead of going transparent).
 *
 * ## Leaf contracts
 *
 * The PUBLIC value contract is `IconButtonTokenContract` below (declared
 * before the defaults; `ICON_BUTTON_TOKENS` is checked against it). `outline`
 * is the family's only ANIMATED leaf: its sole consumer is the View's
 * `borderColor`, which nsh animates, so a theme override may supply an
 * `AnimatedNode`. Every other leaf stays `StaticColor`: the container
 * (disabled rows included — the hover/focus blend reads whatever row
 * `iconButtonColors` returns) feeds the pre-composited `blend(...)` state
 * layer backgrounds, the content feeds the Canvas-drawn icon, and the state
 * layer goes through `withAlpha` (the Android ripple color) and the ripple
 * ink.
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
import type { IconButtonVariant } from "./index";

/** One enabled row's PUBLIC value contract (the override surface of
 * `md.comp.icon-button.<variant>.<unselected|selected>.*`). Declared BEFORE
 * the defaults; see the header's leaf-contracts note for the per-slot
 * classification. */
export interface IconButtonRowContract {
  /** Static: `layeredBackground` passes it through `blend(...)`/`withAlpha`
   * for the hover/focus layers. `null` = transparent container. */
  container: StaticColor | null;
  /** Static: the Canvas-drawn icon color. */
  content: StaticColor;
  /** Static: `withAlpha` (Android ripple) and the ink ripple color. */
  stateLayer: StaticColor;
  /** The row's only animated slot → View `borderColor`; `null` = no
   * border. */
  outline: AnimatedColor | null;
}

/** The disabled row's PUBLIC value contract: both possible containers (which
 * one applies depends on `selected`), the content and the outline. */
export interface IconButtonDisabledRowContract {
  /** Static: same `blend` consumer as the enabled container. `null` =
   * transparent (the outlined unselected row). */
  container: StaticColor | null;
  /** Static: the container a DISABLED SELECTED toggle rests on (same
   * `blend`/View background path). */
  selectedContainer: StaticColor | null;
  /** Static: the Canvas-drawn icon color. */
  content: StaticColor;
  /** Animated: View `borderColor` only; `null` = no border. */
  outline: AnimatedColor | null;
}

/** One variant's enabled + disabled rows. */
export interface IconButtonVariantContract {
  unselected: IconButtonRowContract;
  selected: IconButtonRowContract;
  disabled: IconButtonDisabledRowContract;
}

/** `md.comp.icon-button.*` — the IconButton family's PUBLIC value contract,
 * the single source for the component read
 * (`useCompTokens<IconButtonTokenContract>`), the resolver tree
 * (`IconButtonTokenTree`), the app's `md.comp.icon-button.*` and its
 * overrides. Never derived from `typeof ICON_BUTTON_TOKENS`. */
export interface IconButtonTokenContract {
  standard: IconButtonVariantContract;
  filled: IconButtonVariantContract;
  tonal: IconButtonVariantContract;
  outlined: IconButtonVariantContract;
  tinted: IconButtonVariantContract;
}

/** A reference to a system color role (the NODE, not its value). */
function color(role: RoleName): (md: BaseTheme) => TokenNode<StaticColor> {
  return (md) => md.sys.color[role];
}

/** A reference whose consumed slot is the View's `borderColor` — nsh animates
 * that field, so the node passes through unchanged. */
function animatedColor(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/** A system role at an opacity — a derivation, because it composes two tokens. */
function layer(role: RoleName, opacity: number): Derive<StaticColor> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/** The shared disabled pair: container on-surface @0.10, content @0.38. */
const DISABLED_CONTAINER = layer("onSurface", 0.1);
const DISABLED_CONTENT = layer("onSurface", 0.38);

/** The disabled row every filled-container variant shares. */
const DISABLED_FILLED: ComponentDefaults<IconButtonDisabledRowContract> = {
  container: DISABLED_CONTAINER,
  selectedContainer: DISABLED_CONTAINER,
  content: DISABLED_CONTENT,
  outline: null,
};

/** The disabled row of a variant whose rest container is transparent and whose
 * border survives (outlined): the unselected state keeps its outline, the
 * selected state rests on the 0.10 container the fill would have used. */
const DISABLED_OUTLINED: ComponentDefaults<IconButtonDisabledRowContract> = {
  container: null,
  selectedContainer: DISABLED_CONTAINER,
  content: DISABLED_CONTENT,
  outline: animatedColor("outlineVariant"),
};

/** `md.comp.icon-button.*` — the IconButton family's token definitions,
 * CHECKED against the contract above (a wrong or missing default is a
 * compile error; the public type never comes from `typeof
 * ICON_BUTTON_TOKENS`). */
export const ICON_BUTTON_TOKENS: ComponentDefaults<IconButtonTokenContract> = {
  standard: {
    unselected: {
      container: null,
      content: color("onSurfaceVariant"),
      stateLayer: color("onSurfaceVariant"),
      outline: null,
    },
    selected: {
      container: null,
      content: color("primary"),
      stateLayer: color("primary"),
      outline: null,
    },
    disabled: {
      container: DISABLED_CONTAINER,
      selectedContainer: DISABLED_CONTAINER,
      content: DISABLED_CONTENT,
      outline: null,
    },
  },
  filled: {
    unselected: {
      container: color("surfaceContainer"),
      content: color("onSurfaceVariant"),
      stateLayer: color("onSurfaceVariant"),
      outline: null,
    },
    selected: {
      container: color("primary"),
      content: color("onPrimary"),
      stateLayer: color("onPrimary"),
      outline: null,
    },
    disabled: DISABLED_FILLED,
  },
  tonal: {
    unselected: {
      container: color("secondaryContainer"),
      content: color("onSecondaryContainer"),
      stateLayer: color("onSecondaryContainer"),
      outline: null,
    },
    selected: {
      container: color("secondary"),
      content: color("onSecondary"),
      stateLayer: color("onSecondary"),
      outline: null,
    },
    disabled: DISABLED_FILLED,
  },
  outlined: {
    unselected: {
      container: null,
      content: color("onSurfaceVariant"),
      stateLayer: color("onSurfaceVariant"),
      outline: animatedColor("outlineVariant"),
    },
    selected: {
      container: color("inverseSurface"),
      content: color("inverseOnSurface"),
      stateLayer: color("inverseOnSurface"),
      outline: null,
    },
    disabled: DISABLED_OUTLINED,
  },
  tinted: {
    unselected: {
      container: color("primaryContainer"),
      content: color("onPrimaryContainer"),
      stateLayer: color("onPrimaryContainer"),
      outline: null,
    },
    selected: {
      container: color("primary"),
      content: color("onPrimary"),
      stateLayer: color("onPrimary"),
      outline: null,
    },
    disabled: DISABLED_FILLED,
  },
};

/** The IconButton token tree's type (what ./button's color resolver reads) —
 * from the explicit contract, never inferred from the defaults' narrow
 * expressions. */
export type IconButtonTokenTree = ComponentTokenTree<IconButtonTokenContract>;

/** The variants, in token order (the renderer's union). */
export const ICON_BUTTON_VARIANTS = [
  "standard",
  "filled",
  "tonal",
  "outlined",
  "tinted",
] as const satisfies readonly IconButtonVariant[];

/** One variant's enabled + disabled rows (a naming aid for the resolver). */
export type IconButtonRows = IconButtonTokenContract[IconButtonVariant] & {
  readonly unselected: IconButtonRowContract;
};
