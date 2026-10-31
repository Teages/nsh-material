/**
 * Slider's design-data view and its pure resolvers: the per-size rows, the
 * color set, the handle width and the value-indicator text style.
 *
 * Split out of `./index` so the row/colour maths stays readable next to the
 * JSON it mirrors (and pinnable without the renderer).
 */

import type { TextStyle } from "nsh";

import type { AnimatedColor, ComponentTokenTree } from "../../foundation/component-tokens";
import { typeStyle } from "../../foundation/theme";
import type { TypeRole } from "../../foundation/theme";
import data from "./tokens.json";
import type { SliderTokenContract } from "./tokens";

export type SliderSize = "xs" | "s" | "m" | "l" | "xl";

interface SizeRow {
  track: number;
  trackCorner: number;
  handle: number;
  handleWidth: number;
  insetIconSize?: number;
  insetIconPadding?: number;
}
interface StopIndicatorData {
  size: number;
  shape: "full";
  trailingSpace: number;
}
interface CommonData {
  gap: number;
  handleWidthRest: number;
  handleWidthInteracted: number;
  trackInnerCorner: number;
  stopIndicator: StopIndicatorData;
}
interface ValueIndicatorData {
  bottomSpace: number;
  typeMix: { sizeAndLineHeight: TypeRole; weightAndTracking: TypeRole };
}

export const SIZES = data.size as unknown as Record<SliderSize, SizeRow>;
export const COMMON = data.common as unknown as CommonData;
export const VALUE_INDICATOR = data.valueIndicator as unknown as ValueIndicatorData;

/** The slider's colors for a state, resolved through the theme roles.
 * Exported because the headless tests can only read TEXT spans
 * (spanStyle) and the track/handle/stops are View-drawn — the fixture
 * binds probe Texts to this same resolver; that verifies the RESOLVER's
 * values and reactivity, NOT the rendered visuals (docs/tokens.md).
 * Pure data resolution: call it inside JSX/computed when it must be
 * reactive. */
export type SliderInteraction = "hover" | "focus" | "pressed";

export interface SliderColorsState {
  disabled?: boolean;
  /** Which per-state row group to read (the current generation colors every
   * interaction state like rest; the groups exist so a theme can retune one
   * state without touching its siblings). */
  interaction?: SliderInteraction;
}

export interface SliderColors {
  activeTrack: AnimatedColor;
  inactiveTrack: AnimatedColor;
  handle: AnimatedColor;
  /** Per-step stop indicators on the active span (on-primary; disabled:
   * inverse-on-surface @0.38). */
  stopActive: AnimatedColor;
  /** Stop indicators + the end stops on an inactive segment. */
  stopInactive: AnimatedColor;
  valueIndicatorContainer: AnimatedColor;
  valueIndicatorText: AnimatedColor;
  /** The inset icon on the active (primary) track (on-primary). Canvas paint:
   * a ColorValue, so this leaf stays static. */
  insetIcon: string;
}

export function sliderColors(
  state: SliderColorsState,
  tokens: ComponentTokenTree<SliderTokenContract>,
): SliderColors {
  const interaction = state.interaction ?? "rest";
  const row = state.disabled
    ? tokens.disabled
    : interaction === "hover"
      ? tokens.hover
      : interaction === "focus"
        ? tokens.focus
        : interaction === "pressed"
          ? tokens.pressed
          : tokens.enabled;
  return {
    activeTrack: row.activeTrack(),
    inactiveTrack: row.inactiveTrack(),
    handle: row.handle(),
    stopActive: row.stopActive(),
    stopInactive: row.stopInactive(),
    // The value indicator never shows while disabled (it rides a drag);
    // its rows are state-independent.
    valueIndicatorContainer: tokens.valueIndicator.container(),
    valueIndicatorText: tokens.valueIndicator.text(),
    insetIcon: tokens.insetIcon(),
  };
}

/** The handle width for an interaction state: 4dp resting, 2dp while
 * pressed/dragged/focused (md.comp.slider.pressed/focus.handle.width;
 * androidx ThumbContent — the change SNAPS, no transition). No theme reads —
 * safe to call from anywhere. */
export function sliderHandleWidth(interacted: boolean): number {
  return interacted ? COMMON.handleWidthInteracted : COMMON.handleWidthRest;
}

/** The value indicator's text style — the hub's VERBATIM mixed row:
 * size/line-height from label-large, weight/tracking from body-large
 * (slider.json valueIndicator.typeMix). Composed through theme.ts
 * typeStyle of both rows, so no token value is restated here. */
export function sliderValueTextStyle(): TextStyle {
  const sizeRow = typeStyle(VALUE_INDICATOR.typeMix.sizeAndLineHeight);
  const weightRow = typeStyle(VALUE_INDICATOR.typeMix.weightAndTracking);
  return {
    fontSize: sizeRow.fontSize,
    lineHeight: sizeRow.lineHeight,
    fontWeight: weightRow.fontWeight,
    letterSpacing: weightRow.letterSpacing,
  };
}

