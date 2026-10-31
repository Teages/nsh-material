/**
 * The Segmented Button's component tokens (md.comp.segmented-button.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("outline")` → `sys.color.outline`, resolved in the scope that
 * reads the segment) or an explicit DERIVATION (`layer("onSurface", 0.38)` →
 * the disabled content). Sizes, shapes, the type role, the behavior rows and
 * the check motion stay design data in ./tokens.json — the
 * color tables are not in the JSON any more.
 *
 * The outline/divider WIDTHS (1dp) migrate beside their colors because the
 * JSON carried them inside its `color` block: a border color and its width are
 * one row's data, and the renderer reads both from this tree (the
 * `outline`/`outlineWidth` pair is ./checkbox-tokens.ts's row shape).
 *
 * ## Where the tables come from
 *
 * Transcribed from the MD3 segmented-button token set (hub
 * `components/segmented-buttons/specs.md` snapshot 2026-05-18 —
 * md.comp.outlined-segmented-button, 46 tokens, plus the Measurements table —
 * cross-checked against androidx material3 tokens v0_11_0
 * `OutlinedSegmentedButtonTokens.kt` + `SegmentedButton.kt`
 * (SegmentedButtonDefaults v0_162: ContentPadding, IconSpacing, IconSize). The
 * hub wins on conflicts; deltas are recorded here, never silently merged.
 *
 * - **selected**: container `secondary-container`, label/icon (content)
 *   `on-secondary-container`; every hover/focus/pressed state-layer row equals
 *   the content color, and the per-state content rows equal the rest colors —
 *   only the layer changes, so no per-state content group exists.
 * - **unselected**: content `on-surface` with NO container token (transparent).
 *   The legacy build painted the GROUP `md-surface`; that fill has no token row
 *   and is dropped (hub + androidx agree on transparency).
 * - **disabled**: content on-surface @0.38 (hub + androidx agree), the outline
 *   /divider on-surface @0.12. The hub has NO disabled container row; androidx
 *   keeps the selected container when a segment disables selected
 *   (`DisabledActiveContainerColor = SelectedContainerColor`, full opacity) and
 *   draws the unselected one transparent — androidx behavior applied. The
 *   legacy whole-segment 38% opacity fade is replaced by these rows; a
 *   caller-owned element icon (the icon-slot escape hatch, caller owns the
 *   color) still fades at the content opacity, which is why `contentOpacity`
 *   exists as a leaf beside the derived content color.
 * - **projection note (recorded approximation)**: the group's shared outer
 *   border dims to on-surface @0.12 only when EVERY segment is disabled (the
 *   border follows the enabled majority), while each segment's own divider dims
 *   for that segment — androidx dims the per-segment borders it draws. The
 *   shared-border projection of a per-segment token is an approximation, not a
 *   delta in the data.
 * - **outline**: this set keeps `md.sys.color.outline` (androidx agrees) —
 *   unlike the rebuilt button sets, whose outlined variants moved to
 *   `outline-variant`. The DIVIDER is not a hub token: androidx draws each
 *   segment's own 1dp border and overlaps adjacent segments, which reads as a
 *   1dp outline-colored divider (the hub's states images agree).
 * - **state layers / focus indicator**: hover 8% / focus 10% / pressed 10%
 *   resolve through STATE_LAYER_OPACITY in ./theme, never duplicated here (the
 *   hub's pressed row cites md.sys.state.focus.state-layer-opacity — 0.1,
 *   numerically equal to pressed). The focus-indicator color `secondary` and
 *   its thickness/outer-offset tokens are notExposed: neither snapshot carries
 *   the numbers (see sys.json's focusIndicator note), so the component renders
 *   the focus state layer only — consistent with the rebuilt Button precedent.
 * - **deprecation (recorded, not applied)**: the hub marks segmented buttons
 *   "no longer recommended in the Material 3 Expressive update … use the
 *   connected button group instead". This full 46-token set is nevertheless the
 *   component's only/active design data.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.segmented-button.{outline,outlineWidth,divider,dividerWidth}
 *   md.comp.segmented-button.<selected|unselected>.{container,content,stateLayer}
 *   md.comp.segmented-button.<selected|unselected>.disabled.
 *       {container,content,contentOpacity,divider}
 *
 * `container` accepts null (transparent). The disabled rows color no
 * `stateLayer` (the engine skips hover/focus/active while disabled); the
 * resolver reports the enabled same-selection layer for completeness.
 *
 * ## Leaf contracts
 *
 * `SegmentedButtonTokenContract` below (declared BEFORE the defaults) is the
 * per-leaf slot classification. `outline` is the set's only ANIMATED leaf:
 * its sole consumer is the group View's `borderColor`, which nsh animates,
 * so a theme override may supply an `AnimatedNode` — and the disabled
 * `divider` row, which the renderer ALSO routes into that `borderColor`
 * when every segment is disabled, still lands in the static-only
 * `borderLeftColor` per segment, so it stays static. Every other leaf is
 * static as well: containers feed the pre-composited
 * `stateLayerBackground(...)` hover/focus blends, content feeds the
 * Canvas-drawn icons and check beside the label Text, the state layer
 * goes through `withAlpha` (the Android ripple) and the ripple ink, and
 * the disabled color rows are `withAlpha` derivations (the Dialog scrim
 * ruling).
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

/** A reference to a system color role. Returning the NODE (not its value) is
 * what keeps the token a live reference instead of a copied string. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<string> {
  return (md) => md.sys.color[role];
}

/** A reference whose consumed slot is the group View's `borderColor` — nsh
 * animates that field, so the node passes through unchanged. */
function animatedColor(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/** A system role at an opacity — a derivation, because it composes two tokens
 * (the disabled content @0.38; the selected disabled container at its full
 * 1.0 opacity, the androidx row). */
function layer(role: RoleName, opacity: number): Derive<string> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/** The hub's `disabled.label-text.opacity` / `disabled.with-icon.icon.opacity`
 * row (0.38) — the value the derived content color bakes in, and the value a
 * caller-owned element icon fades at (it owns its color, so the token color
 * cannot apply to it). */
const DISABLED_CONTENT_OPACITY = 0.38;

/** `md.comp.segmented-button.*` — the Segmented Button's public value
 * contract, declared BEFORE its defaults (the Card pilot's pattern). Each
 * leaf names the nsh slot that consumes it, not the literal a default
 * happens to use. */

/** A selection state's disabled rows. `container` keeps the nullable
 * unselected row (absence, not a locked type); the colors are static —
 * `content` paints the Icon/Canvas check and the label Text, `divider`
 * lands in the static-only `borderLeftColor` (and the shared group
 * `borderColor` projection), and `container` feeds the
 * `stateLayerBackground(...)` hover/focus composites. */
export interface SegmentedButtonDisabledTokenContract {
  container: StaticColor | null;
  content: StaticColor;
  contentOpacity: number;
  divider: StaticColor;
}

/** One selection state (selected or unselected). */
export interface SegmentedButtonStateTokenContract {
  /** Static: the fill also feeds the `stateLayerBackground(...)`
   * hover/focus composites. Null = the unselected transparent row. */
  container: StaticColor | null;
  /** Static: the Icon/Canvas check, the named icons and the label Text. */
  content: StaticColor;
  /** Static: the composites, the `withAlpha` Android ripple, the ink. */
  stateLayer: StaticColor;
  disabled: SegmentedButtonDisabledTokenContract;
}

/** `md.comp.segmented-button.*` — the Segmented Button's token contract. */
export interface SegmentedButtonTokenContract {
  /** The group border → the group View's `borderColor` only (animated):
  a theme override may supply an `AnimatedNode`. */
  outline: AnimatedColor;
  outlineWidth: number;
  /** Static: the per-segment `borderLeftColor` slot (static-only field). */
  divider: StaticColor;
  dividerWidth: number;
  selected: SegmentedButtonStateTokenContract;
  unselected: SegmentedButtonStateTokenContract;
}

/** `md.comp.segmented-button.*` — the Segmented Button's token definitions,
 * CHECKED against the contract above (the annotation fixes the public
 * value type without changing a single design value). */
export const SEGMENTED_BUTTON_TOKENS: ComponentDefaults<SegmentedButtonTokenContract> = {
  outline: animatedColor("outline"),
  // The border width rides beside its color (the checkbox/button row shape).
  outlineWidth: 1,
  // Not a hub token — the androidx per-segment-border overlap derivation.
  divider: color("outline"),
  dividerWidth: 1,
  selected: {
    container: color("secondaryContainer"),
    content: color("onSecondaryContainer"),
    // The layer rides the content color (every per-state row equals it).
    stateLayer: color("onSecondaryContainer"),
    disabled: {
      // androidx: a selected segment keeps its fill at full opacity.
      container: layer("secondaryContainer", 1),
      content: layer("onSurface", DISABLED_CONTENT_OPACITY),
      contentOpacity: DISABLED_CONTENT_OPACITY,
      divider: layer("onSurface", 0.12),
    },
  },
  unselected: {
    // No unselected container token — androidx draws Color.Transparent.
    container: null,
    content: color("onSurface"),
    stateLayer: color("onSurface"),
    disabled: {
      container: null,
      content: layer("onSurface", DISABLED_CONTENT_OPACITY),
      contentOpacity: DISABLED_CONTENT_OPACITY,
      divider: layer("onSurface", 0.12),
    },
  },
};

/** The Segmented Button token tree's type (what the color resolver reads) —
 * from the explicit contract, never inferred from the defaults. */
export type SegmentedButtonTokenTree = ComponentTokenTree<SegmentedButtonTokenContract>;
