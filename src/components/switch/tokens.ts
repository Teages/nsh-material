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
 * Leaf contracts: `SwitchTokenContract` below (declared BEFORE the
 * defaults) is the per-leaf slot classification. The handle leaves (the
 * enabled per-interaction group, `disabled.selected.handle` AND
 * `disabled.unselected.handle`) land only in the handle child View's
 * `backgroundColor`, and `unselected.outline`/`disabled.*.outline` only in
 * the track View's `borderColor` — `AnimatedColor` (a `layer()` DEFAULT does
 * not lock its slot; only the consumer does). The rest stay `StaticColor`:
 * the track containers also feed the unconditional
 * `trackLayerBackground`/`blend(...)` hover/focus composites, the
 * state-layer rows feed the blend, the ripple ink and the Android ripple
 * color (`withAlpha`), and the icon rows paint through the Icon's static
 * Canvas color.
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

/** `md.comp.switch.*` — the Switch's public value contract, declared BEFORE
 * its defaults (the Card pilot's pattern). Each leaf names the nsh slot
 * that consumes it, not the literal a default happens to use. */

/** The handle's per-interaction rows — each lands only in the handle child
 * View's `backgroundColor` (animated), so a theme may override any of them
 * with an `AnimatedNode`. */
export interface SwitchHandleTokenContract {
  rest: AnimatedColor;
  hover: AnimatedColor;
  focus: AnimatedColor;
  pressed: AnimatedColor;
}

/** An enabled row (selected or unselected). */
export interface SwitchStateTokenContract {
  /** Static: the track also feeds the unconditional hover/focus
   * `blend(...)` composite (`trackLayerBackground`) and the ripple chain. */
  container: StaticColor;
  /** Null = the track draws no border (the selected row); otherwise the
   * track View's `borderColor` only (animated). */
  outline: AnimatedColor | null;
  /** The icons' color — the Icon's static Canvas paint. */
  content: StaticColor;
  handle: SwitchHandleTokenContract;
  /** Static: `blend`/`withAlpha`/the ink. */
  stateLayer: StaticColor;
}

/** A disabled row. The containers stay static for the same reason as the
 * enabled ones (the blend composite reads the resolved track while the
 * engine merely skips applying hover/focus); the outline and handle land
 * only in the track's `borderColor` / the handle's `backgroundColor`. */
export interface SwitchDisabledStateTokenContract {
  container: StaticColor;
  /** Null on the selected row; the unselected disabled outline composites
   * the track opacity in its DEFAULT but consumes only `borderColor`. */
  outline: AnimatedColor | null;
  content: StaticColor;
  handle: AnimatedColor;
}

/** `md.comp.switch.*` — the Switch's token contract. */
export interface SwitchTokenContract {
  selected: SwitchStateTokenContract;
  unselected: SwitchStateTokenContract;
  disabled: {
    selected: SwitchDisabledStateTokenContract;
    unselected: SwitchDisabledStateTokenContract;
  };
}

/** `md.comp.switch.*` — the Switch's token definitions, CHECKED against the
 * contract above (the annotation fixes the public value type without
 * changing a single design value). */
export const SWITCH_TOKENS: ComponentDefaults<SwitchTokenContract> = {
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

/** The Switch token tree's type (what ./switch's color resolver reads) —
 * from the explicit contract, never inferred from the defaults. */
export type SwitchTokenTree = ComponentTokenTree<SwitchTokenContract>;
