/**
 * The Chip family's component tokens (md.comp.chip.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("primary")` → `sys.color.primary`, resolved in the scope that
 * reads the chip) or an explicit DERIVATION (`layer("onSurface", 0.38)` → the
 * disabled content/outline rows). Outline WIDTHS and the elevation ladders are
 * not colors — they stay design data in ./tokens.json (`form.*`) and are
 * read there. An ENABLED row's `.outline` is the per-interaction (rest/focus)
 * pair, both `null` when the row draws no border; a DISABLED row has a single
 * `.outline` leaf (the engine skips interaction states while disabled).
 *
 * ## Where the tables come from
 *
 * Transcribed from the hub `components/chips/specs.md` snapshot (2026-05-18),
 * cross-checked against androidx material3: tokens AssistChipTokens.kt +
 * FilterChipTokens.kt + InputChipTokens.kt + SuggestionChipTokens.kt
 * (VERSION 7_0_1) and tokens/ChipsTokens.kt (VERSION 37.2.1) + Chip.kt. The hub
 * wins on conflicts; deltas are recorded here and in docs/tokens.md, never
 * silently merged.
 *
 * - **assist**: flat outline `outline-variant` @1dp (the Aug 2024 stroke
 *   update — NOT md-outline), label `on-surface`, icon `primary` (hover/focus/
 *   pressed rows equal), layers `on-surface`; the flat FOCUS outline is
 *   `on-surface`. Elevated container `surface-container-low`; disabled outline
 *   `on-surface` @0.12, elevated disabled container `on-surface` @0.12, label/
 *   icons `on-surface` @0.38. androidx AssistChipTokens 7_0_1 agrees
 *   row-for-row.
 * - **suggestion**: the assist pattern with on-surface-VARIANT content — label
 *   and layers `on-surface-variant`, flat focus outline `on-surface-variant`,
 *   leading icon `primary`; identical elevated set and disabled rows. androidx
 *   SuggestionChipTokens 7_0_1 agrees row-for-row.
 * - **filter**: flat unselected outline `outline-variant` @1dp; selected fills
 *   `secondary-container` with a width-0 outline; label unselected
 *   `on-surface-variant` / selected `on-secondary-container`; leading icon
 *   unselected PRIMARY / selected `on-secondary-container` (the 2024 distinct
 *   leading/trailing icon update — the deprecated with-icon rows said
 *   on-surface-variant unselected and are superseded); trailing icon the same
 *   split; layers unselected `on-surface-variant` / selected
 *   `on-secondary-container`; PRESSED rows SWAP (unselected pressed
 *   `on-secondary-container`, selected pressed `on-surface-variant` — the
 *   checkbox pattern, transcribed as data); flat unselected focus outline
 *   `on-surface-variant`. Disabled: unselected outline `on-surface` @0.12,
 *   selected container `on-surface` @0.12, elevated disabled container
 *   `on-surface` @0.12, label/icons `on-surface` @0.38. androidx
 *   FilterChipTokens 7_0_1 agrees on every applied row.
 * - **input**: the hub update introduced selected/unselected rows —
 *   unselected outline `outline-variant` @1dp; selected fills
 *   `secondary-container` with a width-0 outline; label unselected
 *   `on-surface-variant` / selected `on-secondary-container`; leading icon
 *   unselected `on-surface-variant` / selected PRIMARY (the icon stays mounted
 *   and recolors — no check swap); trailing icon unselected `on-surface-variant`
 *   / selected `on-secondary-container`; layers unselected `on-surface-variant`
 *   / selected `on-secondary-container` (hover/focus/pressed all agree — NO
 *   swap); unselected focus outline `on-surface-variant`. There is NO elevated
 *   input set: `elevatedContainer` mirrors the filter value only so the row
 *   shape is uniform — the elevated prop is ignored for input
 *   (apiMapping.elevated in the JSON). Disabled: unselected outline
 *   `on-surface` @0.12 / selected container `on-surface` @0.12, label/icons
 *   `on-surface` @0.38. androidx InputChipTokens 7_0_1 agrees on every applied
 *   row.
 *
 * ## Recorded borrows (see the JSON's apiMapping)
 *
 * - `selected` on assist/suggestion has NO rows of its own — the legacy "styles
 *   as a selected filter chip" borrow is KEPT, so the renderer reads the
 *   `filter.enabled.selected` / `filter.disabled.selected` tokens for those
 *   variants. The paths are not duplicated under assist/suggestion; overriding
 *   the filter selected leaf therefore moves the borrowed chips too, exactly as
 *   the shared row did before.
 * - assist/suggestion define no trailing-icon rows; the `onDelete` ✕ (an
 *   input-set affordance) borrows the input unselected trailing row when used
 *   with those variants (apiMapping.onDelete). Their `trailingIcon` leaf carries
 *   the transcribed legacy `on-surface-variant` row the general slot reads.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.chip.<set>.enabled.{container,elevatedContainer,outline.rest,
 *                                  outline.focus,label,leadingIcon,
 *                                  trailingIcon,stateLayer,pressedLayer}
 *   md.comp.chip.<set>.disabled.{container,elevatedContainer,outline,label,
 *                                 leadingIcon,trailingIcon}
 *   md.comp.chip.filter.enabled.{unselected,selected}.{…}
 *   md.comp.chip.filter.disabled.{unselected,selected}.{…}
 *   md.comp.chip.input.enabled.{unselected,selected}.{…}
 *   md.comp.chip.input.disabled.{unselected,selected}.{…}
 *
 * ## Leaf contracts
 *
 * The PUBLIC value contract is `ChipTokenContract` below, declared BEFORE
 * the defaults (`CHIP_TOKENS` is checked against it as
 * `ComponentDefaults<ChipTokenContract>`; the public type never comes from
 * `typeof CHIP_TOKENS`). The rows' `outline` leaves (the enabled
 * rest/focus pair and the disabled single leaf) and `label` are the
 * family's ANIMATED slots on EVERY row: the outline's only painted
 * consumer is the View's `borderColor` (nsh animates it; the width check
 * is a presence test) and the label's only consumer is the label Text's
 * `color` — so a theme override may supply an `AnimatedNode` for either (a
 * `layer(...)` disabled DEFAULT does not constrain the slot). Everything
 * else stays `StaticColor`: containers feed the pre-composited
 * `withAlpha`/`blend(...)` state-layer backgrounds (disabled rows included
 * — `layerBackground` reads whatever row `chipColors` returns), the icon
 * slots feed the Canvas-drawn Icon (the trailing ✕ additionally rides
 * `withAlpha` ripple/ink colors), and the state layer and the swapped
 * `pressedLayer` go through `withAlpha`/the ripple ink. Null defaults keep
 * their slot overridable: `container` and the outline leaves are
 * `… | null`.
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
function color(role: RoleName): (md: BaseTheme) => TokenNode<StaticColor> {
  return (md) => md.sys.color[role];
}

/** A reference whose consumed slot nsh animates — the rows' `borderColor`
 * outline and the label Text's `color`. The node passes through
 * unchanged. */
function animatedColor(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/** A system role at an opacity — a derivation, because it composes two tokens. */
function layer(role: RoleName, opacity: number): Derive<StaticColor> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/** The disabled rows every set shares: on-surface @0.12 for the container and
 * the outline, @0.38 for the content (label and both icon slots). */
const DISABLED_CONTAINER = layer("onSurface", 0.12);
const DISABLED_CONTENT = layer("onSurface", 0.38);

/** One ENABLED row's PUBLIC value contract (the override surface of
 * `md.comp.chip.<set>.enabled[.unselected|.selected].*`). Declared BEFORE
 * the defaults; see the header's leaf-contracts note for the per-slot
 * classification. */
export interface ChipEnabledRowContract {
  /** Static: `layerBackground` passes it through `blend(...)`. `null` = the
   * transparent flat unselected sets. */
  container: StaticColor | null;
  /** Static: the elevated form's container — the same `blend`/View
   * background path. */
  elevatedContainer: StaticColor;
  /** The row's animated slots → View `borderColor`; `null` when the row
   * draws no border (selected fills, elevated rows). */
  outline: {
    rest: AnimatedColor | null;
    focus: AnimatedColor | null;
  };
  /** The label Text's `color`. */
  label: AnimatedColor;
  /** Static: the Icon Canvas color (also the selected check's color). */
  leadingIcon: StaticColor;
  /** Static: the ✕ Icon Canvas color; also its ripple/`withAlpha` layers. */
  trailingIcon: StaticColor;
  /** Static: `withAlpha`/`blend` in `layerBackground`. */
  stateLayer: StaticColor;
  /** Static: the Android ripple `withAlpha` + the ink color. */
  pressedLayer: StaticColor;
}

/** One DISABLED row's PUBLIC value contract — no interaction split (the
 * engine skips hover/focus while disabled), so the outline is a single
 * leaf. */
export interface ChipDisabledRowContract {
  /** Static: the same `blend`/View background path; `null` = the flat sets
   * (no disabled container row). */
  container: StaticColor | null;
  /** Static: the elevated form's disabled fill. */
  elevatedContainer: StaticColor;
  /** Animated: View `borderColor` only; `null` when a selected container
   * replaces the border. */
  outline: AnimatedColor | null;
  /** The label Text's `color` (its `layer(...)` default does not constrain
   * the slot). */
  label: AnimatedColor;
  /** Static: the Icon Canvas color. */
  leadingIcon: StaticColor;
  /** Static: the Icon Canvas color. */
  trailingIcon: StaticColor;
}

/** A non-selectable set (assist/suggestion): one enabled and one disabled
 * row. */
export interface ChipPlainSetContract {
  enabled: ChipEnabledRowContract;
  disabled: ChipDisabledRowContract;
}

/** A selectable set (filter/input): unselected/selected rows on both the
 * enabled and the disabled side. */
export interface ChipSelectableSetContract {
  enabled: {
    unselected: ChipEnabledRowContract;
    selected: ChipEnabledRowContract;
  };
  disabled: {
    unselected: ChipDisabledRowContract;
    selected: ChipDisabledRowContract;
  };
}

/** `md.comp.chip.*` — the Chip family's PUBLIC value contract, the single
 * source for the component read (`useCompTokens<ChipTokenContract>`), the
 * resolver tree (`ChipTokenTree`), the app's `md.comp.chip.*` and its
 * overrides. Never derived from `typeof CHIP_TOKENS`. */
export interface ChipTokenContract {
  assist: ChipPlainSetContract;
  suggestion: ChipPlainSetContract;
  filter: ChipSelectableSetContract;
  input: ChipSelectableSetContract;
}

/** A disabled row. `outline` is the shared @0.12 pair unless the row draws no
 * border (a selected container replaces it); `container` is the @0.12 fill for
 * the rows that stay filled when disabled. */
function disabledRow(
  outline: ComponentDefaults<ChipDisabledRowContract>["outline"],
  container: ComponentDefaults<ChipDisabledRowContract>["container"] = null,
): ComponentDefaults<ChipDisabledRowContract> {
  return {
    container,
    elevatedContainer: DISABLED_CONTAINER,
    outline,
    label: DISABLED_CONTENT,
    leadingIcon: DISABLED_CONTENT,
    trailingIcon: DISABLED_CONTENT,
  };
}

/** `md.comp.chip.*` — the Chip family's token definitions, CHECKED against
 * the contract above (a wrong or missing default is a compile error). */
export const CHIP_TOKENS: ComponentDefaults<ChipTokenContract> = {
  assist: {
    enabled: {
      container: null,
      elevatedContainer: color("surfaceContainerLow"),
      outline: { rest: animatedColor("outlineVariant"), focus: animatedColor("onSurface") },
      label: animatedColor("onSurface"),
      leadingIcon: color("primary"),
      trailingIcon: color("onSurfaceVariant"),
      stateLayer: color("onSurface"),
      pressedLayer: color("onSurface"),
    },
    disabled: disabledRow(DISABLED_CONTAINER),
  },
  suggestion: {
    enabled: {
      container: null,
      elevatedContainer: color("surfaceContainerLow"),
      outline: { rest: animatedColor("outlineVariant"), focus: animatedColor("onSurfaceVariant") },
      label: animatedColor("onSurfaceVariant"),
      leadingIcon: color("primary"),
      trailingIcon: color("onSurfaceVariant"),
      stateLayer: color("onSurfaceVariant"),
      pressedLayer: color("onSurfaceVariant"),
    },
    disabled: disabledRow(DISABLED_CONTAINER),
  },
  filter: {
    enabled: {
      unselected: {
        container: null,
        elevatedContainer: color("surfaceContainerLow"),
        outline: { rest: animatedColor("outlineVariant"), focus: animatedColor("onSurfaceVariant") },
        label: animatedColor("onSurfaceVariant"),
        leadingIcon: color("primary"),
        trailingIcon: color("onSurfaceVariant"),
        stateLayer: color("onSurfaceVariant"),
        // The set's swapped pressed row: the press ripples the color the chip
        // is about to become.
        pressedLayer: color("onSecondaryContainer"),
      },
      selected: {
        container: color("secondaryContainer"),
        elevatedContainer: color("secondaryContainer"),
        // A selected chip fills its container and draws no border.
        outline: { rest: null, focus: null },
        label: animatedColor("onSecondaryContainer"),
        leadingIcon: color("onSecondaryContainer"),
        trailingIcon: color("onSecondaryContainer"),
        stateLayer: color("onSecondaryContainer"),
        // The other half of the swapped pressed pair.
        pressedLayer: color("onSurfaceVariant"),
      },
    },
    disabled: {
      unselected: disabledRow(DISABLED_CONTAINER),
      // The disabled SELECTED container still fills (on-surface @0.12), unlike
      // the unselected outline-only row.
      selected: disabledRow(null, DISABLED_CONTAINER),
    },
  },
  input: {
    enabled: {
      unselected: {
        container: null,
        // NO elevated input set exists; this mirrors the filter value only so
        // the row shape is uniform (the elevated prop is ignored for input).
        elevatedContainer: color("surfaceContainerLow"),
        outline: { rest: animatedColor("outlineVariant"), focus: animatedColor("onSurfaceVariant") },
        label: animatedColor("onSurfaceVariant"),
        leadingIcon: color("onSurfaceVariant"),
        trailingIcon: color("onSurfaceVariant"),
        stateLayer: color("onSurfaceVariant"),
        pressedLayer: color("onSurfaceVariant"),
      },
      selected: {
        container: color("secondaryContainer"),
        elevatedContainer: color("secondaryContainer"),
        outline: { rest: null, focus: null },
        label: animatedColor("onSecondaryContainer"),
        // The icon STAYS mounted when selected (no check swap), only recolored.
        leadingIcon: color("primary"),
        trailingIcon: color("onSecondaryContainer"),
        stateLayer: color("onSecondaryContainer"),
        pressedLayer: color("onSecondaryContainer"),
      },
    },
    disabled: {
      unselected: disabledRow(DISABLED_CONTAINER),
      selected: disabledRow(null, DISABLED_CONTAINER),
    },
  },
};

/** The Chip token tree's type (what ./chip's color resolver reads) — from
 * the explicit contract, never inferred from the defaults' narrow
 * expressions. */
export type ChipTokenTree = ComponentTokenTree<ChipTokenContract>;
