/**
 * The Time picker family's component tokens — TWO independent hub sets,
 * each its own registration / override namespace (the text-field precedent:
 * `filledTextField` / `outlinedTextField`):
 *
 * - `md.comp.time-picker` (the DIAL picker, 99 hub rows) →
 *   `TIME_PICKER_TOKEN_NAME = "timePicker"`, namespace `comp.timePicker.*`.
 * - `md.comp.time-input` (the TEXT-ENTRY picker, 75 hub rows) →
 *   `TIME_INPUT_TOKEN_NAME = "timeInput"`, namespace `comp.timeInput.*`.
 *
 * Multi-word hub segments camelCase exactly like `nav-bar`/`list-item`:
 * `time-selector` → `timeSelector`, `label-text` → `labelText`,
 * `time-input-field` → `timeInputField`, `period-selector` →
 * `periodSelector`, `state-layer` → `stateLayer`, `24h-vertical` →
 * `24hVertical`.
 *
 * ## Dial rows (md.comp.time-picker, verbatim)
 *
 *   container.{color,elevation,shape}
 *   clockDial.{color,shape}
 *   clockDial.container.size
 *   clockDial.labelText.{font,size,lineHeight,tracking,weight,type}
 *   clockDial.selected.labelText.color / clockDial.unselected.labelText.color
 *   clockDial.selector.handle.container.{color,shape,size}
 *   clockDial.selector.center.container.{color,shape,size}
 *   clockDial.selector.track.container.{color,width}
 *   timeSelector.container.{shape,width,height}
 *   timeSelector.24hVertical.container.width
 *   timeSelector.labelText.{…columns,type}
 *   timeSelector.selected.container.color / timeSelector.unselected.container.color
 *   timeSelector.selected.labelText.color / timeSelector.unselected.labelText.color
 *   timeSelector.separator.{color,width,font,size,lineHeight,tracking,weight,type}
 *   periodSelector.container.shape
 *   periodSelector.vertical.container.{width,height}
 *   periodSelector.horizontal.container.{width,height}
 *   periodSelector.outline.{color,width}
 *   periodSelector.labelText.{…columns,type}
 *   periodSelector.selected.container.color / .selected.labelText.color
 *   periodSelector.unselected.labelText.color
 *   headline.{color,font,size,lineHeight,tracking,weight,type}
 *   {timeSelector,periodSelector}.{selected,unselected}.{hover,focus,pressed}
 *     .labelText.color / .stateLayer.color
 *   {timeSelector,periodSelector}.{hover,focus,pressed}.stateLayer.opacity
 *
 * ## Input rows (md.comp.time-input, verbatim)
 *
 *   container.{color,elevation,shape}
 *   timeInputField.container.{color,shape,width,height}
 *   timeInputField.labelText.{color,font,size,lineHeight,tracking,weight,type}
 *   timeInputField.supportingText.{color,font,size,lineHeight,tracking,weight,type}
 *   timeInputField.separator.{color,width,font,size,lineHeight,tracking,weight,type}
 *   timeInputField.hover.{labelText.color,stateLayer.color,stateLayer.opacity}
 *   timeInputField.focus.container.color
 *   timeInputField.focus.outline.{color,width}
 *   timeInputField.focus.labelText.color
 *   periodSelector.container.{shape,width,height}
 *   periodSelector.outline.{color,width}
 *   periodSelector.labelText.{…columns,type}
 *   periodSelector.selected.container.color / .selected.labelText.color
 *   periodSelector.unselected.labelText.color
 *   periodSelector.{selected,unselected}.{hover,focus,pressed}.labelText.color
 *     / .stateLayer.color
 *   periodSelector.{hover,focus,pressed}.stateLayer.opacity
 *   headline.{color,font,size,lineHeight,tracking,weight,type}
 *   focus.indicator.{color,thickness,outline.offset}
 *
 * ## Deliberately NOT hub rows (kept here as documented extensions)
 *
 * - `surface-tint-layer.color` is [Deprecated] in BOTH hub sets and has no
 *   consumer; it stays transcribed in ./tokens.json `deprecated`.
 * - `dialog.{title,supportingText,scrim}` — the family's own copies of the
 *   md.comp.dialog roles. A component token may only reference SYSTEM roles,
 *   never another component's tree, so the input dialog's wrapper row lives
 *   on the set that renders it: `comp.timeInput.dialog.*`. The dial's
 *   `TimePickerDialog` hosts the same wrapper, so it reads the same input
 *   rows (the interface is the time-INPUT card around either surface).
 * - `timeInputField.supportingText.error` — androidx `SupportingText`
 *   switches to `colorScheme.error` while invalid; the hub publishes only
 *   the resting row (./tokens.json androidxDelta.supportingTextError).
 * - `timePicker.supportingText.*` — the dial set publishes no supporting
 *   text; the dial's optional caption keeps the input-family body-small
 *   role as an explicitly documented extension.
 * - `scroll.*` — androidx `ScrollField` rows for the Expressive TimeScroll
 *   (the hub has no scroll-field page). Geometry lives here because the
 *   wheel renders it; provenance stays in ./tokens.json `timeScroll`.
 * - `vibrant.*` — the Expressive style. THE PINNED HUB IS SILENT: the word
 *   appears in none of its time-picker pages. Every leaf below is androidx
 *   `TimePickerDefaults.vibrantColors` / `TimeInputDefaults.vibrantColors`
 *   / `ScrollFieldDefaults` (v0_210), cited per row in ./tokens.json. Split
 *   by set: `timePicker.vibrant.*` (dial + scroll) and
 *   `timeInput.vibrant.*` (the text fields).
 *
 * ## Value channels
 *
 * Colors are sys references, or explicit `derive(withAlpha(...))` where the
 * row composes an opacity (the dialog scrim). Leaves that land on a View
 * `backgroundColor`/`borderColor` or a Text `color` are `AnimatedColor`;
 * Canvas paints, `withAlpha`/`blend`/ripple inputs and the `dim()` rows are
 * `StaticColor` (the existing per-leaf classification, re-pathed). Every
 * typography row is the hub's five COLUMN rows over `md.sys.typescale.*`
 * plus `type`, DERIVED from exactly those columns (`textStyleFromColumns`).
 * Shape rows are `md.sys.shape.corner.*` tokens; elevations are the whole
 * `md.sys.elevation.level*` row; geometry rows are addressable length
 * leaves (the renderer reads them, including the period-selector halves and
 * the scroll wheel).
 *
 * Where the tables come from: hub `components/time-pickers/specs.md`
 * snapshot 2026-05-21 (the 99-row dial set + the 75-row input set),
 * cross-checked against androidx `TimePicker.kt` + `TimeInputTokens.kt` +
 * `TimePickerTokens.kt` (v0_210). The hub wins on conflicts; every delta
 * stays recorded in ./tokens.json `androidxDelta`.
 */

import { derive, textStyleFromColumns } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenNode,
  StaticColor,
  TypeColumnNodes,
} from "../../foundation/component-tokens";
import type {
  BaseTheme,
  ElevationRow,
  TokenNode,
  TypescaleRow,
} from "../../foundation/material-theme";
import { typeStyleFrom, withAlpha } from "../../foundation/theme";
import type { CornerToken, TypeRole } from "../../foundation/theme";
import type { TextStyle, ViewStyle } from "nsh";

/** The dial set's registration key / override address (`md.comp.timePicker.*`). */
export const TIME_PICKER_TOKEN_NAME = "timePicker";

/** The input set's registration key / override address (`md.comp.timeInput.*`). */
export const TIME_INPUT_TOKEN_NAME = "timeInput";

/** One hub TYPOGRAPHY row: its five columns plus the `type` aggregate. */
export interface TimeTypeTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null;
  readonly size: number;
  readonly lineHeight: number;
  readonly tracking: number;
  readonly weight: NonNullable<TextStyle["fontWeight"]>;
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle;
}

/** One side (selected / unselected) in one interaction state. The hub names
 * these `…selected.hover.label-text.color` / `…selected.hover.state-layer
 * .color`, so the STATE sits under the SIDE. */
export interface TimeInteractionStateTokenContract {
  readonly labelText: { readonly color: StaticColor };
  readonly stateLayer: { readonly color: StaticColor };
}

/** One side's three interaction states (`selected.{hover,focus,pressed}`). */
export interface TimeSelectionStateContract {
  readonly hover: TimeInteractionStateTokenContract;
  readonly focus: TimeInteractionStateTokenContract;
  readonly pressed: TimeInteractionStateTokenContract;
}

/** The state-layer OPACITY rows (`<row>.hover.stateLayer.opacity`). */
export interface TimeStateOpacityContract {
  readonly hover: { readonly stateLayer: { readonly opacity: number } };
  readonly focus: { readonly stateLayer: { readonly opacity: number } };
  readonly pressed: { readonly stateLayer: { readonly opacity: number } };
}

/** One interaction row: both sides' states plus the three opacity rows. */
export interface TimeInteractionTokenContract extends TimeStateOpacityContract {
  readonly selected: TimeSelectionStateContract;
  readonly unselected: TimeSelectionStateContract;
}

/** The dial's period selector (no unselected container row — transparent). */
export interface TimePickerPeriodSelectorTokenContract {
  readonly container: { readonly shape: CornerToken | "full" };
  readonly vertical: { readonly container: { readonly width: number; readonly height: number } };
  readonly horizontal: { readonly container: { readonly width: number; readonly height: number } };
  readonly outline: { readonly color: StaticColor; readonly width: number };
  readonly labelText: TimeTypeTokenContract;
  readonly selected: {
    readonly container: { readonly color: StaticColor };
    readonly labelText: { readonly color: StaticColor };
  };
  readonly unselected: { readonly labelText: { readonly color: StaticColor } };
  readonly hover: TimeInteractionTokenContract;
  readonly focus: TimeInteractionTokenContract;
  readonly pressed: TimeInteractionTokenContract;
}

/** The input's period selector (base 52×72 container + the same halves). */
export interface TimeInputPeriodSelectorTokenContract {
  readonly container: {
    readonly shape: CornerToken | "full";
    readonly width: number;
    readonly height: number;
  };
  readonly outline: { readonly color: StaticColor; readonly width: number };
  readonly labelText: TimeTypeTokenContract;
  readonly selected: {
    readonly container: { readonly color: StaticColor };
    readonly labelText: { readonly color: StaticColor };
  };
  readonly unselected: { readonly labelText: { readonly color: StaticColor } };
  readonly hover: TimeInteractionTokenContract;
  readonly focus: TimeInteractionTokenContract;
  readonly pressed: TimeInteractionTokenContract;
}

/** The androidx Expressive dial/scroll style (hub-silent). */
export interface TimePickerVibrantTokenContract {
  readonly container: AnimatedColor;
  readonly clockDial: {
    readonly container: StaticColor;
    readonly selected: StaticColor;
    readonly unselected: StaticColor;
  };
  readonly selector: StaticColor;
  readonly timeSelector: {
    readonly selectedContainer: AnimatedColor;
    readonly unselectedContainer: AnimatedColor;
    readonly selectedLabel: StaticColor;
    readonly unselectedLabel: StaticColor;
  };
  readonly periodSelector: {
    readonly selectedContainer: StaticColor;
    readonly unselectedContainer: StaticColor;
    readonly selectedLabel: StaticColor;
    readonly unselectedLabel: StaticColor;
    readonly outline: StaticColor;
  };
  readonly scroll: {
    readonly container: { readonly color: AnimatedColor };
    readonly content: { readonly color: StaticColor };
    readonly selectedContent: { readonly color: StaticColor };
  };
  readonly fieldWidth: number;
  readonly fieldWidthPortrait24h: number;
  readonly fieldHeight: number;
  readonly separatorWidth: number;
  readonly periodSelectorWidth: number;
  readonly periodSelectorHeight: number;
  /** The uncontained toggle's 140dp form (androidx UncontainedToggleHeight). */
  readonly uncontainedToggleHeight: number;
  readonly fieldShape: CornerToken | "full";
  readonly periodSelectorShape: CornerToken | "full";
  readonly verticalGap: number;
  readonly bottomMargin: number;
  readonly periodTogglePadding: number;
  readonly periodToggleLargePadding: number;
}

/** The androidx TimeScroll geometry/colors (hub-silent). */
export interface TimeScrollTokenContract {
  readonly container: { readonly color: AnimatedColor };
  readonly content: { readonly color: StaticColor };
  readonly selectedContent: { readonly color: StaticColor };
  readonly fieldWidth: number;
  readonly fieldHeight: number;
  readonly fieldHeightUncontained: number;
  readonly itemHeight: number;
  readonly itemHeightUncontained: number;
  readonly separatorWidth: number;
}

/** `md.comp.time-picker.*` — the DIAL set's PUBLIC value contract. */
export interface TimePickerTokenContract {
  readonly container: {
    readonly color: AnimatedColor;
    readonly elevation: ElevationRow;
    readonly shape: CornerToken | "full";
  };
  readonly clockDial: {
    readonly color: StaticColor;
    readonly shape: CornerToken | "full";
    readonly container: { readonly size: number };
    readonly labelText: TimeTypeTokenContract;
    readonly selected: { readonly labelText: { readonly color: StaticColor } };
    readonly unselected: { readonly labelText: { readonly color: StaticColor } };
    readonly selector: {
      readonly handle: {
        readonly container: {
          readonly color: StaticColor;
          readonly shape: CornerToken | "full";
          readonly size: number;
        };
      };
      readonly center: {
        readonly container: {
          readonly color: StaticColor;
          readonly shape: CornerToken | "full";
          readonly size: number;
        };
      };
      readonly track: {
        readonly container: { readonly color: StaticColor; readonly width: number };
      };
    };
  };
  readonly timeSelector: {
    readonly container: {
      readonly shape: CornerToken | "full";
      readonly width: number;
      readonly height: number;
    };
    readonly "24hVertical": { readonly container: { readonly width: number } };
    readonly labelText: TimeTypeTokenContract;
    readonly selected: {
      readonly container: { readonly color: AnimatedColor };
      readonly labelText: { readonly color: StaticColor };
    };
    readonly unselected: {
      readonly container: { readonly color: AnimatedColor };
      readonly labelText: { readonly color: StaticColor };
    };
    readonly separator: TimeTypeTokenContract & {
      readonly color: StaticColor;
      /** androidx DisplaySeparatorWidth (the hub publishes no width row). */
      readonly width: number;
    };
    readonly hover: TimeInteractionTokenContract;
    readonly focus: TimeInteractionTokenContract;
    readonly pressed: TimeInteractionTokenContract;
  };
  readonly periodSelector: TimePickerPeriodSelectorTokenContract;
  readonly headline: TimeTypeTokenContract & { readonly color: StaticColor };
  /** Extension: the dial set has no supporting-text rows (see header). */
  readonly supportingText: TimeTypeTokenContract & {
    readonly color: StaticColor;
    readonly error: AnimatedColor;
  };
  /** Extension: the Expressive scroll wheel (androidx ScrollField). */
  readonly scroll: TimeScrollTokenContract;
  /** Extension: the androidx Expressive style (hub-silent). */
  readonly vibrant: TimePickerVibrantTokenContract;
}

/** `md.comp.time-input.*` — the INPUT set's PUBLIC value contract. */
export interface TimeInputTokenContract {
  readonly container: {
    readonly color: AnimatedColor;
    readonly elevation: ElevationRow;
    readonly shape: CornerToken | "full";
  };
  readonly timeInputField: {
    readonly container: {
      readonly color: StaticColor;
      readonly shape: CornerToken | "full";
      readonly width: number;
      readonly height: number;
    };
    readonly labelText: TimeTypeTokenContract & { readonly color: StaticColor };
    readonly supportingText: TimeTypeTokenContract & {
      readonly color: StaticColor;
      /** Extension: androidx's invalid range hint (hub publishes no error row). */
      readonly error: AnimatedColor;
    };
    readonly separator: TimeTypeTokenContract & {
      readonly color: StaticColor;
      /** androidx DisplaySeparatorWidth (the hub publishes no width row). */
      readonly width: number;
    };
    readonly hover: {
      readonly labelText: { readonly color: StaticColor };
      readonly stateLayer: { readonly color: StaticColor; readonly opacity: number };
    };
    readonly focus: {
      readonly container: { readonly color: AnimatedColor };
      readonly outline: { readonly color: AnimatedColor; readonly width: number };
      readonly labelText: { readonly color: AnimatedColor };
    };
  };
  readonly periodSelector: TimeInputPeriodSelectorTokenContract;
  readonly headline: TimeTypeTokenContract & { readonly color: AnimatedColor };
  readonly focus: {
    readonly indicator: {
      readonly color: StaticColor;
      readonly thickness: number | null;
      readonly outline: { readonly offset: number | null };
    };
  };
  /** Extension: the family's own copies of the md.comp.dialog roles. */
  readonly dialog: {
    readonly title: AnimatedColor;
    readonly supportingText: AnimatedColor;
    readonly scrim: AnimatedColor;
  };
  /** Extension: the androidx Expressive text fields (hub-silent). */
  readonly vibrant: {
    readonly fieldContainer: StaticColor;
    readonly fieldFocusContainer: AnimatedColor;
    readonly fieldFocusOutline: AnimatedColor;
    readonly fieldLabel: StaticColor;
    readonly fieldFocusLabel: AnimatedColor;
    readonly fieldErrorContainer: AnimatedColor;
    readonly fieldErrorOutline: AnimatedColor;
    readonly separator: StaticColor;
    readonly periodSelector: {
      readonly selectedContainer: StaticColor;
      readonly unselectedContainer: StaticColor;
      readonly selectedLabel: StaticColor;
      readonly unselectedLabel: StaticColor;
      readonly outline: StaticColor;
    };
    readonly fieldWidth: number;
    readonly fieldWidthPortrait24h: number;
    readonly fieldHeight: number;
    readonly separatorWidth: number;
    readonly periodSelectorWidth: number;
    readonly periodSelectorHeight: number;
    readonly fieldShape: CornerToken | "full";
    readonly periodSelectorShape: CornerToken | "full";
  };
}

// ---------------------------------------------------------------------------
// Shared value helpers
// ---------------------------------------------------------------------------

/** The sys typescale row node of one role. */
function typescaleRow(md: BaseTheme, role: TypeRole): TokenNode<TypescaleRow> {
  return (md.sys.typescale as unknown as Record<TypeRole, TokenNode<TypescaleRow>>)[role];
}

/** One hub TYPOGRAPHY row: the five columns plus the `type` aggregate
 * derived from exactly those columns. `pick` addresses the row inside the
 * component's own token tree. */
function typeColumns(role: TypeRole, pick: (comp: ComponentTokenNode) => TypeColumnNodes) {
  return {
    font: (md: BaseTheme) => typescaleRow(md, role).font,
    size: (md: BaseTheme) => typescaleRow(md, role).size,
    lineHeight: (md: BaseTheme) => typescaleRow(md, role).lineHeight,
    tracking: (md: BaseTheme) => typescaleRow(md, role).tracking,
    weight: (md: BaseTheme) => typescaleRow(md, role).weight,
    type: derive((md, comp) => textStyleFromColumns(typeStyleFrom(md, role), pick(comp))),
  };
}

/** A sys color role reference. */
function colorRef(role: keyof BaseTheme["sys"]["color"]) {
  return (md: BaseTheme) => md.sys.color[role];
}

/** A color reference in an ANIMATABLE slot. */
function animatedColorRef(role: keyof BaseTheme["sys"]["color"]) {
  return colorRef(role) as unknown as (md: BaseTheme) => TokenNode<AnimatedColor>;
}

/** One side's rest+state colors (the hub repeats the rest label role in
 * every state row). */
function stateColors(role: keyof BaseTheme["sys"]["color"]) {
  const entry = () => ({
    labelText: { color: colorRef(role) },
    stateLayer: { color: colorRef(role) },
  });
  return { hover: entry(), focus: entry(), pressed: entry() };
}

/** The three state-layer OPACITY rows of one interaction row. */
function stateOpacities(): ComponentDefaults<TimeStateOpacityContract> {
  const opacity = (state: "hover" | "focus" | "pressed") => ({
    stateLayer: { opacity: (md: BaseTheme) => md.sys.state[state].stateLayerOpacity },
  });
  return {
    hover: opacity("hover"),
    focus: opacity("focus"),
    pressed: opacity("pressed"),
  };
}

// Column pickers (the `type` aggregate reads its own row through these).
const pickClockDialLabel = (c: ComponentTokenNode) =>
  (c as unknown as { clockDial: { labelText: TypeColumnNodes } }).clockDial.labelText;
const pickTimeSelectorLabel = (c: ComponentTokenNode) =>
  (c as unknown as { timeSelector: { labelText: TypeColumnNodes } }).timeSelector.labelText;
const pickTimeSelectorSeparator = (c: ComponentTokenNode) =>
  (c as unknown as { timeSelector: { separator: TypeColumnNodes } }).timeSelector.separator;
const pickDialPeriodLabel = (c: ComponentTokenNode) =>
  (c as unknown as { periodSelector: { labelText: TypeColumnNodes } }).periodSelector.labelText;
const pickDialHeadline = (c: ComponentTokenNode) =>
  (c as unknown as { headline: TypeColumnNodes }).headline;
const pickDialSupporting = (c: ComponentTokenNode) =>
  (c as unknown as { supportingText: TypeColumnNodes }).supportingText;
const pickFieldLabel = (c: ComponentTokenNode) =>
  (c as unknown as { timeInputField: { labelText: TypeColumnNodes } }).timeInputField.labelText;
const pickFieldSupporting = (c: ComponentTokenNode) =>
  (c as unknown as { timeInputField: { supportingText: TypeColumnNodes } }).timeInputField
    .supportingText;
const pickFieldSeparator = (c: ComponentTokenNode) =>
  (c as unknown as { timeInputField: { separator: TypeColumnNodes } }).timeInputField.separator;
const pickInputPeriodLabel = (c: ComponentTokenNode) =>
  (c as unknown as { periodSelector: { labelText: TypeColumnNodes } }).periodSelector.labelText;
const pickInputHeadline = (c: ComponentTokenNode) =>
  (c as unknown as { headline: TypeColumnNodes }).headline;

// ---------------------------------------------------------------------------
// md.comp.time-picker — the DIAL set
// ---------------------------------------------------------------------------

/** `md.comp.time-picker.*` — CHECKED against the dial contract. */
const TIME_PICKER_TOKENS_DEF = {
  container: {
    // container.color = surface-container-high (the card View's background)
    color: animatedColorRef("surfaceContainerHigh"),
    // container.elevation = md.sys.elevation.level3
    elevation: (md: BaseTheme) => md.sys.elevation.level3,
    // container.shape = corner.extra-large
    shape: "extraLarge",
  },
  clockDial: {
    // clock-dial.color = surface-container-highest — static (Canvas fill).
    color: colorRef("surfaceContainerHighest"),
    // clock-dial.shape = corner.full
    shape: "full",
    // clock-dial.container.size = 256dp
    container: { size: 256 },
    // clock-dial.label-text.type = body-large
    labelText: typeColumns("bodyLarge", pickClockDialLabel),
    // clock-dial.selected.label-text.color = on-primary (dim()-composed).
    selected: { labelText: { color: colorRef("onPrimary") } },
    // clock-dial.unselected.label-text.color = on-surface (Canvas-composited).
    unselected: { labelText: { color: colorRef("onSurface") } },
    selector: {
      // selector.handle.container = primary, corner.full, 48dp
      handle: {
        container: { color: colorRef("primary"), shape: "full", size: 48 },
      },
      // selector.center.container = primary, corner.full, 8dp
      center: {
        container: { color: colorRef("primary"), shape: "full", size: 8 },
      },
      // selector.track.container = primary, 2dp
      track: { container: { color: colorRef("primary"), width: 2 } },
    },
  },
  timeSelector: {
    // time-selector.container = corner.small, 96×80
    container: { shape: "small", width: 96, height: 80 },
    // time-selector.24h-vertical.container.width = 114dp
    "24hVertical": { container: { width: 114 } },
    // time-selector.label-text.type = display-large
    labelText: typeColumns("displayLarge", pickTimeSelectorLabel),
    // selected.container = primary-container (View background, animated)
    selected: {
      container: { color: animatedColorRef("primaryContainer") },
      // selected.label-text.color = on-primary-container (dim()-composed)
      labelText: { color: colorRef("onPrimaryContainer") },
      ...stateColors("onPrimaryContainer"),
    },
    unselected: {
      // unselected.container = surface-container-highest
      container: { color: animatedColorRef("surfaceContainerHighest") },
      // unselected.label-text.color = on-surface
      labelText: { color: colorRef("onSurface") },
      ...stateColors("onSurface"),
    },
    separator: {
      // time-selector.separator.color = on-surface; type = display-large
      color: colorRef("onSurface"),
      // androidx DisplaySeparatorWidth = 24dp (the hub publishes no width).
      width: 24,
      ...typeColumns("displayLarge", pickTimeSelectorSeparator),
    },
    // The state-layer OPACITY rows are the sys interaction rates.
    ...stateOpacities(),
  },
  periodSelector: {
    // period-selector.container.shape = corner.small
    container: { shape: "small" },
    // vertical form 52×80; horizontal (landscape) 216×38.
    vertical: { container: { width: 52, height: 80 } },
    horizontal: { container: { width: 216, height: 38 } },
    // period-selector.outline = outline, 1dp.
    outline: { color: colorRef("outline"), width: 1 },
    // period-selector.label-text.type = title-medium.
    labelText: typeColumns("titleMedium", pickDialPeriodLabel),
    selected: {
      // selected.container.color = tertiary-container (blend input).
      container: { color: colorRef("tertiaryContainer") },
      // selected.label-text.color = on-tertiary-container.
      labelText: { color: colorRef("onTertiaryContainer") },
      ...stateColors("onTertiaryContainer"),
    },
    // No unselected container row exists (androidx paints transparent).
    unselected: {
      labelText: { color: colorRef("onSurfaceVariant") },
      ...stateColors("onSurfaceVariant"),
    },
    ...stateOpacities(),
  },
  // headline = on-surface-variant + label-medium.
  headline: {
    color: colorRef("onSurfaceVariant"),
    ...typeColumns("labelMedium", pickDialHeadline),
  },
  // Extension: the dial's optional supporting caption (the hub's dial set
  // publishes no supporting-text rows; the input-family body-small role).
  supportingText: {
    color: colorRef("onSurfaceVariant"),
    error: animatedColorRef("error"),
    ...typeColumns("bodySmall", pickDialSupporting),
  },
  // Extension: androidx ScrollField geometry/colors for TimeScroll.
  scroll: {
    container: { color: animatedColorRef("surfaceContainerLowest") },
    content: { color: colorRef("outline") },
    selectedContent: { color: colorRef("onSurface") },
    fieldWidth: 100,
    fieldHeight: 120,
    fieldHeightUncontained: 136,
    itemHeight: 52,
    itemHeightUncontained: 60,
    separatorWidth: 16,
  },
  // Extension: androidx Expressive style (hub-silent).
  vibrant: {
    container: animatedColorRef("surfaceContainer"),
    clockDial: {
      container: colorRef("surfaceContainerLowest"),
      selected: colorRef("onPrimary"),
      unselected: colorRef("onSurface"),
    },
    selector: colorRef("primary"),
    timeSelector: {
      selectedContainer: animatedColorRef("surfaceContainerLowest"),
      unselectedContainer: animatedColorRef("surfaceContainerLowest"),
      selectedLabel: colorRef("primary"),
      unselectedLabel: colorRef("onSurface"),
    },
    periodSelector: {
      selectedContainer: colorRef("primaryContainer"),
      unselectedContainer: colorRef("surfaceContainerLowest"),
      selectedLabel: colorRef("onPrimaryContainer"),
      unselectedLabel: colorRef("onSurfaceVariant"),
      outline: colorRef("outline"),
    },
    scroll: {
      container: { color: animatedColorRef("surfaceContainerLowest") },
      content: { color: colorRef("outline") },
      selectedContent: { color: colorRef("onSurface") },
    },
    fieldWidth: 100,
    fieldWidthPortrait24h: 132,
    fieldHeight: 120,
    separatorWidth: 16,
    periodSelectorWidth: 56,
    periodSelectorHeight: 120,
    uncontainedToggleHeight: 140,
    fieldShape: "large",
    periodSelectorShape: "full",
    verticalGap: 12,
    bottomMargin: 0,
    periodTogglePadding: 8,
    periodToggleLargePadding: 16,
  },
};

// ---------------------------------------------------------------------------
// md.comp.time-input — the INPUT set
// ---------------------------------------------------------------------------

/** `md.comp.time-input.*` — CHECKED against the input contract. */
const TIME_INPUT_TOKENS_DEF = {
  container: {
    // container.color = surface-container-high (the dialog card's fill).
    color: animatedColorRef("surfaceContainerHigh"),
    // container.elevation = md.sys.elevation.level3.
    elevation: (md: BaseTheme) => md.sys.elevation.level3,
    // container.shape = corner.extra-large.
    shape: "extraLarge",
  },
  timeInputField: {
    container: {
      // time-input-field.container = surface-container-highest, corner.small.
      color: colorRef("surfaceContainerHighest"),
      shape: "small",
      // container.width = 96dp, .height = 72dp.
      width: 96,
      height: 72,
    },
    labelText: {
      // label-text.color = on-surface (dim() on disabled) — static.
      color: colorRef("onSurface"),
      // label-text.type = display-medium.
      ...typeColumns("displayMedium", pickFieldLabel),
    },
    supportingText: {
      // supporting-text.color = on-surface-variant; type = body-small.
      color: colorRef("onSurfaceVariant"),
      // androidx error hint (hub publishes no error row) — a Text color.
      error: animatedColorRef("error"),
      ...typeColumns("bodySmall", pickFieldSupporting),
    },
    separator: {
      // separator.color = on-surface; type = display-large.
      color: colorRef("onSurface"),
      // androidx DisplaySeparatorWidth = 24dp.
      width: 24,
      ...typeColumns("displayLarge", pickFieldSeparator),
    },
    hover: {
      // hover.label-text.color = on-surface (unchanged per state).
      labelText: { color: colorRef("onSurface") },
      // hover.state-layer.color = on-surface, opacity = sys hover rate.
      stateLayer: {
        color: colorRef("onSurface"),
        opacity: (md: BaseTheme) => md.sys.state.hover.stateLayerOpacity,
      },
    },
    focus: {
      // focus.container.color = primary-container (the focused fill).
      container: { color: animatedColorRef("primaryContainer") },
      // focus.outline.color = primary; .width = 2dp.
      outline: { color: animatedColorRef("primary"), width: 2 },
      // focus.label-text.color = on-primary-container.
      labelText: { color: animatedColorRef("onPrimaryContainer") },
    },
  },
  periodSelector: {
    // period-selector.container = corner.small, 52×72.
    container: { shape: "small", width: 52, height: 72 },
    // period-selector.outline = outline, 1dp.
    outline: { color: colorRef("outline"), width: 1 },
    // period-selector.label-text.type = title-medium.
    labelText: typeColumns("titleMedium", pickInputPeriodLabel),
    selected: {
      // selected.container.color = tertiary-container.
      container: { color: colorRef("tertiaryContainer") },
      // selected.label-text.color = on-tertiary-container.
      labelText: { color: colorRef("onTertiaryContainer") },
      ...stateColors("onTertiaryContainer"),
    },
    unselected: {
      labelText: { color: colorRef("onSurfaceVariant") },
      ...stateColors("onSurfaceVariant"),
    },
    ...stateOpacities(),
  },
  // headline = on-surface-variant + label-medium.
  headline: {
    color: animatedColorRef("onSurfaceVariant"),
    ...typeColumns("labelMedium", pickInputHeadline),
  },
  // The focus-indicator rows (the sys thickness/offset are unpublished —
  // `null` here, so no ring renders by default; a theme assignment is consumed
  // by timeInputFocusIndicator on the focused field).
  focus: {
    indicator: {
      color: colorRef("secondary"),
      thickness: (md: BaseTheme) => md.sys.state.focusIndicator.thickness,
      outline: { offset: (md: BaseTheme) => md.sys.state.focusIndicator.outerOffset },
    },
  },
  // Extension: the family's own copies of the md.comp.dialog roles (a
  // component token may not reference another component's tree).
  dialog: {
    title: animatedColorRef("onSurface"),
    supportingText: animatedColorRef("onSurfaceVariant"),
    // androidx ScrimTokens.ContainerColor (scrim) at 0.32 opacity.
    scrim: derive((md) => withAlpha(md.sys.color.scrim(), 0.32)),
  },
  // Extension: androidx Expressive text fields (hub-silent).
  vibrant: {
    fieldContainer: colorRef("surfaceContainerLowest"),
    fieldFocusContainer: animatedColorRef("surfaceContainerLowest"),
    fieldFocusOutline: animatedColorRef("primary"),
    fieldLabel: colorRef("onSurface"),
    fieldFocusLabel: animatedColorRef("primary"),
    fieldErrorContainer: animatedColorRef("errorContainer"),
    fieldErrorOutline: animatedColorRef("error"),
    separator: colorRef("onSurface"),
    periodSelector: {
      selectedContainer: colorRef("primaryContainer"),
      unselectedContainer: colorRef("surfaceContainerLowest"),
      selectedLabel: colorRef("onPrimaryContainer"),
      unselectedLabel: colorRef("onSurfaceVariant"),
      outline: colorRef("outline"),
    },
    fieldWidth: 100,
    fieldWidthPortrait24h: 132,
    fieldHeight: 120,
    separatorWidth: 16,
    periodSelectorWidth: 56,
    periodSelectorHeight: 120,
    fieldShape: "large",
    periodSelectorShape: "full",
  },
};

/** `md.comp.time-picker.*` — the DIAL set's token definitions (the helper
 * builders above are typed group-wise; the whole tree is re-asserted here
 * against the public contract). */
export const TIME_PICKER_TOKENS = TIME_PICKER_TOKENS_DEF as unknown as ComponentDefaults<TimePickerTokenContract>;

/** `md.comp.time-input.*` — the INPUT set's token definitions. */
export const TIME_INPUT_TOKENS = TIME_INPUT_TOKENS_DEF as unknown as ComponentDefaults<TimeInputTokenContract>;

/** The time-input set's `focus.indicator.*` rows as an nsh OUTLINE. The
 * pinned sys thickness/offset are `null` (no ring by default); a theme that
 * assigns both is consumed on the focused field, the native focus channel the
 * other families already use. */
export function timeInputFocusIndicator(tokens: {
  focus: {
    indicator: {
      thickness: () => number | null;
      outline: { offset: () => number | null };
      color: () => string;
    };
  };
}): ViewStyle {
  const thickness = tokens.focus.indicator.thickness();
  const offset = tokens.focus.indicator.outline.offset();
  if (thickness === null || offset === null) return {};
  return {
    outlineWidth: thickness,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: offset,
    outlineStyle: "solid",
  };
}
