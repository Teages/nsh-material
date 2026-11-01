/**
 * DatePicker's design-data view and its pure day-color resolver.
 *
 * Split out of `./index` so the resolver table the fixtures bind probes to
 * sits next to the JSON schema it mirrors. Geometry / typescale / elevation
 * are COMPONENT TOKENS now (`comp.datePicker.*` / `comp.dateInput.*` in
 * ./tokens); what remains here are the ENGINEERING constants the hub does not
 * publish as rows (the 12dp grid inset, the docked menu-button pill row, the
 * modal header insets, the 56dp modal nav row, the divider height).
 */

import { platform } from "nsh";

import type { AnimatedColor, ComponentTokenTree, StaticColor } from "../../foundation/component-tokens";
import type { CornerToken } from "../../foundation/theme";
import data from "./tokens.json";
import type { DatePickerDateTokenContract } from "./tokens";

// ---------------------------------------------------------------------------
// Token data (typed view — JSON values arrive widened to string; the cast
// documents the schema, which is ours and reviewed by tests)
// ---------------------------------------------------------------------------

interface DatePickerData {
  container: { horizontalPadding: number };
  docked: {
    menuButton: {
      containerHeight: number;
      containerShape: CornerToken;
    };
  };
  modal: {
    header: {
      titlePadding: { start: number; end: number; top: number };
      headlinePadding: { start: number; end: number; bottom: number };
      navRowHeight: number;
    };
    actions: { dividerHeight: number };
  };
}

export const D = data as unknown as DatePickerData;

/** Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ported ink. */
export const IS_ANDROID = platform.os === "android";

/** The colors of a day cell for a selection/today/disabled state, resolved
 * through the date token group of the surface's OWN hub set
 * (`comp.datePicker.<docked|modal>.date.*`; `container`/`outline` null =
 * transparent/none). Exported because the headless tests can only read TEXT
 * spans (spanStyle) — the cell's fill, outline and state layers draw on Views
 * — so color assertions run on the real label spans plus these resolver
 * values; the CDP probe is the visual cross-check.
 *
 * Selected wins over today and over disabled (JSON day.dateStates).
 * `date` is the DATE TOKEN GROUP (not the whole family tree): the component
 * passes the group it bound in its body, so the docked grid resolves
 * `docked.date.*` and the modal grid `modal.date.*` — the paths a theme's
 * `useTheme().comp.datePicker.<set>.date.*` override reads. Pure data
 * resolution: call it inside JSX/computed when it must be reactive. */
export function datePickerDayColors(
  state: {
    selected?: boolean;
    today?: boolean;
    disabled?: boolean;
  },
  date: ComponentTokenTree<DatePickerDateTokenContract>,
): {
  /** The cell fill (only the selected circle fills; null = transparent).
   * STATIC: it is also pre-blended into the hover/focus composite. */
  container: StaticColor | null;
  /** The day label's Text color (animatable). */
  content: AnimatedColor;
  /** The per-state state-layer/ink colors — consumed through `withAlpha`,
   * `ripple.ink` and the `blend` composite (static). */
  stateLayer: { hover: StaticColor; focus: StaticColor; pressed: StaticColor };
  /** The today ring's `borderColor` (animatable), or null when no ring
   * draws. */
  outline: AnimatedColor | null;
} {
  if (state.selected) {
    return {
      container: date.selected.container.color(),
      content: date.selected.labelText.color(),
      stateLayer: {
        hover: date.selected.hover.stateLayer.color(),
        focus: date.selected.focus.stateLayer.color(),
        pressed: date.selected.pressed.stateLayer.color(),
      },
      outline: null,
    };
  }
  if (state.disabled) {
    return {
      container: null,
      content: date.disabled.labelText.color(),
      // Unused while disabled (the engine skips hover/focus/active);
      // reported for completeness.
      stateLayer: {
        hover: date.unselected.hover.stateLayer.color(),
        focus: date.unselected.focus.stateLayer.color(),
        pressed: date.unselected.pressed.stateLayer.color(),
      },
      outline: null,
    };
  }
  if (state.today) {
    return {
      container: null,
      content: date.today.labelText.color(),
      stateLayer: {
        hover: date.today.hover.stateLayer.color(),
        focus: date.today.focus.stateLayer.color(),
        pressed: date.today.pressed.stateLayer.color(),
      },
      outline: date.today.container.outline.color(),
    };
  }
  return {
    container: null,
    content: date.unselected.labelText.color(),
    stateLayer: {
      hover: date.unselected.hover.stateLayer.color(),
      focus: date.unselected.focus.stateLayer.color(),
      pressed: date.unselected.pressed.stateLayer.color(),
    },
    outline: null,
  };
}
