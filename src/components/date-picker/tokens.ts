/**
 * The Date Picker family's component tokens — the hub's THREE date sets,
 * namespace `comp.datePicker.*` and `comp.dateInput.*`:
 *
 *   md.comp.date-picker.docked    → comp.datePicker.docked.*    (96 rows)
 *   md.comp.date-picker.modal     → comp.datePicker.modal.*     (111 rows)
 *   md.comp.date-input.modal      → comp.dateInput.modal.*      (22 rows)
 *
 * The hub publishes DOCKED and MODAL as SEPARATE component token sets, so
 * they are separate CHILDREN of `comp.datePicker` (`comp.datePicker.docked.*`
 * / `comp.datePicker.modal.*`) — never merged into one row set even where the
 * values agree: an app must be able to override one surface without the other.
 * `md.comp.date-input` is its OWN component namespace (`comp.dateInput`), so
 * the modal input surface is `comp.dateInput.modal.*`, not a child of the
 * calendar picker. Multi-word hub segments camelCase exactly like
 * `search-bar`/`nav-bar`: `menu-button` → `menuButton`, `label-text` →
 * `labelText`, `outside-month` → `outsideMonth`, `supporting-text` →
 * `supportingText`, `state-layer` → `stateLayer`; every other row keeps the
 * hub's own name.
 *
 * ## Rows (the hub's tables, row names verbatim)
 *
 *   docked.container.{color,elevation,shape,width,height}
 *   docked.header.height
 *   docked.menuButton.labelText.{font,size,lineHeight,tracking,weight,type,color}
 *   docked.date.container.{shape,width,height}
 *   docked.date.labelText.{font,size,lineHeight,tracking,weight,type}
 *   docked.date.unselected.labelText.color
 *   docked.date.unselected.outsideMonth.labelText.{color,opacity}
 *   docked.date.today.container.outline.{color,width}
 *   docked.date.today.labelText.color
 *   docked.date.selected.container.color
 *   docked.date.selected.labelText.color
 *   docked.date.{unselected,today,selected}.{hover,focus,pressed}.stateLayer.color
 *   docked.date.{hover,focus,pressed}.stateLayer.opacity
 *   docked.weekdays.labelText.{font,size,lineHeight,tracking,weight,type,color}
 *
 *   modal.container.{color,elevation,shape,width,height}
 *   modal.header.container.{width,height}
 *   modal.header.headline.{font,size,lineHeight,tracking,weight,type,color}
 *   modal.header.supportingText.{font,size,lineHeight,tracking,weight,type,color}
 *   modal.date.* and modal.weekdays.*   (same rows as docked, date 40×40,
 *                                        NO outsideMonth group — the modal set
 *                                        publishes no outside-month row)
 *
 *   dateInput.modal.container.{color,elevation,shape,width,height}
 *   dateInput.modal.header.container.{width,height}
 *   dateInput.modal.header.headline.* / supportingText.*
 *
 * ## Not hub rows (documented engineering rows, kept here because they are
 * consumed through this tree — the JSON keeps the matching provenance)
 *
 * - `comp.datePicker.docked.date.disabled.labelText.color` — NEITHER date set
 *   publishes disabled day rows. androidx `DatePicker.kt` draws disabled days
 *   with its DP `DisabledAlpha` (0.38); the row is the family's documented
 *   engineering fallback, derived as `withAlpha(onSurface, 0.38)`.
 * - `comp.datePicker.scrim` — neither set publishes scrim rows; androidx
 *   `ScrimDefaults` (md.sys.color.scrim @ 0.32) is the source, derived here.
 * - `comp.datePicker.modal.divider.color` — the modal anatomy's Divider has
 *   no token row in either snapshot; the md.comp.divider replacement (the R10
 *   Dialog ruling) supplies outline-variant, exactly the dialog precedent.
 *
 * ## Value channels
 *
 * Every color leaf is a sys REFERENCE or an explicit `derive(...)`; no baked
 * literal. Labels/outlines/scrims feed animatable Text/View color slots
 * (`AnimatedColor`); the rows composed through `withAlpha`/`blend`/the ripple
 * machinery (state layers, the selected fill) stay `StaticColor`. The `type`
 * row of every typography group is DERIVED from exactly its five column rows
 * (`textStyleFromColumns`), so a column override reaches the rendered
 * TextStyle while a direct `type` assignment still wins. Geometry and shape
 * are addressable leaves (the migration's point): container/cell/header
 * sizes, the today outline width and the corner tokens. Elevation rows are
 * the whole `md.sys.elevation.level3` node (`ElevationRow`), consumed through
 * its `boxShadow` channel.
 *
 * ## Where the tables come from
 *
 * Hub `components/date-pickers/specs.md` snapshot 2026-05-18 (the three
 * TOKEN_TABLE sets above), cross-checked against androidx material3
 * `DatePicker.kt` + `DatePickerDialog.kt` + `tokens/DatePickerModalTokens.kt`
 * + `tokens/DateInputModalTokens.kt` (v0_210). The hub wins on conflicts; the
 * deltas stay recorded in ./tokens.json (`androidxDelta`, `prior-build delta`,
 * `deprecated`, `notExposed` — the gap ledger is never deleted). Notable
 * rulings: the docked/modal day rows agree row-for-row; outside-month is a
 * DOCKED-only row (the modal set is blank there); the modal container height
 * is the hub's 524dp (androidx 568dp is recorded, not applied); the
 * surface-tint rows are deprecated and transcribed-not-applied; androidx
 * `TonalElevation = Level0` (the surface-container-high role carries the tint
 * and this file's level3 is the shadow row).
 *
 * ## Paths (the override keys)
 *
 *   comp.datePicker.docked.container.{color,elevation,shape,width,height}
 *   comp.datePicker.docked.header.height
 *   comp.datePicker.docked.menuButton.labelText.*
 *   comp.datePicker.docked.date.container.{shape,width,height}
 *   comp.datePicker.docked.date.labelText.*
 *   comp.datePicker.docked.date.unselected.{labelText.color,outsideMonth.labelText.*}
 *   comp.datePicker.docked.date.today.container.outline.{color,width}
 *   comp.datePicker.docked.date.today.labelText.color
 *   comp.datePicker.docked.date.selected.{container.color,labelText.color}
 *   comp.datePicker.docked.date.{unselected,today,selected}.{hover,focus,pressed}.stateLayer.color
 *   comp.datePicker.docked.date.{hover,focus,pressed}.stateLayer.opacity
 *   comp.datePicker.docked.weekdays.labelText.*
 *   comp.datePicker.modal.container.* / header.* / date.* / weekdays.*
 *   comp.datePicker.modal.divider.color
 *   comp.datePicker.scrim
 *   comp.dateInput.modal.container.* / header.*
 */

import { derive, textStyleFromColumns } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenNode,
  StaticColor,
  TypeColumnNodes,
} from "../../foundation/component-tokens";
import type { BaseTheme, ElevationRow, TokenNode, TypescaleRow } from "../../foundation/material-theme";
import type { CornerToken, RoleName, TypeRole } from "../../foundation/theme";
import { typeStyleFrom, withAlpha } from "../../foundation/theme";
import type { TextStyle } from "nsh";

/** The calendar picker's registration key / override address: the hub's
 * `md.comp.date-picker.*` namespace is `comp.datePicker.*`. */
export const DATE_PICKER_TOKEN_NAME = "datePicker";

/** The modal date INPUT's registration key: the hub's `md.comp.date-input.*`
 * namespace is `comp.dateInput.*` (its own component, not a picker child). */
export const DATE_INPUT_TOKEN_NAME = "dateInput";

/** One hub TYPOGRAPHY row: the five columns plus the `type` aggregate. */
export interface DatePickerTypeTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null;
  readonly size: number;
  readonly lineHeight: number;
  readonly tracking: number;
  readonly weight: NonNullable<TextStyle["fontWeight"]>;
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle;
}

/** One state-layer row (`{hover,focus,pressed}.stateLayer`): the color is
 * static because every consumer composes it through `withAlpha`/`blend`/the
 * ripple ink. */
export interface DatePickerStateLayerTokenContract {
  readonly color: StaticColor;
}

/** One state-layer OPACITY row (`date.<state>.stateLayer.opacity`). */
export interface DatePickerStateLayerOpacityTokenContract {
  readonly stateLayer: { readonly opacity: number };
}

/** The docked set's outside-month label group
 * (`date.unselected.outside-month.label-text.*`). */
export interface DatePickerOutsideMonthTokenContract {
  readonly labelText: { readonly color: AnimatedColor; readonly opacity: number };
}

/** The day grid of ONE set (`md.comp.date-picker.<docked|modal>.date.*`).
 * The two sets share this structure; the modal set omits `outsideMonth`
 * (the hub publishes no such row there). */
export interface DatePickerDateTokenContract {
  /** `md.sys.shape.corner.full` — a circle at the cell size. */
  readonly container: {
    readonly shape: CornerToken | "full";
    readonly width: number;
    readonly height: number;
  };
  /** `date.label-text.*` = body-large (the five columns + derived `type`). */
  readonly labelText: DatePickerTypeTokenContract;
  readonly unselected: {
    readonly labelText: { readonly color: AnimatedColor };
    readonly hover: { readonly stateLayer: DatePickerStateLayerTokenContract };
    readonly focus: { readonly stateLayer: DatePickerStateLayerTokenContract };
    readonly pressed: { readonly stateLayer: DatePickerStateLayerTokenContract };
  };
  readonly today: {
    readonly container: {
      readonly outline: { readonly color: AnimatedColor; readonly width: number };
    };
    readonly labelText: { readonly color: AnimatedColor };
    readonly hover: { readonly stateLayer: DatePickerStateLayerTokenContract };
    readonly focus: { readonly stateLayer: DatePickerStateLayerTokenContract };
    readonly pressed: { readonly stateLayer: DatePickerStateLayerTokenContract };
  };
  readonly selected: {
    /** Static: pre-blended into the hover/focus composite. */
    readonly container: { readonly color: StaticColor };
    readonly labelText: { readonly color: AnimatedColor };
    readonly hover: { readonly stateLayer: DatePickerStateLayerTokenContract };
    readonly focus: { readonly stateLayer: DatePickerStateLayerTokenContract };
    readonly pressed: { readonly stateLayer: DatePickerStateLayerTokenContract };
  };
  /** `date.<hover|focus|pressed>.state-layer.opacity` — the sys rates. */
  readonly hover: DatePickerStateLayerOpacityTokenContract;
  readonly focus: DatePickerStateLayerOpacityTokenContract;
  readonly pressed: DatePickerStateLayerOpacityTokenContract;
  /** ENGINEERING row (not a hub row): androidx `DisabledAlpha` 0.38. */
  readonly disabled: { readonly labelText: { readonly color: AnimatedColor } };
}

/** The DOCKED grid: the base rows plus the docked set's own
 * `unselected.outside-month.*` group (the modal set publishes none, so its
 * grid type does not even carry the row — absence is structural). */
export interface DatePickerDockedDateTokenContract extends DatePickerDateTokenContract {
  readonly unselected: DatePickerDateTokenContract["unselected"] & {
    readonly outsideMonth: DatePickerOutsideMonthTokenContract;
  };
}

/** One weekday header row (`weekdays.label-text.*`). */
export interface DatePickerWeekdaysTokenContract {
  readonly labelText: DatePickerTypeTokenContract & { readonly color: AnimatedColor };
}

/** The container rows every surface publishes (`container.*`). */
export interface DatePickerContainerTokenContract {
  readonly color: AnimatedColor;
  /** The whole `md.sys.elevation.level3` node (dp + boxShadow). */
  readonly elevation: ElevationRow;
  readonly shape: CornerToken | "full";
  readonly width: number;
  readonly height: number;
}

/** The modal header's typography slots (`header.{headline,supportingText}`). */
export interface DatePickerHeaderTextTokenContract {
  readonly headline: DatePickerTypeTokenContract & { readonly color: AnimatedColor };
  readonly supportingText: DatePickerTypeTokenContract & { readonly color: AnimatedColor };
}

/** `md.comp.date-picker.docked.*`. */
export interface DatePickerDockedTokenContract {
  readonly container: DatePickerContainerTokenContract;
  readonly header: { readonly height: number };
  readonly menuButton: {
    /** The month label IS the hub's menu-button label (only the LABEL is
     * rendered — the dropdown/menu rows stay recorded in ./tokens.json). */
    readonly labelText: DatePickerTypeTokenContract & { readonly color: AnimatedColor };
  };
  readonly date: DatePickerDockedDateTokenContract;
  readonly weekdays: DatePickerWeekdaysTokenContract;
}

/** `md.comp.date-picker.modal.*`. */
export interface DatePickerModalTokenContract {
  readonly container: DatePickerContainerTokenContract;
  readonly header: DatePickerHeaderTextTokenContract & {
    readonly container: { readonly width: number; readonly height: number };
  };
  /** ENGINEERING row (not a hub row): the md.comp.divider replacement. */
  readonly divider: { readonly color: AnimatedColor };
  readonly date: DatePickerDateTokenContract;
  readonly weekdays: DatePickerWeekdaysTokenContract;
}

/** `md.comp.date-picker.*` — the calendar picker's PUBLIC value contract,
 * declared BEFORE its defaults (the defaults are CHECKED against it; the
 * public type never comes from `typeof DATE_PICKER_TOKENS`). */
export interface DatePickerTokenContract {
  readonly docked: DatePickerDockedTokenContract;
  readonly modal: DatePickerModalTokenContract;
  /** ENGINEERING row (not a hub row): androidx ScrimDefaults (scrim @0.32),
   * the dialog/drawer ruling. */
  readonly scrim: AnimatedColor;
}

/** `md.comp.date-input.modal.*` — the modal date input's PUBLIC value
 * contract. */
export interface DateInputTokenContract {
  readonly modal: {
    readonly container: DatePickerContainerTokenContract;
    readonly header: DatePickerHeaderTextTokenContract & {
      readonly container: { readonly width: number; readonly height: number };
    };
  };
}

/** A typed reference to one system color role. */
function colorRef(role: RoleName) {
  return (md: BaseTheme) => md.sys.color[role];
}

/** A color reference in an ANIMATABLE slot (Text/View color). */
function animatedColorRef(role: RoleName) {
  return colorRef(role) as unknown as (md: BaseTheme) => TokenNode<AnimatedColor>;
}

/** The sys typescale row node of one role. */
function typescaleRow(md: BaseTheme, role: TypeRole): TokenNode<TypescaleRow> {
  return (md.sys.typescale as unknown as Record<TypeRole, TokenNode<TypescaleRow>>)[role];
}

/** One TYPOGRAPHY row: the five spec COLUMNS over the sys typescale row plus
 * the `type` aggregate derived from exactly those columns. `pick` addresses
 * the row inside the component's own token tree (e.g. `docked.date.labelText`). */
function typescaleColumns(role: TypeRole, pick: (comp: ComponentTokenNode) => TypeColumnNodes) {
  return {
    font: (md: BaseTheme) => typescaleRow(md, role).font,
    size: (md: BaseTheme) => typescaleRow(md, role).size,
    lineHeight: (md: BaseTheme) => typescaleRow(md, role).lineHeight,
    tracking: (md: BaseTheme) => typescaleRow(md, role).tracking,
    weight: (md: BaseTheme) => typescaleRow(md, role).weight,
    // Composed from EXACTLY the columns above, so a column override and the
    // aggregate can never disagree; a direct `type` assignment still wins.
    type: derive((md, comp) => textStyleFromColumns(typeStyleFrom(md, role), pick(comp))),
  };
}

/** `md.sys.shape.corner.full` (a circle at the cell size). */
const FULL: CornerToken | "full" = "full";

/** The specific column-node addresses (the tree is a Record, so each row
 * needs the explicit path cast). */
const dockedDateColumns = (comp: ComponentTokenNode) =>
  (comp as unknown as { docked: { date: { labelText: TypeColumnNodes } } }).docked.date.labelText;
const dockedWeekdayColumns = (comp: ComponentTokenNode) =>
  (comp as unknown as { docked: { weekdays: { labelText: TypeColumnNodes } } }).docked.weekdays
    .labelText;
const dockedMenuColumns = (comp: ComponentTokenNode) =>
  (comp as unknown as { docked: { menuButton: { labelText: TypeColumnNodes } } }).docked.menuButton
    .labelText;
const modalDateColumns = (comp: ComponentTokenNode) =>
  (comp as unknown as { modal: { date: { labelText: TypeColumnNodes } } }).modal.date.labelText;
const modalWeekdayColumns = (comp: ComponentTokenNode) =>
  (comp as unknown as { modal: { weekdays: { labelText: TypeColumnNodes } } }).modal.weekdays
    .labelText;
const modalHeadlineColumns = (comp: ComponentTokenNode) =>
  (comp as unknown as { modal: { header: { headline: TypeColumnNodes } } }).modal.header.headline;
const modalSupportingColumns = (comp: ComponentTokenNode) =>
  (comp as unknown as { modal: { header: { supportingText: TypeColumnNodes } } }).modal.header
    .supportingText;
const inputHeadlineColumns = (comp: ComponentTokenNode) =>
  (comp as unknown as { modal: { header: { headline: TypeColumnNodes } } }).modal.header.headline;
const inputSupportingColumns = (comp: ComponentTokenNode) =>
  (comp as unknown as { modal: { header: { supportingText: TypeColumnNodes } } }).modal.header
    .supportingText;

/** The hub's three state-layer COLOR rows for one date state (each state row
 * repeats the enabled color verbatim — the hub publishes all three). */
function stateColors(role: RoleName) {
  return {
    hover: { stateLayer: { color: colorRef(role) } },
    focus: { stateLayer: { color: colorRef(role) } },
    pressed: { stateLayer: { color: colorRef(role) } },
  };
}

/** One date grid (`docked.date.*` / `modal.date.*`): identical row values
 * except the cell SIZE and the docked-only outside-month group. */
function dateGrid(
  size: number,
  columns: (comp: ComponentTokenNode) => TypeColumnNodes,
): ComponentDefaults<DatePickerDateTokenContract> {
  return {
    // date.container.shape / .width / .height
    container: { shape: FULL, width: size, height: size },
    // date.label-text.* = body-large
    labelText: typescaleColumns("bodyLarge", columns),
    unselected: {
      // date.unselected.label-text.color = on-surface
      labelText: { color: animatedColorRef("onSurface") },
      // date.unselected.<state>.state-layer.color = on-surface-variant
      ...stateColors("onSurfaceVariant"),
    },
    today: {
      container: {
        outline: {
          // date.today.container.outline.{color,width} = primary, 1dp
          color: animatedColorRef("primary"),
          width: 1,
        },
      },
      // date.today.label-text.color = primary
      labelText: { color: animatedColorRef("primary") },
      // date.today.<state>.state-layer.color = primary
      ...stateColors("primary"),
    },
    selected: {
      // date.selected.container.color = primary (STATIC: pre-blended)
      container: { color: colorRef("primary") },
      // date.selected.label-text.color = on-primary
      labelText: { color: animatedColorRef("onPrimary") },
      // date.selected.<state>.state-layer.color = on-primary
      ...stateColors("onPrimary"),
    },
    // date.<state>.state-layer.opacity = the sys rates
    hover: { stateLayer: { opacity: (md) => md.sys.state.hover.stateLayerOpacity } },
    focus: { stateLayer: { opacity: (md) => md.sys.state.focus.stateLayerOpacity } },
    pressed: { stateLayer: { opacity: (md) => md.sys.state.pressed.stateLayerOpacity } },
    // ENGINEERING (not a hub row): neither set publishes disabled day rows —
    // androidx DP `DisabledAlpha` 0.38 (documented in ./tokens.json).
    disabled: {
      labelText: { color: derive((md) => withAlpha(md.sys.color.onSurface(), 0.38)) },
    },
  };
}

/** The DOCKED grid: `dateGrid`'s rows plus the docked set's own
 * `unselected.outside-month.label-text.{color,opacity}` = on-surface @0.38
 * (derived; the hub publishes it in the docked set only). */
function dockedDateGrid(
  size: number,
  columns: (comp: ComponentTokenNode) => TypeColumnNodes,
): ComponentDefaults<DatePickerDockedDateTokenContract> {
  const grid = dateGrid(size, columns);
  return {
    ...grid,
    unselected: {
      ...(grid.unselected as ComponentDefaults<DatePickerDateTokenContract["unselected"]>),
      outsideMonth: {
        labelText: {
          color: derive((md) => withAlpha(md.sys.color.onSurface(), 0.38)),
          opacity: 0.38,
        },
      },
    },
  } as ComponentDefaults<DatePickerDockedDateTokenContract>;
}

/** One weekday header row (`weekdays.label-text.*` = body-large + on-surface). */
function weekdays(
  columns: (comp: ComponentTokenNode) => TypeColumnNodes,
): ComponentDefaults<DatePickerWeekdaysTokenContract> {
  return {
    labelText: {
      ...typescaleColumns("bodyLarge", columns),
      color: animatedColorRef("onSurface"),
    },
  };
}

/** `md.comp.datePicker.*` — the calendar picker's token definitions, CHECKED
 * against the contract above. Docked and modal stay SEPARATE children. */
export const DATE_PICKER_TOKENS: ComponentDefaults<DatePickerTokenContract> = {
  // -------------------------------------------------------------------------
  // md.comp.date-picker.docked.*
  // -------------------------------------------------------------------------
  docked: {
    container: {
      // docked.container.color = surface-container-high
      color: animatedColorRef("surfaceContainerHigh"),
      // docked.container.elevation = md.sys.elevation.level3
      elevation: (md) => md.sys.elevation.level3,
      // docked.container.shape = md.sys.shape.corner.large
      shape: "large",
      // docked.container.width / height = 360 / 456dp
      width: 360,
      height: 456,
    },
    // docked.header.height = 64dp
    header: { height: 64 },
    menuButton: {
      // docked.menu-button.label-text.* = label-large + on-surface-variant
      labelText: {
        ...typescaleColumns("labelLarge", dockedMenuColumns),
        color: animatedColorRef("onSurfaceVariant"),
      },
    },
    // docked.date.* — 48dp cells, outside-month labels rendered.
    date: dockedDateGrid(48, dockedDateColumns),
    weekdays: weekdays(dockedWeekdayColumns),
  },
  // -------------------------------------------------------------------------
  // md.comp.date-picker.modal.*
  // -------------------------------------------------------------------------
  modal: {
    container: {
      // modal.container.color = surface-container-high
      color: animatedColorRef("surfaceContainerHigh"),
      // modal.container.elevation = md.sys.elevation.level3
      elevation: (md) => md.sys.elevation.level3,
      // modal.container.shape = md.sys.shape.corner.extra-large
      shape: "extraLarge",
      // modal.container.width / height = 360 / 524dp (hub wins over androidx 568)
      width: 360,
      height: 524,
    },
    header: {
      // modal.header.container.width / height = 360 / 120dp
      container: { width: 360, height: 120 },
      // modal.header.headline.* = headline-large + on-surface-variant
      headline: {
        ...typescaleColumns("headlineLarge", modalHeadlineColumns),
        color: animatedColorRef("onSurfaceVariant"),
      },
      // modal.header.supporting-text.* = label-large + on-surface-variant
      supportingText: {
        ...typescaleColumns("labelLarge", modalSupportingColumns),
        color: animatedColorRef("onSurfaceVariant"),
      },
    },
    // ENGINEERING (not a hub row): the anatomy's Divider → md.comp.divider
    // replacement = outline-variant (the R10 Dialog ruling).
    divider: { color: animatedColorRef("outlineVariant") },
    // modal.date.* — 40dp cells, NO outside-month group (hub set is blank).
    date: dateGrid(40, modalDateColumns),
    weekdays: weekdays(modalWeekdayColumns),
  },
  // ENGINEERING (not a hub row): androidx ScrimDefaults → scrim @0.32.
  scrim: derive((md) => withAlpha(md.sys.color.scrim(), 0.32)),
};

/** `md.comp.dateInput.modal.*` — the modal date input's token definitions. */
export const DATE_INPUT_TOKENS: ComponentDefaults<DateInputTokenContract> = {
  modal: {
    container: {
      // date-input.modal.container.color = surface-container-high
      color: animatedColorRef("surfaceContainerHigh"),
      // date-input.modal.container.elevation = md.sys.elevation.level3
      elevation: (md) => md.sys.elevation.level3,
      // date-input.modal.container.shape = md.sys.shape.corner.extra-large
      shape: "extraLarge",
      // date-input.modal.container.width / height = 328 / 512dp
      width: 328,
      height: 512,
    },
    header: {
      // date-input.modal.header.container.width / height = 328 / 120dp
      container: { width: 328, height: 120 },
      // date-input.modal.header.headline.* = headline-large + on-surface-variant
      headline: {
        ...typescaleColumns("headlineLarge", inputHeadlineColumns),
        color: animatedColorRef("onSurfaceVariant"),
      },
      // date-input.modal.header.supporting-text.* = label-large + on-surface-variant
      supportingText: {
        ...typescaleColumns("labelLarge", inputSupportingColumns),
        color: animatedColorRef("onSurfaceVariant"),
      },
    },
  },
};
