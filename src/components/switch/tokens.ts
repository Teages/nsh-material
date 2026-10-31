/**
 * The Switch's component tokens (md.comp.switch.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("primary")` → `sys.color.primary`, resolved in the scope that
 * reads the switch) or an explicit DERIVATION (`layer("onSurface", 0.12)` → a
 * disabled row). Geometry (track 52×32 at 2dp, handle 16/24/28, icon 16dp, the
 * 40dp state layer) stays in ./tokens.json; the color sets are not in
 * the JSON any more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the MD3 switch token set (hub `components/switch/specs.md`
 * snapshot 2026-05-21, cross-checked against androidx material3
 * `tokens/SwitchTokens.kt` v0_210 + `Switch.kt`). The hub wins on conflicts;
 * deltas are recorded here:
 *
 * - **selected**: `primary` track, NO outline (the set has no selected
 *   outline token; androidx `checkedBorderColor = Color.Transparent`), an
 *   on-primary handle that swaps to `primary-container` on
 *   hover/focus/pressed, and a `primary` icon + state layer. The selected
 *   state layer equals the track color, so its hover/focus blend is the
 *   visual no-op the set defines — the handle carries the feedback.
 * - **selected icon color**: the hub says `md.sys.color.primary`; androidx
 *   `SelectedIconColor`/`Selected(Hover|Focus|Pressed)IconColor` are
 *   OnPrimaryContainer. The hub wins (recorded, not merged).
 * - **unselected**: `surface-container-highest` track with an `outline`
 *   border, an `outline` handle swapping to `on-surface-variant` on
 *   interaction, a `surface-container-highest` icon and an `on-surface` state
 *   layer.
 * - **disabled** is per selected/unselected, as the set defines it: selected
 *   track on-surface @0.12 + surface handle @1 + on-surface icon @0.38;
 *   unselected track surface-container-highest @0.12 + on-surface outline
 *   @0.12 (the hub gives only the outline color — androidx composites it with
 *   the 0.12 track opacity, androidx applied) + on-surface handle @0.38 +
 *   surface-container-highest icon @0.38.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.switch.<selected|unselected>.
 *       {container,outline,content,handle,stateLayer}
 *   md.comp.switch.<selected|unselected>.handle.{rest,hover,focus,pressed}
 *   md.comp.switch.disabled.<selected|unselected>.
 *       {container,outline,content,handle}
 *
 * `outline` is null when the track draws no border (selected, and the
 * selected disabled row); `container`/`content`/`handle` are colors (`handle`
 * is a per-interaction group only on the enabled rows).
 *
 * Leaf contracts: the handle leaves and `unselected.outline` are
 * `AnimatedColor` — their every consumer is an animatable View slot (the
 * handle child's `backgroundColor`, the track's `borderColor`), so a theme
 * may override them with an `AnimatedNode`. The rest stay `StaticColor`: the
 * track/state-layer roles feed `blend(...)` hover/focus layers, the ripple
 * ink and the Android ripple color (`withAlpha`); the icon roles paint
 * through the Icon's static Canvas color; and the disabled rows that composite
 * an opacity are `withAlpha` derivations (including `disabled.unselected.handle`).
 */

import { derive } from "../../foundation/component-tokens";
import type { AnimatedColor, ComponentTokenTree, Derive } from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import { withAlpha } from "../../foundation/theme";
import type { RoleName } from "../../foundation/theme";

/** A STATIC reference to a system color role. Returning the NODE (not its
 * value) is what keeps the token a live reference instead of a copied string.
 * STATIC because the track/state-layer roles feed the `blend(...)` hover and
 * focus layers, the non-Android ripple ink and the Android ripple color
 * (`withAlpha`), and the icon role paints through the Icon's static Canvas
 * color. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<string> {
  return (md) => md.sys.color[role];
}

/** A reference whose only consumer is an animatable slot: the handle child's
 * View `backgroundColor` and the unselected track's View `borderColor` —
 * the node passes through unchanged (`AnimatedColor`). */
function animatedColor(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/** A system role at an opacity — a derivation, because it composes two
 * tokens (the disabled rows). */
function layer(role: RoleName, opacity: number): Derive<string> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/** `md.comp.switch.*` — the Switch's token definitions. */
export const SWITCH_TOKENS = {
  selected: {
    container: color("primary"),
    // No selected track outline token; androidx draws it transparent.
    outline: null,
    // The hub's icon color (androidx says on-primary-container — hub wins).
    // STATIC: it paints through the Icon's Canvas color.
    content: color("primary"),
    handle: {
      rest: animatedColor("onPrimary"),
      hover: animatedColor("primaryContainer"),
      focus: animatedColor("primaryContainer"),
      pressed: animatedColor("primaryContainer"),
    },
    // Equals the track color: the selected hover/focus blend is a no-op by
    // the set's own definition.
    stateLayer: color("primary"),
  },
  unselected: {
    container: color("surfaceContainerHighest"),
    // The unselected track's border — consumed only by the View `borderColor`.
    outline: animatedColor("outline"),
    // STATIC: it paints through the Icon's Canvas color.
    content: color("surfaceContainerHighest"),
    handle: {
      rest: animatedColor("outline"),
      hover: animatedColor("onSurfaceVariant"),
      focus: animatedColor("onSurfaceVariant"),
      pressed: animatedColor("onSurfaceVariant"),
    },
    stateLayer: color("onSurface"),
  },
  disabled: {
    selected: {
      container: layer("onSurface", 0.12),
      outline: null,
      content: layer("onSurface", 0.38),
      // The selected disabled handle stays opaque surface (it is not dimmed).
      handle: animatedColor("surface"),
    },
    unselected: {
      container: layer("surfaceContainerHighest", 0.12),
      // androidx composites the disabled outline with the track opacity.
      outline: layer("onSurface", 0.12),
      content: layer("surfaceContainerHighest", 0.38),
      handle: layer("onSurface", 0.38),
    },
  },
};

/** The Switch token tree's type (what ./switch's color resolver reads). */
export type SwitchTokenTree = ComponentTokenTree<typeof SWITCH_TOKENS>;
