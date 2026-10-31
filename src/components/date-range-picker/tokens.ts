/**
 * The Date Range Picker's component tokens (md.comp.date-range-picker.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a
 * system role (`color("secondaryContainer")` → the range band, resolved in
 * the scope that reads the picker) or an explicit DERIVATION
 * (`layer("onSurface", 0.38)` → the disabled labels). Leaf contracts:
 * `DateRangePickerTokenContract` below (declared BEFORE the defaults) is the
 * per-leaf slot classification — labels and the today outline land only on a
 * Text `color` / View `borderColor` (animated, so an override may supply an
 * AnimatedNode; the disabled labels' `layer()` DEFAULT does not lock them),
 * while the fills that feed the hover/focus blend composite
 * (`stateLayerBackground` → `blend`) and every state layer (`withAlpha` /
 * `ripple.ink` / the Android ripple color) stay `StaticColor`. Geometry (280×7×6 grid,
 * 40dp cells, band height/shape, today outline WIDTH, weekday cell size,
 * header spacing), typescales and behavior stay in
 * ./tokens.json; the applied color columns are not in the
 * JSON any more.
 *
 * ## Where the tables come from
 *
 * The hub ships range-selection rows ONLY inside the modal set
 * (md.comp.date-picker.modal.range-selection.*); the docked set has none.
 * The applied rows are the modal set's shared day-grid rows PLUS every range
 * override, transcribed from the hub `components/date-pickers/specs.md`
 * snapshot (2026-05-18) and cross-checked against androidx material3
 * `DatePicker.kt` (defaultDatePickerColors / dayContentColor precedence) +
 * `DateRangePicker.kt` + `tokens/DatePickerModalTokens.kt` (v0_210). The hub
 * wins on conflicts; the deltas recorded in the old JSON are kept here:
 *
 * - **endpoints**: container primary, content on-primary, layer on-primary
 *   (androidx DateSelectedContainerColor / DateSelectedLabelTextColor /
 *   DateStateLayer* agree).
 * - **in-range band**: active-indicator container secondary-container,
 *   in-range label on-secondary-container (androidx
 *   RangeSelectionActiveIndicatorContainerColor / SelectionDateInRangeLabelTextColor
 *   agree). The in-range STATE LAYER is on-primary-container — the hub's
 *   range-selection.date.in-range.(hover|focus|pressed).state-layer rows
 *   (with the hub's ".opcaity" duplicate rows corrected); androidx
 *   tokenizes no per-state in-range layer (JSON
 *   `androidxDelta.inRangeStateLayers`). The label/layer pair deliberately
 *   differs, exactly as the old JSON recorded.
 * - **today**: label primary + 1dp primary outline (androidx
 *   DateTodayLabelTextColor / DateTodayContainerOutlineColor agree); the
 *   outline width stays in the JSON.
 * - **unselected**: label on-surface, layer on-surface-variant (androidx
 *   DateUnselectedLabelTextColor agrees; the layer follows the hub's
 *   unselected state-layer row).
 * - **weekdays / subhead**: weekdays on-surface (body-large), month subhead
 *   on-surface-variant (title-small) — androidx WeekdaysLabelTextColor /
 *   RangeSelectionMonthSubheadColor agree; the typescales stay in the JSON.
 * - **disabled**: neither hub set publishes disabled date rows; androidx
 *   derives them with DisabledAlpha (0.38) and the in-source "no token
 *   values for the disabled states" TODO — applied as the concrete evidence
 *   (JSON `androidxDelta.disabledDateRows`): plain labels on-surface @0.38,
 *   a disabled endpoint's circle primary @0.38 with an on-primary @0.38
 *   label. The band stays full-alpha (no disabled row exists in either
 *   source — recorded, not merged).
 * - **surface chrome**: the modal container/header rows are
 *   transcribed-not-applied (JSON `modalSurface`); this component is the
 *   embedded bare grid, so they have no tokens here.
 * - **non-color deltas** (recorded in the JSON, unchanged here): modal
 *   container height 524dp (hub) vs androidx 568dp
 *   (`androidxDelta.containerHeight`); androidx animates day content colors
 *   on DefaultEffects (`androidxDelta.colorAnimation`); androidx
 *   setSelection throws on invalid pairs while the controlled props
 *   normalize (`androidxDelta.setSelection`).
 *
 * ## Paths (the override keys)
 *
 *   md.comp.date-range-picker.day.unselected.{content,stateLayer}
 *   md.comp.date-range-picker.day.today.{content,outline,stateLayer}
 *   md.comp.date-range-picker.day.selected.{container,content,stateLayer}
 *   md.comp.date-range-picker.day.inRange.{container,content,stateLayer}
 *   md.comp.date-range-picker.day.disabled.{content,selectedContainer,selectedContent}
 *   md.comp.date-range-picker.weekdays
 *   md.comp.date-range-picker.subhead
 *
 * The `day` groups mirror ./date-picker-tokens (unselected / today /
 * selected / disabled) so the two calendars stay consistent; the range grid
 * is the one that adds `inRange`.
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
 * what keeps the token a live reference instead of a copied string. STATIC:
 * the day state layers go through `withAlpha` (the Android ripple color),
 * `ripple.ink` and the pre-blended hover/focus composite, and the selected
 * and in-range fills feed that same composite — none of those slots can
 * animate. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<StaticColor> {
  return (md) => md.sys.color[role];
}

/** A reference whose consumed slot is a View `backgroundColor`/`borderColor`
 * or a Text `color` — nsh animates all three, so the node passes through
 * unchanged. */
function animatedColor(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/** A system role at an opacity — a derivation, because it composes two
 * tokens (the androidx DisabledAlpha fallback rows: @0.38). */
function layer(role: RoleName, opacity: number): Derive<string> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/** `md.comp.date-range-picker.*` — the Date Range Picker's public value
 * contract, declared BEFORE its defaults (the Card pilot's pattern). Each
 * leaf names the nsh slot that consumes it, not the literal a default
 * happens to use. */

/** The plain and in-range day rows: a day-number Text and a state layer. */
export interface DateRangePickerDayStateTokenContract {
  /** The cell Text's `color` (animated). */
  content: AnimatedColor;
  /** Static: `withAlpha`, `ripple.ink` and the hover/focus blend. */
  stateLayer: StaticColor;
}

/** The today row adds the ring that draws on every non-selected today cell. */
export interface DateRangePickerTodayTokenContract {
  /** The cell Text's `color` (animated). */
  content: AnimatedColor;
  /** The cell View's `borderColor` (animated). */
  outline: AnimatedColor;
  /** Static: `withAlpha`, `ripple.ink` and the hover/focus blend. */
  stateLayer: StaticColor;
}

/** A filled day row (endpoint or in-range band). */
export interface DateRangePickerFilledTokenContract {
  /** Static: the fill is also pre-blended into the hover/focus composite
   * (`stateLayerBackground` → `blend`). */
  container: StaticColor;
  /** The cell Text's `color` (animated). */
  content: AnimatedColor;
  /** Static: `withAlpha`, `ripple.ink` and the hover/focus blend. */
  stateLayer: StaticColor;
}

/** The androidx DisabledAlpha fallback rows. */
export interface DateRangePickerDisabledTokenContract {
  /** The cell Text's `color` (animated; the @0.38 DEFAULT is a derivation,
   * which does not lock the slot). */
  content: AnimatedColor;
  /** Static: the endpoint circle is also pre-blended into the hover/focus
   * composite. */
  selectedContainer: StaticColor;
  /** The endpoint Text's `color` (animated). */
  selectedContent: AnimatedColor;
}

/** `md.comp.date-range-picker.*` — the Date Range Picker's token contract. */
export interface DateRangePickerTokenContract {
  day: {
    unselected: DateRangePickerDayStateTokenContract;
    today: DateRangePickerTodayTokenContract;
    selected: DateRangePickerFilledTokenContract;
    inRange: DateRangePickerFilledTokenContract;
    disabled: DateRangePickerDisabledTokenContract;
  };
  /** The weekday header Text's `color` (animated). */
  weekdays: AnimatedColor;
  /** The month subhead Text's `color` (animated). */
  subhead: AnimatedColor;
}

/** `md.comp.date-range-picker.*` — the Date Range Picker's token
 * definitions, CHECKED against the contract above (the annotation fixes the
 * public value type without changing a single design value). */
export const DATE_RANGE_PICKER_TOKENS: ComponentDefaults<DateRangePickerTokenContract> = {
  // The calendar grid's cell states — the same groups ./date-picker-tokens
  // defines, plus the range band.
  day: {
    unselected: {
      content: animatedColor("onSurface"),
      stateLayer: color("onSurfaceVariant"),
    },
    today: {
      content: animatedColor("primary"),
      outline: animatedColor("primary"),
      stateLayer: color("primary"),
    },
    selected: {
      // STATIC: the endpoint circle is also pre-blended into the hover/focus
      // state composite (stateLayerBackground → blend).
      container: color("primary"),
      content: animatedColor("onPrimary"),
      stateLayer: color("onPrimary"),
    },
    // md.comp.date-picker.modal.range-selection.active-indicator.container +
    // .date.in-range.label-text / state-layer rows (androidx agrees on the
    // container and label; the layer is hub-only). The band container is
    // STATIC: it feeds the hover/focus blend composite like the endpoint
    // circle does.
    inRange: {
      container: color("secondaryContainer"),
      content: animatedColor("onSecondaryContainer"),
      stateLayer: color("onPrimaryContainer"),
    },
    // Neither hub set defines disabled date rows: the androidx DisabledAlpha
    // fallback (0.38). A disabled endpoint keeps its circle at 38% with a
    // 38% on-primary label; the band stays full-alpha. The labels draw on
    // Texts; the derivations compose in JS (withAlpha), so they stay strings.
    disabled: {
      content: layer("onSurface", 0.38),
      selectedContainer: layer("primary", 0.38),
      selectedContent: layer("onPrimary", 0.38),
    },
  },
  weekdays: animatedColor("onSurface"),
  // The hub's range-selection month-subhead row (androidx agrees).
  subhead: animatedColor("onSurfaceVariant"),
};

/** The Date Range Picker token tree's type (what ./date-range-picker's color
 * resolvers read) — from the explicit contract, never inferred from the
 * defaults. */
export type DateRangePickerTokenTree = ComponentTokenTree<DateRangePickerTokenContract>;
