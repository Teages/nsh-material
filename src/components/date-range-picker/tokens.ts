/**
 * The Date Range Picker's component tokens — namespace
 * `comp.dateRangePicker.*`, registration key `dateRangePicker`.
 *
 * The hub has NO `md.comp.date-range-picker` namespace: range selection is
 * published ONLY inside the modal date-picker set as
 * `md.comp.date-picker.modal.range-selection.*` (plus the shared modal date
 * grid rows `md.comp.date-picker.modal.date.*` / `.weekdays.*`). This
 * component is the embedded bare range grid, so the hub's modal SURFACE
 * chrome (container/header/headline/divider) belongs to the caller and is
 * recorded as not-applied in ./tokens.json `modalSurface`, while the rows
 * this grid actually renders are published here under the family's own
 * namespace with the hub's row names verbatim:
 *
 *   comp.dateRangePicker.date.container.{shape,width,height}
 *   comp.dateRangePicker.date.labelText.{font,size,lineHeight,tracking,weight,type}
 *   comp.dateRangePicker.date.unselected.{labelText.color,hover,focus,pressed}
 *   comp.dateRangePicker.date.today.container.outline.{color,width}
 *   comp.dateRangePicker.date.today.{labelText.color,hover,focus,pressed}
 *   comp.dateRangePicker.date.selected.container.color
 *   comp.dateRangePicker.date.selected.{labelText.color,hover,focus,pressed}
 *   comp.dateRangePicker.date.inRange.{labelText.color,hover,focus,pressed}
 *   comp.dateRangePicker.date.hover/focus/pressed.stateLayer.opacity
 *   comp.dateRangePicker.rangeSelection.activeIndicator.container.{color,shape,height}
 *   comp.dateRangePicker.rangeSelection.month.subhead.{font,size,lineHeight,tracking,weight,type,color}
 *   comp.dateRangePicker.weekdays.labelText.{font,size,lineHeight,tracking,weight,type,color}
 *   comp.dateRangePicker.date.disabled.labelText.color        (engineering: androidx DisabledAlpha)
 *   comp.dateRangePicker.date.disabled.selectedContainer       (engineering)
 *   comp.dateRangePicker.date.disabled.selectedContent         (engineering)
 *
 * The in-range BAND fill is `rangeSelection.activeIndicator.container.color`
 * (the hub's `range-selection.active-indicator.container.color`); the
 * in-range label and its state layers are the hub's
 * `range-selection.date.in-range.*` rows. The ".opcaity" duplicate rows the
 * hub itself annotates as a fixed spelling are transcribed once, under the
 * corrected `.opacity` name. The disabled rows are NOT hub rows (neither
 * date set publishes them): they are the androidx `DisabledAlpha` 0.38
 * evidence, documented as engineering.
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
 * - **endpoints**: container primary, label on-primary, layer on-primary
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
 *   DateTodayLabelTextColor / DateTodayContainerOutlineColor agree).
 * - **unselected**: label on-surface, layer on-surface-variant (androidx
 *   DateUnselectedLabelTextColor agrees; the layer follows the hub's
 *   unselected state-layer row).
 * - **weekdays / subhead**: weekdays on-surface (body-large), month subhead
 *   on-surface-variant (title-small) — androidx WeekdaysLabelTextColor /
 *   RangeSelectionMonthSubheadColor agree.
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
 * ## Value channels
 *
 * Colors are sys references or explicit derivations. Typography rows are the
 * hub's five COLUMN rows over `md.sys.typescale.*` plus the `type` aggregate
 * DERIVED from exactly those columns (`textStyleFromColumns`) — a column
 * override reaches the aggregate and a direct `type` assignment still wins.
 * Shape/geometry rows are addressable leaves (`container.shape` is the
 * `md.sys.shape.corner.full` token, `container.width/height` the 40dp cell,
 * `activeIndicator.container.height` the 40dp band, outline width 1). State
 * layer opacity rows publish the sys rates so a theme can retune one state
 * without reaching for the foundation helper.
 */

import { derive, textStyleFromColumns } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenNode,
  StaticColor,
  TypeColumnNodes,
} from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode, TypescaleRow } from "../../foundation/material-theme";
import { typeStyleFrom } from "../../foundation/theme";
import type { CornerToken, TypeRole } from "../../foundation/theme";
import { withAlpha } from "../../foundation/theme";
import type { TextStyle } from "nsh";

/** The registration key / override address (`md.comp.dateRangePicker.*`). */
export const DATE_RANGE_PICKER_TOKEN_NAME = "dateRangePicker";

/** One hub TYPOGRAPHY row: its five columns plus the `type` aggregate the
 * renderer hands the Text. */
export interface DateRangePickerTypeTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null;
  readonly size: number;
  readonly lineHeight: number;
  readonly tracking: number;
  readonly weight: NonNullable<TextStyle["fontWeight"]>;
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle;
}

/** One interaction row (`hover.*` / `focus.*` / `pressed.*`): the state
 * layer color plus its sys opacity. */
export interface DateRangePickerStateLayerTokenContract {
  /** Static: `withAlpha`, `ripple.ink` and the hover/focus blend. */
  readonly color: StaticColor;
  /** The sys `<state>.stateLayerOpacity` row. */
  readonly opacity: number;
}

/** The three interaction rows a day state publishes (the hub repeats the
 * enabled row for every state). */
export interface DateRangePickerStateTokenContract {
  readonly hover: { readonly stateLayer: DateRangePickerStateLayerTokenContract };
  readonly focus: { readonly stateLayer: DateRangePickerStateLayerTokenContract };
  readonly pressed: { readonly stateLayer: DateRangePickerStateLayerTokenContract };
}

/** A plain day row: the label color + the three interaction rows. */
export interface DateRangePickerDayStateTokenContract
  extends DateRangePickerStateTokenContract {
  /** The cell Text's `color` (animated). */
  readonly labelText: { readonly color: AnimatedColor };
}

/** The today row adds the ring that draws on every non-selected today cell. */
export interface DateRangePickerTodayTokenContract
  extends DateRangePickerDayStateTokenContract {
  readonly container: {
    readonly outline: {
      /** The cell View's `borderColor` (animated). */
      readonly color: AnimatedColor;
      readonly width: number;
    };
  };
}

/** A filled day row (the selected endpoint). */
export interface DateRangePickerSelectedTokenContract
  extends DateRangePickerDayStateTokenContract {
  readonly container: {
    /** Static: the fill is also pre-blended into the hover/focus composite
     * (`stateLayerBackground` → `blend`). */
    readonly color: StaticColor;
  };
}

/** A disabled day row — NOT a hub row: the androidx `DisabledAlpha` 0.38
 * evidence, kept as its own addressable rows (the labels are Texts, the
 * endpoint circle a View fill). */
export interface DateRangePickerDisabledTokenContract {
  readonly labelText: {
    /** The plain disabled label (`onSurface` @ 0.38). */
    readonly color: AnimatedColor;
  };
  /** The disabled endpoint circle (`primary` @ 0.38). */
  readonly selectedContainer: StaticColor;
  /** The disabled endpoint's label (`onPrimary` @ 0.38). */
  readonly selectedContent: AnimatedColor;
}

/** `comp.dateRangePicker.date.*` — the shared modal date grid rows. */
export interface DateRangePickerDateTokenContract {
  readonly container: {
    /** `md.sys.shape.corner.full` — the endpoint circle. */
    readonly shape: CornerToken | "full";
    readonly width: number;
    readonly height: number;
  };
  readonly labelText: DateRangePickerTypeTokenContract;
  readonly unselected: DateRangePickerDayStateTokenContract;
  readonly today: DateRangePickerTodayTokenContract;
  readonly selected: DateRangePickerSelectedTokenContract;
  /** The in-range row: label + state layers; the band FILL is
   * `rangeSelection.activeIndicator.container.color`. */
  readonly inRange: DateRangePickerDayStateTokenContract;
  readonly disabled: DateRangePickerDisabledTokenContract;
  /** The shared per-state opacities (`date.hover.stateLayer.opacity`). */
  readonly hover: { readonly stateLayer: { readonly opacity: number } };
  readonly focus: { readonly stateLayer: { readonly opacity: number } };
  readonly pressed: { readonly stateLayer: { readonly opacity: number } };
}

/** `comp.dateRangePicker.rangeSelection.*` — the hub's range-selection
 * override rows that the bare grid renders. */
export interface DateRangePickerRangeSelectionTokenContract {
  readonly activeIndicator: {
    readonly container: {
      /** The in-range band fill (secondary-container). */
      readonly color: StaticColor;
      readonly shape: CornerToken | "full";
      readonly height: number;
    };
  };
  readonly month: { readonly subhead: DateRangePickerTypeTokenContract & {
    /** The month subhead Text's `color` (animated). */
    readonly color: AnimatedColor;
  } };
}

/** `md.comp.date-range-picker.*` — the Date Range Picker's public value
 * contract, declared BEFORE its defaults. */
export interface DateRangePickerTokenContract {
  readonly date: DateRangePickerDateTokenContract;
  readonly rangeSelection: DateRangePickerRangeSelectionTokenContract;
  readonly weekdays: {
    readonly labelText: DateRangePickerTypeTokenContract & {
      /** The weekday Text's `color` (animated). */
      readonly color: AnimatedColor;
    };
  };
}

/** The sys typescale row node of one role. */
function typescaleRow(md: BaseTheme, role: TypeRole): TokenNode<TypescaleRow> {
  return (md.sys.typescale as unknown as Record<TypeRole, TokenNode<TypescaleRow>>)[role];
}

/** One hub TYPOGRAPHY row built from the five spec columns, with `type`
 * derived from exactly those columns. */
function typescaleColumns(role: TypeRole, pick: (comp: ComponentTokenNode) => TypeColumnNodes) {
  return {
    font: (md: BaseTheme) => typescaleRow(md, role).font,
    size: (md: BaseTheme) => typescaleRow(md, role).size,
    lineHeight: (md: BaseTheme) => typescaleRow(md, role).lineHeight,
    tracking: (md: BaseTheme) => typescaleRow(md, role).tracking,
    weight: (md: BaseTheme) => typescaleRow(md, role).weight,
    type: derive((md, comp) => textStyleFromColumns(typeStyleFrom(md, role), pick(comp))),
  };
}

const DATE_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { date: { labelText: TypeColumnNodes } }).date.labelText;
const SUBHEAD_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { rangeSelection: { month: { subhead: TypeColumnNodes } } })
    .rangeSelection.month.subhead;
const WEEKDAY_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { weekdays: { labelText: TypeColumnNodes } }).weekdays.labelText;

/** The sys typescale roles the hub rows use. */
const DATE_ROLE: TypeRole = "bodyLarge";
const SUBHEAD_ROLE: TypeRole = "titleSmall";
const WEEKDAY_ROLE: TypeRole = "bodyLarge";

/** One state layer row: the sys color reference plus its own sys rate. */
function stateLayer(
  role: "onSurfaceVariant" | "primary" | "onPrimary" | "onPrimaryContainer",
  state: "hover" | "focus" | "pressed",
): ComponentDefaults<DateRangePickerStateLayerTokenContract> {
  return {
    color: (md: BaseTheme) => md.sys.color[role],
    opacity: (md: BaseTheme) => md.sys.state[state].stateLayerOpacity,
  };
}

/** A day state's three interaction rows. */
function states(role: "onSurfaceVariant" | "primary" | "onPrimary" | "onPrimaryContainer") {
  return {
    hover: { stateLayer: stateLayer(role, "hover") },
    focus: { stateLayer: stateLayer(role, "focus") },
    pressed: { stateLayer: stateLayer(role, "pressed") },
  };
}

/** `comp.dateRangePicker.*` — the Date Range Picker's token definitions,
 * CHECKED against the contract above. */
export const DATE_RANGE_PICKER_TOKENS: ComponentDefaults<DateRangePickerTokenContract> = {
  date: {
    // md.comp.date-picker.modal.date.container.* — the 40dp modal cell.
    container: { shape: "full", width: 40, height: 40 },
    // md.comp.date-picker.modal.date.label-text.* = body-large.
    labelText: typescaleColumns(DATE_ROLE, DATE_COLUMNS),
    unselected: {
      // md...modal.date.unselected.label-text.color = on-surface.
      labelText: { color: (md) => md.sys.color.onSurface },
      // md...modal.date.unselected.<state>.state-layer.color =
      // on-surface-variant.
      ...states("onSurfaceVariant"),
    },
    today: {
      container: {
        outline: {
          // md...modal.date.today.container.outline.color / .width.
          color: (md) => md.sys.color.primary,
          width: 1,
        },
      },
      // md...modal.date.today.label-text.color = primary.
      labelText: { color: (md) => md.sys.color.primary },
      // md...modal.date.today.<state>.state-layer.color = primary.
      ...states("primary"),
    },
    selected: {
      container: {
        // md...modal.date.selected.container.color = primary (STATIC: the
        // fill is pre-blended into the hover/focus composite).
        color: (md) => md.sys.color.primary,
      },
      // md...modal.date.selected.label-text.color = on-primary.
      labelText: { color: (md) => md.sys.color.onPrimary },
      // md...modal.date.selected.<state>.state-layer.color = on-primary.
      ...states("onPrimary"),
    },
    inRange: {
      // range-selection.date.in-range.label-text.color = on-secondary-container.
      labelText: { color: (md) => md.sys.color.onSecondaryContainer },
      // range-selection.date.in-range.<state>.state-layer.color =
      // on-primary-container.
      ...states("onPrimaryContainer"),
    },
    // NOT hub rows — androidx DisabledAlpha evidence (see the header).
    disabled: {
      labelText: { color: derive((md) => withAlpha(md.sys.color.onSurface(), 0.38)) },
      selectedContainer: derive((md) => withAlpha(md.sys.color.primary(), 0.38)),
      selectedContent: derive((md) => withAlpha(md.sys.color.onPrimary(), 0.38)),
    },
    // md...modal.date.<state>.state-layer.opacity.
    hover: { stateLayer: { opacity: (md) => md.sys.state.hover.stateLayerOpacity } },
    focus: { stateLayer: { opacity: (md) => md.sys.state.focus.stateLayerOpacity } },
    pressed: { stateLayer: { opacity: (md) => md.sys.state.pressed.stateLayerOpacity } },
  },
  rangeSelection: {
    activeIndicator: {
      container: {
        // range-selection.active-indicator.container.color =
        // secondary-container (STATIC: the band fill feeds the blend).
        color: (md) => md.sys.color.secondaryContainer,
        // range-selection.active-indicator.container.shape = corner.full.
        shape: "full",
        // range-selection.active-indicator.container.height = 40dp.
        height: 40,
      },
    },
    month: {
      subhead: {
        // range-selection.month.subhead.* = title-small + on-surface-variant.
        ...typescaleColumns(SUBHEAD_ROLE, SUBHEAD_COLUMNS),
        color: (md) => md.sys.color.onSurfaceVariant,
      },
    },
  },
  weekdays: {
    labelText: {
      // md...modal.weekdays.label-text.* = body-large + on-surface.
      ...typescaleColumns(WEEKDAY_ROLE, WEEKDAY_COLUMNS),
      color: (md) => md.sys.color.onSurface,
    },
  },
};
