/**
 * The TextField family's component tokens (md.comp.filled-text-field.* and
 * md.comp.outlined-text-field.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("primary")` → `sys.color.primary`, resolved in the scope that
 * reads the field) or an explicit DERIVATION (`layer("onSurface", 0.38)` → a
 * disabled row). Geometry (container 56dp minimum, 4dp corners, the 1↔3dp
 * outline, the 1↔2dp indicator, icon/spacing rows, typescale) lives in
 * ./tokens.json; the color tables are not in the JSON any more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the MD3 text-field token sets (hub
 * `components/text-fields/specs.md` snapshot 2026-05-18, cross-checked against
 * androidx material3 `tokens/FilledTextFieldTokens.kt` v0_210 +
 * `tokens/OutlinedTextFieldTokens.kt` v0_103 + `TextField.kt` /
 * `OutlinedTextField.kt` / `internal/TextFieldImpl.kt`). The hub wins on
 * conflicts; deltas are recorded here:
 *
 * - **precedence**: disabled > error(focused ? errorFocus : hovered ?
 *   errorHover : error) > focus > hover > rest — androidx's `when` order with
 *   the hub's dedicated error.focus./error.hover. groups refining error +
 *   interaction. Disabled beats error: neither source carries disabled+error
 *   rows. Focus beats hover when both are active.
 * - **outlined focus ring**: the hub's 3dp row beats androidx's 2dp
 *   (`FocusOutlineWidth` / `FocusedBorderThickness`). Error alone does NOT
 *   thicken the ring (androidx's `if (focused) focused else unfocused`);
 *   error.focus reaches the focus width, every unfocused error row stays 1dp.
 * - **filled hover state layer**: the hub's hover.state-layer rows exist;
 *   androidx's token file has none. Applied as a flat pre-blended hover layer
 *   (theme.ts stateLayerBackground), never an overlay child.
 * - **error.hover**: the group shifts label/indicator/trailing-icon (and the
 *   outlined border) to on-error-container; supporting text stays error in
 *   both sources.
 * - **disabled**: on-surface @0.38 content, @0.04 filled container, @0.12
 *   outlined border; the indicator is on-surface @0.38. No disabled+error
 *   rows exist — disabled wins.
 * - **carried rows**: placeholder / prefix / suffix / caret have exactly ONE
 *   enabled row each (on-surface-variant; primary caret — the outlined set
 *   adds error.focus.caret = error). They are repeated explicitly in every
 *   enabled group, matching the resolver's carried-row contract; no invented
 *   error/hover/disabled placeholder or prefix/suffix rows exist. Disabled
 *   prefix/suffix borrow the disabled input-text row (on-surface @0.38).
 * - **deprecated focus indicator**: the hub's
 *   focus.indicator.outline.color = secondary / error / thickness rows are
 *   flagged "Deprecating - instead use focus outline tokens"; they are
 *   transcribed-not-applied in ./tokens.json's
 *   `deprecatedBaselineSets`, superseded by focus.outline.*.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.text-field.<filled|outlined>.<
 *       rest|hover|focus|error|errorFocus|errorHover|disabled>.
 *       {container,outline,label,input,placeholder,prefix,suffix,
 *        leadingIcon,trailingIcon,supporting,caret,indicator,stateLayer}
 *
 * `container` / `outline` / `indicator` / `stateLayer` accept null
 * (transparent / no border / no indicator / no layer). Each state group is
 * explicit and independently overridable; per-state outline/indicator WIDTHS
 * are geometry rows (./tokens.json geometry.outline /
 * geometry.activeIndicator), not color tokens.
 *
 * Leaf contracts: the PUBLIC value contract is `TextFieldTokenContract`
 * below, declared BEFORE the defaults (`TEXT_FIELD_TOKENS` is checked
 * against it as `ComponentDefaults<TextFieldTokenContract>`; the public
 * type never comes from `typeof TEXT_FIELD_TOKENS`). `indicator`, `label`,
 * `input`, `prefix`, `suffix` and `supporting` are `AnimatedColor` on
 * EVERY row — their only consumers are the indicator View's
 * `backgroundColor` and the label/Text/Input `color` fields, all of which
 * nsh animates (a `layer(...)` disabled DEFAULT does not constrain the
 * slot). The rest stay `StaticColor`: `container`/`stateLayer` feed
 * the pre-blended `stateLayerBackground(...)` hover layer, `outline` is a
 * Canvas `strokeStyle` (JS pre-composition), `placeholder`/`caret` paint
 * through the Input's `placeholderColor`/`selectionColor` (declared
 * `ColorValue` only — nsh-core style.rs) and the icon rows draw through the
 * Icon/EyeIcon static Canvas color. Null defaults (`container`, `outline`,
 * `indicator`, `stateLayer`) keep their slot overridable: `… | null`.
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

/** A STATIC reference to a system color role. Returning the NODE (not its
 * value) is what keeps the token a live reference instead of a copied
 * string. STATIC: the container/state-layer roles feed the pre-blended
 * hover layer, the outline is a Canvas stroke, placeholder/caret ride the
 * Input's ColorValue-only channels and the icons draw through a static
 * Canvas color. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<StaticColor> {
  return (md: BaseTheme) => md.sys.color[role];
}

/** A reference whose every consumer is an animatable slot (the indicator
 * View's `backgroundColor`, a Text/Input `color`) — the node passes
 * through unchanged (`AnimatedColor`). */
function animatedColor(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md: BaseTheme) => md.sys.color[role];
}

/** A system role at an opacity — a derivation, because it composes two
 * tokens (the disabled rows). */
function layer(role: RoleName, opacity: number): Derive<StaticColor> {
  return derive((md: BaseTheme) => withAlpha(md.sys.color[role](), opacity));
}

/** One state row's PUBLIC value contract (the override surface of
 * `md.comp.text-field.<variant>.<state>.*`). Declared BEFORE the defaults;
 * see the header's leaf-contracts note for the per-slot classification. */
export interface TextFieldStateContract {
  /** Static: also the `stateLayerBackground(...)` hover-blend input. `null`
   * = the transparent outlined container. */
  container: StaticColor | null;
  /** Static: the notch Canvas `strokeStyle`. `null` on filled (no
   * border). */
  outline: StaticColor | null;
  /** The label Text's `color`. */
  label: AnimatedColor;
  /** The input Text/Input `color`. */
  input: AnimatedColor;
  /** Static: the Input's `placeholderColor` channel (ColorValue-only). */
  placeholder: StaticColor;
  /** The prefix Text's `color`. */
  prefix: AnimatedColor;
  /** The suffix Text's `color`. */
  suffix: AnimatedColor;
  /** Static: the Icon Canvas color. */
  leadingIcon: StaticColor;
  /** Static: the Icon/EyeIcon Canvas color. */
  trailingIcon: StaticColor;
  /** The supporting Text's `color`. */
  supporting: AnimatedColor;
  /** Static: the Input's `selectionColor` channel (ColorValue-only). */
  caret: StaticColor;
  /** The filled indicator View's `backgroundColor`; `null` = no indicator
   * (every outlined row). */
  indicator: AnimatedColor | null;
  /** Static: the `stateLayerBackground(...)` input; `null` where the set
   * defines no state-layer rows (outlined). */
  stateLayer: StaticColor | null;
}

/** One variant's seven explicit state groups (rest / hover / focus / error /
 * errorFocus / errorHover / disabled — the resolver's precedence rows). */
export interface TextFieldVariantContract {
  rest: TextFieldStateContract;
  hover: TextFieldStateContract;
  focus: TextFieldStateContract;
  error: TextFieldStateContract;
  errorFocus: TextFieldStateContract;
  errorHover: TextFieldStateContract;
  disabled: TextFieldStateContract;
}

/** `md.comp.text-field.*` — the TextField family's PUBLIC value contract,
 * the single source for the component read
 * (`useCompTokens<TextFieldTokenContract>`), the resolver tree
 * (`TextFieldTokenTree`), the app's `md.comp.text-field.*` and its
 * overrides. Never derived from `typeof TEXT_FIELD_TOKENS`. */
export interface TextFieldTokenContract {
  filled: TextFieldVariantContract;
  outlined: TextFieldVariantContract;
}

/** `md.comp.text-field.*` — the TextField family's color definitions,
 * CHECKED against the contract above (a wrong or missing default is a
 * compile error). */
export const TEXT_FIELD_TOKENS: ComponentDefaults<TextFieldTokenContract> = {
  filled: {
    rest: {
      container: color("surfaceContainerHighest"),
      outline: null,
      label: animatedColor("onSurfaceVariant"),
      input: animatedColor("onSurface"),
      placeholder: color("onSurfaceVariant"),
      prefix: animatedColor("onSurfaceVariant"),
      suffix: animatedColor("onSurfaceVariant"),
      leadingIcon: color("onSurfaceVariant"),
      trailingIcon: color("onSurfaceVariant"),
      supporting: animatedColor("onSurfaceVariant"),
      caret: color("primary"),
      indicator: animatedColor("onSurfaceVariant"),
      stateLayer: color("onSurface"),
    },
    hover: {
      container: color("surfaceContainerHighest"),
      outline: null,
      label: animatedColor("onSurfaceVariant"),
      input: animatedColor("onSurface"),
      placeholder: color("onSurfaceVariant"),
      prefix: animatedColor("onSurfaceVariant"),
      suffix: animatedColor("onSurfaceVariant"),
      leadingIcon: color("onSurfaceVariant"),
      trailingIcon: color("onSurfaceVariant"),
      supporting: animatedColor("onSurfaceVariant"),
      caret: color("primary"),
      indicator: animatedColor("onSurface"),
      stateLayer: color("onSurface"),
    },
    focus: {
      container: color("surfaceContainerHighest"),
      outline: null,
      label: animatedColor("primary"),
      input: animatedColor("onSurface"),
      placeholder: color("onSurfaceVariant"),
      prefix: animatedColor("onSurfaceVariant"),
      suffix: animatedColor("onSurfaceVariant"),
      leadingIcon: color("onSurfaceVariant"),
      trailingIcon: color("onSurfaceVariant"),
      supporting: animatedColor("onSurfaceVariant"),
      caret: color("primary"),
      indicator: animatedColor("primary"),
      stateLayer: color("onSurface"),
    },
    error: {
      // No error container row: the enabled fill shows through.
      container: color("surfaceContainerHighest"),
      outline: null,
      label: animatedColor("error"),
      input: animatedColor("onSurface"),
      placeholder: color("onSurfaceVariant"),
      prefix: animatedColor("onSurfaceVariant"),
      suffix: animatedColor("onSurfaceVariant"),
      leadingIcon: color("onSurfaceVariant"),
      trailingIcon: color("error"),
      supporting: animatedColor("error"),
      caret: color("primary"),
      indicator: animatedColor("error"),
      stateLayer: color("onSurface"),
    },
    errorFocus: {
      container: color("surfaceContainerHighest"),
      outline: null,
      label: animatedColor("error"),
      input: animatedColor("onSurface"),
      placeholder: color("onSurfaceVariant"),
      prefix: animatedColor("onSurfaceVariant"),
      suffix: animatedColor("onSurfaceVariant"),
      leadingIcon: color("onSurfaceVariant"),
      trailingIcon: color("error"),
      supporting: animatedColor("error"),
      caret: color("error"),
      indicator: animatedColor("error"),
      stateLayer: color("onSurface"),
    },
    errorHover: {
      container: color("surfaceContainerHighest"),
      outline: null,
      label: animatedColor("onErrorContainer"),
      input: animatedColor("onSurface"),
      placeholder: color("onSurfaceVariant"),
      prefix: animatedColor("onSurfaceVariant"),
      suffix: animatedColor("onSurfaceVariant"),
      leadingIcon: color("onSurfaceVariant"),
      trailingIcon: color("onErrorContainer"),
      supporting: animatedColor("error"),
      caret: color("primary"),
      indicator: animatedColor("onErrorContainer"),
      stateLayer: color("onSurface"),
    },
    disabled: {
      // on-surface @0.04 — the hub/androidx disabled container.
      container: layer("onSurface", 0.04),
      outline: null,
      label: layer("onSurface", 0.38),
      input: layer("onSurface", 0.38),
      // No disabled placeholder row exists — the enabled row carries.
      placeholder: color("onSurfaceVariant"),
      // No disabled prefix/suffix rows; the disabled input row applies.
      prefix: layer("onSurface", 0.38),
      suffix: layer("onSurface", 0.38),
      leadingIcon: layer("onSurface", 0.38),
      trailingIcon: layer("onSurface", 0.38),
      supporting: layer("onSurface", 0.38),
      // No disabled caret row; the caret never shows while disabled.
      caret: color("primary"),
      indicator: layer("onSurface", 0.38),
      // The enabled rest layer, reported for resolver completeness.
      stateLayer: color("onSurface"),
    },
  },
  outlined: {
    rest: {
      // No outlined container color token — transparent.
      container: null,
      outline: color("outline"),
      label: animatedColor("onSurfaceVariant"),
      input: animatedColor("onSurface"),
      placeholder: color("onSurfaceVariant"),
      prefix: animatedColor("onSurfaceVariant"),
      suffix: animatedColor("onSurfaceVariant"),
      leadingIcon: color("onSurfaceVariant"),
      trailingIcon: color("onSurfaceVariant"),
      supporting: animatedColor("onSurfaceVariant"),
      caret: color("primary"),
      indicator: null,
      // The outlined set defines no state-layer rows.
      stateLayer: null,
    },
    hover: {
      container: null,
      outline: color("onSurface"),
      label: animatedColor("onSurface"),
      input: animatedColor("onSurface"),
      placeholder: color("onSurfaceVariant"),
      prefix: animatedColor("onSurfaceVariant"),
      suffix: animatedColor("onSurfaceVariant"),
      leadingIcon: color("onSurfaceVariant"),
      trailingIcon: color("onSurfaceVariant"),
      supporting: animatedColor("onSurfaceVariant"),
      caret: color("primary"),
      indicator: null,
      stateLayer: null,
    },
    focus: {
      container: null,
      outline: color("primary"),
      label: animatedColor("primary"),
      input: animatedColor("onSurface"),
      placeholder: color("onSurfaceVariant"),
      prefix: animatedColor("onSurfaceVariant"),
      suffix: animatedColor("onSurfaceVariant"),
      leadingIcon: color("onSurfaceVariant"),
      trailingIcon: color("onSurfaceVariant"),
      supporting: animatedColor("onSurfaceVariant"),
      caret: color("primary"),
      indicator: null,
      stateLayer: null,
    },
    error: {
      container: null,
      outline: color("error"),
      label: animatedColor("error"),
      input: animatedColor("onSurface"),
      placeholder: color("onSurfaceVariant"),
      prefix: animatedColor("onSurfaceVariant"),
      suffix: animatedColor("onSurfaceVariant"),
      leadingIcon: color("onSurfaceVariant"),
      trailingIcon: color("error"),
      supporting: animatedColor("error"),
      caret: color("primary"),
      indicator: null,
      stateLayer: null,
    },
    errorFocus: {
      container: null,
      outline: color("error"),
      label: animatedColor("error"),
      input: animatedColor("onSurface"),
      placeholder: color("onSurfaceVariant"),
      prefix: animatedColor("onSurfaceVariant"),
      suffix: animatedColor("onSurfaceVariant"),
      leadingIcon: color("onSurfaceVariant"),
      trailingIcon: color("error"),
      supporting: animatedColor("error"),
      caret: color("error"),
      indicator: null,
      stateLayer: null,
    },
    errorHover: {
      container: null,
      outline: color("onErrorContainer"),
      label: animatedColor("onErrorContainer"),
      input: animatedColor("onSurface"),
      placeholder: color("onSurfaceVariant"),
      prefix: animatedColor("onSurfaceVariant"),
      suffix: animatedColor("onSurfaceVariant"),
      leadingIcon: color("onSurfaceVariant"),
      trailingIcon: color("onErrorContainer"),
      supporting: animatedColor("error"),
      caret: color("primary"),
      indicator: null,
      stateLayer: null,
    },
    disabled: {
      container: null,
      // on-surface @0.12 — the hub/androidx disabled outline.
      outline: layer("onSurface", 0.12),
      label: layer("onSurface", 0.38),
      input: layer("onSurface", 0.38),
      placeholder: color("onSurfaceVariant"),
      prefix: layer("onSurface", 0.38),
      suffix: layer("onSurface", 0.38),
      leadingIcon: layer("onSurface", 0.38),
      trailingIcon: layer("onSurface", 0.38),
      supporting: layer("onSurface", 0.38),
      caret: color("primary"),
      indicator: null,
      stateLayer: null,
    },
  },
};

/** The TextField token tree's type (what ./text-field's color resolver
 * reads) — from the explicit contract, never inferred from the defaults'
 * narrow expressions. */
export type TextFieldTokenTree = ComponentTokenTree<TextFieldTokenContract>;
