/**
 * The Checkbox's component tokens (md.comp.checkbox.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`(md) => md.sys.color.primary`, resolved in the scope that reads the
 * checkbox) or an explicit DERIVATION
 * (`derive((md) => withAlpha(md.sys.color.onSurface(), 0.38))` → a disabled
 * row). Geometry (container 18dp at 2dp, icon 18dp, 40dp state layer) and the
 * mixed dash's size stay in ./tokens.json; the color tables are not in the JSON
 * any more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the MD3 checkbox token set (hub
 * `components/checkbox/specs.md` snapshot 2026-05-18, cross-checked against
 * androidx material3 `tokens/CheckboxTokens.kt` VERSION 14_1_0 +
 * `Checkbox.kt`). The hub wins on conflicts; deltas are recorded here:
 *
 * - **unselected outline**: on-surface-variant at rest, SWAPPING to
 *   on-surface in hover/focus/pressed — the per-state rows are kept as a
 *   sub-group so each stays independently overridable. androidx
 *   `CheckboxTokens` agrees on every outline row.
 * - **pressed state layers are SWAPPED vs hover/focus**: an unchecked press
 *   layers `primary` (the color the box becomes), a checked press layers
 *   `on-surface`. androidx colors the ripple with the box color instead
 *   (`CheckboxColors.indicatorColor(state)` — primary when checked,
 *   transparent unchecked); the hub rows win, as recorded in the old JSON.
 * - **error set**: error outline unchecked, error container + on-error mark
 *   checked, error layers on both sides. No error+mixed rows exist in either
 *   source; mixed resolves through the SELECTED rows (androidx shares
 *   boxColor/borderColor/checkmarkColor with Indeterminate), so there is no
 *   `mixed` group — the resolver maps `checked: "mixed"` onto `selected`.
 * - **disabled**: on-surface @0.38 (outline unchecked, box checked) with a
 *   SURFACE mark on the checked box (hub + androidx agree). Disabled wins
 *   over error — no disabled+error rows exist in either source. The
 *   `disabled.unchecked.content` and `unselected.content` rows are the
 *   deprecated `*.icon.color` rows, kept for resolver completeness (the mark
 *   is never drawn in those states; the hub flags them "Checkbox changed how
 *   rendering was specified").
 *
 * ## Paths (the override keys)
 *
 *   md.comp.checkbox.<unselected|selected|errorUnselected|errorSelected>.
 *       {container,outline,outlineWidth,content,stateLayer,pressedLayer}
 *   md.comp.checkbox.<unselected|errorUnselected>.outline.{rest,hover,focus,pressed}
 *   md.comp.checkbox.disabled.<unchecked|checked>.
 *       {container,outline,outlineWidth,content}
 *
 * `container`/`outline` accept null (transparent / no border); the enabled
 * rows' `outline` is a per-interaction group, a disabled row's is one leaf.
 *
 * Leaf contracts: `CheckboxTokenContract` below (declared BEFORE the
 * defaults) is the per-leaf slot classification — the box/border slots are
 * `AnimatedColor` (the box View's `backgroundColor`/`borderColor`, which
 * nsh animates, on the selected containers, every enabled outline row and
 * the disabled box rows), while the mark paints through the Icon's static
 * Canvas color and the rounded-stroke Canvas's JS `strokeStyle` and the
 * state/pressed layers feed `withAlpha`/the ripple, so those leaves stay
 * `StaticColor`.
 */

import { derive } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from "../../foundation/component-tokens";
import { withAlpha } from "../../foundation/theme";

/**
 * The Checkbox's PUBLIC value contract, declared BEFORE its defaults
 * (the Card pilot's pattern). Each leaf names the nsh slot that consumes
 * it, not the literal a default happens to use.
 */

/** The unselected outline's per-interaction rows — each lands only in the
 * box View's `borderColor` (nsh animates it), so a theme may override any
 * of them with an `AnimatedNode`. */
export interface CheckboxOutlineTokenContract {
  rest: AnimatedColor;
  hover: AnimatedColor;
  focus: AnimatedColor;
  pressed: AnimatedColor;
}

/** An UNCHECKED row (plain or error): no container token (null = the
 * transparent box) and the per-interaction outline group. `content` is the
 * deprecated mark row — its slot is the Icon/Canvas paint, so static. */
export interface CheckboxUnselectedTokenContract {
  /** Null = the hub's transparent unselected box. */
  container: AnimatedColor | null;
  outline: CheckboxOutlineTokenContract;
  outlineWidth: number;
  content: StaticColor;
  stateLayer: StaticColor;
  pressedLayer: StaticColor;
}

/** A CHECKED row (plain or error): a real container fill and no outline
 * token (null = the 0dp border). */
export interface CheckboxSelectedTokenContract {
  /** The box View's `backgroundColor` (animated). */
  container: AnimatedColor;
  /** Null = no border (the selected width row is 0). */
  outline: AnimatedColor | null;
  outlineWidth: number;
  content: StaticColor;
  stateLayer: StaticColor;
  pressedLayer: StaticColor;
}

/** A disabled row: `container`/`outline` are nullable (absence, not a
 * locked type — an override may supply a real color/node), and both land
 * only in the box View's `backgroundColor`/`borderColor`. */
export interface CheckboxDisabledRowTokenContract {
  container: AnimatedColor | null;
  outline: AnimatedColor | null;
  outlineWidth: number;
  content: StaticColor;
}

/** `md.comp.checkbox.*` — the Checkbox's public value contract. */
export interface CheckboxTokenContract {
  unselected: CheckboxUnselectedTokenContract;
  selected: CheckboxSelectedTokenContract;
  errorUnselected: CheckboxUnselectedTokenContract;
  errorSelected: CheckboxSelectedTokenContract;
  disabled: {
    unchecked: CheckboxDisabledRowTokenContract;
    checked: CheckboxDisabledRowTokenContract;
  };
}

/** `md.comp.checkbox.*` — the Checkbox's token definitions, CHECKED against
 * the contract above (the annotation fixes the public value type without
 * changing a single design value). */
export const CHECKBOX_TOKENS: ComponentDefaults<CheckboxTokenContract> = {
  // No unselected container token — androidx draws Color.Transparent.
  unselected: {
    container: null,
    outline: {
      rest: (md) => md.sys.color.onSurfaceVariant,
      hover: (md) => md.sys.color.onSurface,
      focus: (md) => md.sys.color.onSurface,
      pressed: (md) => md.sys.color.onSurface,
    },
    outlineWidth: 2,
    // The deprecated unselected icon row (never drawn unchecked), kept for
    // resolver completeness.
    content: (md) => md.sys.color.onSurface,
    stateLayer: (md) => md.sys.color.onSurface,
    // The hub's swapped pressed row: an unchecked press layers primary.
    pressedLayer: (md) => md.sys.color.primary,
  },
  selected: {
    container: (md) => md.sys.color.primary,
    // Selected outline width is 0 — no border token exists to draw.
    outline: null,
    outlineWidth: 0,
    content: (md) => md.sys.color.onPrimary,
    stateLayer: (md) => md.sys.color.primary,
    // The swapped pressed row for the checked side.
    pressedLayer: (md) => md.sys.color.onSurface,
  },
  errorUnselected: {
    container: null,
    outline: {
      rest: (md) => md.sys.color.error,
      hover: (md) => md.sys.color.error,
      focus: (md) => md.sys.color.error,
      pressed: (md) => md.sys.color.error,
    },
    // The error hover/focus/pressed width rows are hub-flagged "Redundant
    // values" — the 2dp carries over from unselected.outlineWidth.
    outlineWidth: 2,
    // No error mark row exists for the unselected box (no check is drawn).
    content: (md) => md.sys.color.onSurface,
    stateLayer: (md) => md.sys.color.error,
    pressedLayer: (md) => md.sys.color.error,
  },
  errorSelected: {
    container: (md) => md.sys.color.error,
    outline: null,
    outlineWidth: 0,
    content: (md) => md.sys.color.onError,
    stateLayer: (md) => md.sys.color.error,
    pressedLayer: (md) => md.sys.color.error,
  },
  disabled: {
    // Disabled wins over error: no disabled+error rows exist.
    unchecked: {
      container: null,
      outline: derive((md) => withAlpha(md.sys.color.onSurface(), 0.38)),
      outlineWidth: 2,
      // The deprecated disabled unselected icon row (primary @0.38), never
      // drawn — resolver completeness.
      content: derive((md) => withAlpha(md.sys.color.primary(), 0.38)),
    },
    checked: {
      container: derive((md) => withAlpha(md.sys.color.onSurface(), 0.38)),
      outline: null,
      outlineWidth: 0,
      // The mark CUTS against the 38% on-surface box instead of fading.
      content: (md) => md.sys.color.surface,
    },
  },
};
