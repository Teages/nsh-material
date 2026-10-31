/**
 * DatePicker's design-data view and its pure color resolvers (day cells,
 * header, grid).
 *
 * Split out of `./index` so the resolver table the fixtures bind probes to
 * sits next to the JSON schema it mirrors.
 */

import { platform } from "nsh";

import type { AnimatedColor, StaticColor } from "../../foundation/component-tokens";
import type { CornerToken, ElevationLevel, RoleName, TypeRole } from "../../foundation/theme";
import data from "./tokens.json";
import type { DatePickerTokenTree } from "./tokens";

// ---------------------------------------------------------------------------
// Token data (typed view — JSON values arrive widened to string; the cast
// documents the schema, which is ours and reviewed by tests)
// ---------------------------------------------------------------------------

interface DatePickerData {
  container: { elevation: ElevationLevel; horizontalPadding: number };
  docked: {
    shape: CornerToken;
    width: number;
    height: number;
    header: { height: number };
    menuButton: {
      labelType: TypeRole;
      containerHeight: number;
      containerShape: CornerToken;
    };
  };
  modal: {
    shape: CornerToken;
    width: number;
    height: number;
    header: {
      containerHeight: number;
      headlineType: TypeRole;
      supportingType: TypeRole;
      titlePadding: { start: number; end: number; top: number };
      headlinePadding: { start: number; end: number; bottom: number };
      navRowHeight: number;
    };
    actions: { dividerHeight: number };
  };
  day: {
    labelType: TypeRole;
    today: { outlineWidth: number };
    dateSize: { docked: { width: number; height: number }; modal: { width: number; height: number } };
  };
  weekdays: { type: TypeRole };
}

export const D = data as unknown as DatePickerData;

/** Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ported ink. */
export const IS_ANDROID = platform.os === "android";

/** The colors of a day cell for a selection/today/disabled state, resolved
 * through the theme roles (`container`/`outline` null = transparent/none).
 * Exported because the headless tests can only read TEXT spans
 * (spanStyle) — the cell's fill, outline and state layers draw on Views —
 * so color assertions run on the real label spans plus these resolver
 * values; the CDP probe is the visual cross-check (docs/tokens.md).
 * Selected wins over today and over disabled (JSON day.dateStates).
 * `tokens` is the component token tree (md.comp.date-picker.*) — the
 * component passes the tree it bound in its body; the paths are the same
 * ones a theme's `useTheme().comp.datePicker.*` reads. Pure data
 * resolution: call it inside JSX/computed when it must be reactive. */
export function datePickerDayColors(
  state: {
    selected?: boolean;
    today?: boolean;
    disabled?: boolean;
  },
  tokens: DatePickerTokenTree,
): {
  /** The cell fill (only the selected circle fills; null = transparent).
   * STATIC: it is also pre-blended into the hover/focus composite. */
  container: StaticColor | null;
  /** The day label's Text color (animatable). */
  content: AnimatedColor;
  /** The state-layer/ink color — consumed through `withAlpha`, `ripple.ink`
   * and the `blend` composite (static). */
  stateLayer: StaticColor;
  /** The today ring's `borderColor` (animatable), or null when no ring
   * draws. */
  outline: AnimatedColor | null;
} {
  if (state.selected) {
    return {
      container: tokens.day.selected.container(),
      content: tokens.day.selected.content(),
      stateLayer: tokens.day.selected.stateLayer(),
      outline: null,
    };
  }
  if (state.disabled) {
    return {
      container: null,
      content: tokens.day.disabled.content(),
      // Unused while disabled (the engine skips hover/focus/active);
      // reported for completeness.
      stateLayer: tokens.day.unselected.stateLayer(),
      outline: null,
    };
  }
  if (state.today) {
    return {
      container: null,
      content: tokens.day.today.content(),
      stateLayer: tokens.day.today.stateLayer(),
      outline: tokens.day.today.outline(),
    };
  }
  return {
    container: null,
    content: tokens.day.unselected.content(),
    stateLayer: tokens.day.unselected.stateLayer(),
    outline: null,
  };
}

/** The surface-level colors of the date-picker family, through the
 * component token tree (the card fill and scrim draw on Views, unreadable
 * by spanStyle — the dialogColors precedent). Pure data resolution: call it
 * inside JSX/computed when it must be reactive. */
export function datePickerColors(tokens: DatePickerTokenTree): {
  container: AnimatedColor;
  /** The scrim leaf lands only on a View `backgroundColor`, so an override
   * may supply an AnimatedNode; the DEFAULT is the `withAlpha` composite
   * (the resolver reports the leaf as-is). */
  scrim: AnimatedColor;
  weekday: AnimatedColor;
  monthLabel: AnimatedColor;
  headline: AnimatedColor;
  supporting: AnimatedColor;
  divider: AnimatedColor;
} {
  return {
    container: tokens.container(),
    scrim: tokens.scrim(),
    weekday: tokens.weekdays(),
    monthLabel: tokens.docked.menuButton.label(),
    headline: tokens.modal.header.headline(),
    supporting: tokens.modal.header.supporting(),
    divider: tokens.modal.divider(),
  };
}
