/**
 * The Navigation bar's component tokens (md.comp.nav-bar.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`(md) => md.sys.color.secondaryContainer`) or an explicit DERIVATION
 * (`derive((md) => withAlpha(md.sys.color.onSurfaceVariant(), 0.38))` → the
 * disabled content). The public value contract (`NavigationBarTokenContract`)
 * is declared before the defaults and every leaf is checked against it.
 * Per-leaf typing: the indicator pill and the item labels land on View
 * `backgroundColor` / Text `color` slots (`(md) => md.sys.color.…` — an
 * override may supply an AnimatedNode); the bar fill is the hover/focus `blend`
 * input, the item icons paint on the static `Icon`, and the state layers run
 * `blend`/`withAlpha`/`ripple.ink`/the Android ripple — those stay
 * `(md) => md.sys.color.…`/`derive(...)` strings (a `StaticColor`). The bar's
 * geometry (64dp flexible height, 56×32 indicator, the horizontal 40dp pill,
 * paddings, label-medium type) and its behavior notes stay in ./tokens.json;
 * the color tables are not there any more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the MD3 Expressive navigation-bar token sets (hub
 * `components/navigation-bar/specs.md` snapshot 2026-05-18: "Nav bar - Common"
 * + "Nav bar - Item - Vertical" + "Nav bar - Item - Horizontal"),
 * cross-checked against androidx material3 `NavigationBar.kt` /
 * `ShortNavigationBar.kt` / `NavigationItem.kt` (v0_11_0) and
 * `tokens/NavigationBarTokens.kt` / `NavigationBarVerticalItemTokens.kt` /
 * `NavigationBarHorizontalItemTokens.kt`. The hub wins on conflicts; deltas are
 * recorded here (the JSON's `androidxDelta` fields keep the non-color halves).
 *
 * - **container**: `surfaceContainer` (both sources agree).
 * - **indicator**: `secondaryContainer` (androidx `ItemActiveIndicatorColor`
 *   agrees).
 * - **active content**: icon `onSecondaryContainer` (androidx
 *   `ItemActiveIconColor`), label `secondary` (androidx
 *   `ItemActiveLabelTextColor = Secondary`). The baseline set's on-surface
 *   active label is deprecated and not applied.
 * - **inactive content**: icon + label `onSurfaceVariant` (both sources agree).
 * - **state layer**: `onSecondaryContainer` in BOTH selection states — the
 *   flexible set's rows (the baseline on-surface rows are deprecated).
 *   androidx ripples with the default content color (≈ on-surface on inactive
 *   items); the hub's on-secondary-container layer is applied, the androidx
 *   default recorded in the JSON's old `colors.androidxDelta`.
 * - **horizontal (start-position) item**: a selected start-position label
 *   resolves to the ACTIVE ICON color (`onSecondaryContainer`) instead of the
 *   vertical `secondary` row — androidx
 *   `ShortNavigationBarItemDefaults.colors()`
 *   `selectedTextColorStartIconPosition = ItemActiveIconColor`, which androidx
 *   itself flags as a TODO ("Replace with the correct token once it is
 *   available in NavigationBarTokens"); the hub publishes no per-position label
 *   row, so the androidx addition is applied verbatim.
 * - **disabled**: NO disabled rows exist in any hub nav-bar set. The treatment
 *   is androidx evidence applied and recorded as an androidxDelta: the inactive
 *   content colors at `DisabledAlpha` 0.38 for selected and unselected items
 *   alike, with the indicator kept undimmed (androidx `NavigationBarItemColors`
 *   ignores `enabled` for the indicator color).
 *
 * ## Paths (the override keys)
 *
 *   md.comp.navigation-bar.container
 *   md.comp.navigation-bar.item.indicator
 *   md.comp.navigation-bar.item.<active|inactive>.{icon,label,stateLayer}
 *   md.comp.navigation-bar.item.active.labelHorizontal
 *   md.comp.navigation-bar.item.disabled.content
 */

import { derive } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from "../../foundation/component-tokens";
import { withAlpha } from "../../foundation/theme";

/**
 * The navigation bar's PUBLIC value contract, declared BEFORE the defaults.
 *
 * Leaves name the value nsh's consuming field accepts: the indicator pill and
 * every label land in animatable View/Text color slots (`AnimatedColor`); the
 * bar fill, the item icons, the state layers and the disabled content all have
 * static consumers (`blend`, the Icon Canvas paint, `withAlpha`, the ripple
 * ink), so they stay `StaticColor`.
 */
export interface NavigationBarTokenContract {
  container: StaticColor;
  item: {
    indicator: AnimatedColor;
    active: {
      icon: StaticColor;
      label: AnimatedColor;
      labelHorizontal: AnimatedColor;
      stateLayer: StaticColor;
    };
    inactive: {
      icon: StaticColor;
      label: AnimatedColor;
      stateLayer: StaticColor;
    };
    disabled: {
      content: StaticColor;
    };
  };
}

/** `md.comp.navigation-bar.*` — the navigation bar's token definitions,
 * checked against the contract above. */
export const NAVIGATION_BAR_TOKENS: ComponentDefaults<NavigationBarTokenContract> = {
  // STATIC: the item hover/focus backgrounds blend their layers INTO this
  // fill (theme stateLayerBackground semantics).
  container: (md) => md.sys.color.surfaceContainer,
  item: {
    // The active indicator's fill, drawn for every selection state (its
    // opacity carries the selection) — one leaf, undimmed when disabled. It
    // lands on the pill View's `backgroundColor` (animatable).
    indicator: (md) => md.sys.color.secondaryContainer,
    active: {
      // STATIC: the Icon paint takes a ColorValue.
      icon: (md) => md.sys.color.onSecondaryContainer,
      // The selected label's Text color (animatable).
      label: (md) => md.sys.color.secondary,
      // The horizontal (iconPosition "start") item's selected label: the
      // active ICON color (androidx selectedTextColorStartIconPosition) —
      // the same Text slot.
      labelHorizontal: (md) => md.sys.color.onSecondaryContainer,
      // One layer row for BOTH selection states (the flexible set) — STATIC:
      // the hover/focus blend + the ripple/ink machinery.
      stateLayer: (md) => md.sys.color.onSecondaryContainer,
    },
    inactive: {
      // STATIC: the Icon paint.
      icon: (md) => md.sys.color.onSurfaceVariant,
      // The resting label's Text color (animatable).
      label: (md) => md.sys.color.onSurfaceVariant,
      // The expressive row: inactive items layer on-secondary-container too
      // (the baseline on-surface rows are deprecated) — STATIC: the layer
      // machinery as above.
      stateLayer: (md) => md.sys.color.onSecondaryContainer,
    },
    disabled: {
      // No hub disabled rows exist — androidx dims the UNSELECTED content
      // colors to 0.38 for selected and unselected items alike. The indicator
      // is not dimmed, so it has no disabled leaf. The derivation composes
      // in JS (`withAlpha`), so it stays a string.
      content: derive((md) => withAlpha(md.sys.color.onSurfaceVariant(), 0.38)),
    },
  },
};
