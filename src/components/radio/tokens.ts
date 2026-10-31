/**
 * The Radio's component tokens (md.comp.radio-button.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`(md) => md.sys.color.primary`, resolved in the scope that reads the
 * radio) or an explicit DERIVATION
 * (`derive((md) => withAlpha(md.sys.color.onSurface(), 0.38))` → the disabled
 * glyph). Geometry (20dp glyph, 40dp state layer, 2dp stroke, 12→10dp dot, the
 * group's 48dp row metrics) stays in ./tokens.json; the color table is not in
 * the JSON any more.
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
 * Leaf contracts: the PUBLIC value contract is `RadioTokenContract` below
 * (declared before the defaults; `RADIO_TOKENS` is checked against it). The
 * glyph rows (`content`, `interactedContent`) and `label` are `AnimatedColor`
 * — the glyph paints through the ring's `borderColor` + the dot's
 * `backgroundColor` and the label through a Text `color`, all animatable, so
 * a theme may override them with an `AnimatedNode`. The DISABLED content
 * rows are animated too: their only consumer is the same glyph pair (a
 * `derive(...)` default does not constrain its slot — the derivation stays the
 * resolved VALUE). The layer rows stay `StaticColor` (the state layers
 * resolve through `withAlpha`; the pressed layer feeds the ripple ink and
 * the Android ripple color).
 */

import { derive } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from "../../foundation/component-tokens";
import { withAlpha } from "../../foundation/theme";

/** `md.comp.radio-button.*` — the Radio family's PUBLIC value contract,
 * declared BEFORE its defaults. The single source for the component read
 * (`useCompTokens<RadioTokenContract>`), the resolver tree
 * (`ComponentTokenTree<RadioTokenContract>`), the app's
 * `md.comp.radio-button.*` and its overrides; the defaults below are CHECKED
 * against it, never inferred back from `typeof RADIO_TOKENS`. */
export interface RadioTokenContract {
  selected: {
    /** The selected glyph — the ring's `borderColor` + the dot's
     * `backgroundColor` (its only consumers). */
    content: AnimatedColor;
    /** Static: the hover/focus layers compose through `withAlpha`. */
    stateLayer: StaticColor;
    /** Static: the asymmetric pressed row feeds the ripple ink and the
     * `withAlpha` Android ripple color. */
    pressedLayer: StaticColor;
  };
  unselected: {
    /** The rest glyph — ring `borderColor` + dot `backgroundColor` only. */
    content: AnimatedColor;
    /** The interacted (hover/focus/press) glyph — the same animated pair. */
    interactedContent: AnimatedColor;
    /** Static: the hover/focus layers compose through `withAlpha`. */
    stateLayer: StaticColor;
    /** Static: the pressed row feeds the ink and the Android ripple. */
    pressedLayer: StaticColor;
  };
  disabled: {
    /** The disabled selected glyph — the same ring `borderColor` + dot
     * `backgroundColor` pair (the `derive(...)` default is the resolved value,
     * not a slot constraint). */
    selected: { content: AnimatedColor };
    /** The disabled unselected glyph — the same animated pair. */
    unselected: { content: AnimatedColor };
  };
  /** The adjacent label — a Text `color` (its only consumer). */
  label: AnimatedColor;
}

/** `md.comp.radio-button.*` — the Radio's token definitions, CHECKED against
 * the contract above (a wrong or missing default is a compile error; the
 * public type never comes from `typeof RADIO_TOKENS`). */
export const RADIO_TOKENS: ComponentDefaults<RadioTokenContract> = {
  selected: {
    // Every selected icon row is primary — the glyph color never changes.
    content: (md) => md.sys.color.primary,
    stateLayer: (md) => md.sys.color.primary,
    // The asymmetric pressed row: a selected press layers on-surface.
    pressedLayer: (md) => md.sys.color.onSurface,
  },
  unselected: {
    content: (md) => md.sys.color.onSurfaceVariant,
    // The unselected glyph DARKENS under hover/focus (and pressed — the
    // pressed icon row equals them).
    interactedContent: (md) => md.sys.color.onSurface,
    stateLayer: (md) => md.sys.color.onSurface,
    // The other half of the asymmetric pair: an unselected press layers
    // primary.
    pressedLayer: (md) => md.sys.color.primary,
  },
  disabled: {
    selected: { content: derive((md) => withAlpha(md.sys.color.onSurface(), 0.38)) },
    unselected: { content: derive((md) => withAlpha(md.sys.color.onSurface(), 0.38)) },
  },
  // The adjacent label is on-surface in every state (it never dims).
  label: (md) => md.sys.color.onSurface,
};
