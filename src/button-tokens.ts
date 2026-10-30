/**
 * The Button family's component tokens (md.comp.button.*) — the token
 * DEFINITIONS, in the three default forms ./component-tokens documents:
 * literals, references (`(md) => md.sys.color.x`, type-locked to `ref`/`sys`)
 * and derivations (`derive((md) => …)` for the alpha-composited disabled rows).
 *
 * The role selection below is a direct transcription of the color tables in
 * ./tokens/button.json (which stays the design-data source of record, with its
 * cited hub/androidx sources and the recorded deltas). This file turns each
 * row into a token path:
 *
 *   md.comp.button.filled.container            → sys.color.primary
 *   md.comp.button.filled.content              → sys.color.on-primary
 *   md.comp.button.filled.disabled.container   → on-surface @ 0.10 (derived)
 *   md.comp.button.filled.disabled.content     → on-surface @ 0.38 (derived)
 *   md.comp.button.outlined.toggle.selected.container → sys.color.inverse-surface
 *
 * Paths are stable, so a theme can restyle ONE leaf
 * (`comp.button.filled.container: "#B00020"`) and every other leaf keeps
 * following the system roles.
 */

import type { ButtonVariant } from "./button";
import { defineComponentTokens, derive } from "./component-tokens";
import type { ComponentTokenTree } from "./component-tokens";
import type { Derive, TokenDefault } from "./component-tokens";
import type { BaseTheme, TokenNode } from "./material-theme";
import { withAlpha } from "./theme";
import type { ElevationLevel, RoleName } from "./theme";
import buttonData from "./tokens/button.json";

/** One toggle-state color row (toggle.unselected / toggle.selected): the
 * container/content/state-layer triple, an optional outline (only the outlined
 * rows carry one; null = the fill replaces the border) and an optional
 * disabled-container override (only the selected outlined toggle has one — it
 * fills when it disables selected). */
interface ToggleStateData {
  container: RoleName | null;
  content: RoleName;
  stateLayer: RoleName;
  outlineColor?: RoleName | null;
  disabledContainer?: { color: RoleName; opacity: number } | null;
}

/** The color columns of one variant row in ./tokens/button.json (the size,
 * shape and elevation columns are read directly by ./button). */
export interface VariantData extends ToggleStateData {
  disabledContainer: { color: RoleName; opacity: number } | null;
  disabledContent: { color: RoleName; opacity: number };
  disabledOutline?: { color: RoleName } | null;
  /** The elevation column, read directly by ./button (elevation is not a
   * component TOKEN yet — it stays a style decision of the renderer). */
  elevation: {
    rest: ElevationLevel;
    focus: ElevationLevel;
    pressed: ElevationLevel;
    disabled?: ElevationLevel;
  };
  toggle?: { unselected: ToggleStateData; selected: ToggleStateData } | null;
}

/** The design data, typed (JSON values arrive widened; the cast documents the
 * schema, which the token tests review). */
export const BUTTON_VARIANTS = buttonData.variant as unknown as Record<
  ButtonVariant,
  VariantData
>;

/** A color token default: a literal, a reference, or a derivation. */
type ColorDefault = TokenDefault<string | null>;

/** One resolved row's four color slots (content and the state layer are never
 * transparent, so only the container and the outline admit null). */
interface RowDefaults {
  container: ColorDefault;
  content: TokenDefault<string>;
  stateLayer: TokenDefault<string>;
  outline: ColorDefault;
}

/** A reference to a system color role. Returning the NODE (not its value) is
 * what keeps the token a live reference instead of a copied string. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<string> {
  return (md) => md.sys.color[role];
}

/** A system role at an opacity — a derivation, because it composes two tokens. */
function layer(role: RoleName, opacity: number): Derive<string> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/**
 * The four color slots of one (variant, toggle state, disabled) combination —
 * the same selection rules ./button used before the token split, now producing
 * token defaults instead of resolved values.
 */
function defaultsFor(
  variant: ButtonVariant,
  state: { selected?: boolean; disabled?: boolean },
): RowDefaults {
  const v = BUTTON_VARIANTS[variant];
  const row: ToggleStateData =
    state.selected !== undefined && v.toggle
      ? state.selected
        ? v.toggle.selected
        : v.toggle.unselected
      : v;

  if (state.disabled) {
    // Disabled rows are shared across the toggle states except where a toggle
    // state carries its own container (the selected outlined toggle fills
    // on-surface@0.1 instead of staying transparent).
    const dc = row.disabledContainer ?? v.disabledContainer;
    return {
      container: dc === null ? null : layer(dc.color, dc.opacity),
      content: layer(v.disabledContent.color, v.disabledContent.opacity),
      stateLayer: color(row.stateLayer),
      outline:
        variant === "outlined" && dc === null && row.outlineColor !== null
          ? color(row.outlineColor ?? v.outlineColor ?? "outlineVariant")
          : null,
    };
  }
  return {
    container: row.container === null ? null : color(row.container),
    content: color(row.content),
    stateLayer: color(row.stateLayer),
    // A selected outlined toggle's fill replaces the border (no selected
    // outline rows in the hub set; androidx drops the border when checked).
    outline:
      variant === "outlined" && row.outlineColor !== null
        ? color(row.outlineColor ?? v.outlineColor ?? "outlineVariant")
        : null,
  };
}

/** Every color token of one variant: the resting row plus its disabled and
 * toggle rows. `toggle.on` is the data's own switch — there is no toggle text
 * button (the hub states it), so `selected` stays a no-op there. */
function variantTokens(variant: ButtonVariant) {
  const v = BUTTON_VARIANTS[variant];
  return {
    ...defaultsFor(variant, {}),
    disabled: defaultsFor(variant, { disabled: true }),
    toggle: {
      on: v.toggle !== null && v.toggle !== undefined,
      unselected: defaultsFor(variant, { selected: false }),
      unselectedDisabled: defaultsFor(variant, { selected: false, disabled: true }),
      selected: defaultsFor(variant, { selected: true }),
      selectedDisabled: defaultsFor(variant, { selected: true, disabled: true }),
    },
  };
}

/** `md.comp.button.*` — the Button family's token definitions. */
export const BUTTON_TOKENS = defineComponentTokens("button", {
  filled: variantTokens("filled"),
  tonal: variantTokens("tonal"),
  elevated: variantTokens("elevated"),
  outlined: variantTokens("outlined"),
  text: variantTokens("text"),
});

/** The Button token tree's type (what ./button's color resolver reads). */
export type ButtonTokenTree = ComponentTokenTree<typeof BUTTON_TOKENS.def>;
