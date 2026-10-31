/**
 * The Radio's component tokens (md.comp.radio-button.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("primary")` → `sys.color.primary`, resolved in the scope that
 * reads the radio) or an explicit DERIVATION (`layer("onSurface", 0.38)` → the
 * disabled glyph). Geometry (20dp glyph, 40dp state layer, 2dp stroke, 12→10dp
 * dot, the group's 48dp row metrics) stays in ./tokens.json; the color
 * table is not in the JSON any more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the MD3 radio button token set (hub
 * `components/radio-button/specs.md` snapshot 2026-05-21), cross-checked
 * against androidx material3 `RadioButton.kt` + `tokens/RadioButtonTokens.kt`
 * (VERSION v0_117). The hub wins on conflicts; deltas are recorded here:
 *
 * - **selected glyph is primary in EVERY state**; its pressed state layer is
 *   `on-surface` while hover/focus layer `primary`.
 * - **unselected glyph** is `on-surface-variant` at rest, darkening to
 *   `on-surface` under hover/focus/press (the pressed icon row equals the
 *   hover/focus one, so one `interactedContent` leaf covers all three); hover
 *   and focus layer `on-surface`, pressed layers `primary`.
 * - **the pressed layers are the set's one selection-asymmetric pair**:
 *   selected presses layer on-surface, unselected presses layer primary. The
 *   hover and focus layer rows are equal within each side, so a side has one
 *   `stateLayer` leaf (the button-tokens pattern); the asymmetry lives in
 *   `pressedLayer`.
 * - **disabled** = on-surface @0.38 for both sides (hub and androidx agree);
 *   there are no disabled state-layer or disabled label rows.
 * - **adjacent label** = on-surface in every state — it never dims, even when
 *   the radio is disabled (hub Color section).
 *
 * ## Paths (the override keys)
 *
 *   md.comp.radio-button.<selected|unselected>.
 *       {content,stateLayer,pressedLayer}
 *   md.comp.radio-button.unselected.interactedContent
 *   md.comp.radio-button.disabled.<selected|unselected>.content
 *   md.comp.radio-button.label
 *
 * Leaf contracts: the glyph rows (`content`, `interactedContent`) and
 * `label` are `AnimatedColor` — the glyph paints through the ring's
 * `borderColor` + the dot's `backgroundColor` and the label through a Text
 * `color`, all animatable, so a theme may override them with an
 * `AnimatedNode`. The layer rows stay `StaticColor` (the state layers
 * resolve through `withAlpha`; the pressed layer feeds the ripple ink and
 * the Android ripple color) and the disabled rows are `withAlpha`
 * derivations.
 */

import { derive } from "../../foundation/component-tokens";
import type { AnimatedColor, ComponentTokenTree, Derive } from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import { withAlpha } from "../../foundation/theme";
import type { RoleName } from "../../foundation/theme";

/** A STATIC reference to a system color role. Returning the NODE (not its
 * value) is what keeps the token a live reference instead of a copied string.
 * STATIC because the state-layer roles resolve through `withAlpha` and the
 * pressed layer feeds the ripple ink and the Android ripple color. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<string> {
  return (md) => md.sys.color[role];
}

/** A reference whose every consumer is an animatable slot — the glyph's ring
 * `borderColor` + dot `backgroundColor` and the adjacent label's Text
 * `color` — so the node passes through unchanged (`AnimatedColor`). */
function animatedColor(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/** A system role at an opacity — a derivation, because it composes two
 * tokens (the disabled glyph: on-surface @0.38). */
function layer(role: RoleName, opacity: number): Derive<string> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/** `md.comp.radio-button.*` — the Radio's token definitions. */
export const RADIO_TOKENS = {
  selected: {
    // Every selected icon row is primary — the glyph color never changes.
    content: animatedColor("primary"),
    stateLayer: color("primary"),
    // The asymmetric pressed row: a selected press layers on-surface.
    pressedLayer: color("onSurface"),
  },
  unselected: {
    content: animatedColor("onSurfaceVariant"),
    // The unselected glyph DARKENS under hover/focus (and pressed — the
    // pressed icon row equals them).
    interactedContent: animatedColor("onSurface"),
    stateLayer: color("onSurface"),
    // The other half of the asymmetric pair: an unselected press layers
    // primary.
    pressedLayer: color("primary"),
  },
  disabled: {
    selected: { content: layer("onSurface", 0.38) },
    unselected: { content: layer("onSurface", 0.38) },
  },
  // The adjacent label is on-surface in every state (it never dims).
  label: animatedColor("onSurface"),
};

/** The Radio token tree's type (what ./radio's color resolver reads). */
export type RadioTokenTree = ComponentTokenTree<typeof RADIO_TOKENS>;
