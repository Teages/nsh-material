/**
 * The Slider's component tokens (md.comp.slider.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`(md) => md.sys.color.primary`, resolved in the scope that reads the
 * slider) or an explicit DERIVATION
 * (`derive((md) => withAlpha(md.sys.color.onSurface(), 0.38))` → a disabled
 * row). The public value contract (`SliderTokenContract`) is declared before
 * the defaults and every leaf is checked against it. The five size sets, the
 * track/handle/stop geometry, the value-indicator type mix, the behavior and
 * motion rows stay in ./tokens.json; the color tables are not in the JSON any
 * more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the MD3 slider token set (hub
 * `components/sliders/specs.md` snapshot 2026-05-21, cross-checked against
 * androidx material3 `tokens/SliderTokens.kt` VERSION v2_3_5 + `Slider.kt`).
 * The hub wins on conflicts; the deltas the old JSON recorded are kept here:
 *
 * - **the current generation changes NO colors across hover/focus/pressed** —
 *   only the handle WIDTH reacts. The per-state rows are nevertheless kept as
 *   independent groups (`hover`/`focus`/`pressed`) so a theme can retune one
 *   state without touching the rest; all three default to the enabled roles,
 *   matching `focus.active.track.color = primary` / `focus.inactive.track.color
 *   = secondary-container` (androidx `FocusActiveTrackColor` /
 *   `FocusInactiveTrackColor` agree).
 * - **enabled**: active track `primary`, inactive track
 *   `secondary-container`, handle `primary` (androidx `HandleColor` /
 *   `ActiveTrackColor` / `InactiveTrackColor` agree).
 * - **stops**: the active-side stop indicator is `on-primary`, the inactive
 *   side + end stops `on-secondary-container` (hub
 *   `stop-indicator.color-selected` / `stop-indicator.color` +
 *   `{active,inactive}.stop-indicator.container.color`). androidx
 *   `defaultSliderColors` wires the ticks SWAPPED (active tick =
 *   `secondary-container`, inactive tick = `primary`) and colors the default
 *   END stop with the ACTIVE track color (`primary`) — the hub rows win on
 *   both, as recorded in the old JSON.
 * - **disabled**: active track + handle `on-surface` @0.38, inactive track
 *   `on-surface` @0.12, active stops `inverse-on-surface` @0.38, inactive
 *   stops `on-surface` @0.38. androidx
 *   `DisabledActiveTrackColor/Opacity` 0.38, `DisabledInactiveTrackColor/
 *   Opacity` 0.12 and `DisabledHandleColor/Opacity` 0.38 agree row-for-row;
 *   the stop rows come from `disabled.{active,inactive}.stop-indicator.
 *   container.{color,opacity}`.
 * - **value indicator**: container `inverse-surface`, label
 *   `inverse-on-surface` (`value-indicator.container.color` /
 *   `value-indicator.label.label-text.color`; androidx
 *   `ValueIndicatorContainerColor` / `ValueIndicatorLabelTextColor` agree).
 * - **inset icon**: neither source colors the inset icon. It sits ON the
 *   active track (`primary`), so the hub Color section's on-primary role is
 *   applied — an interpretation recorded in the old JSON (`size.
 *   iconColorNote`), UNVERIFIED as an exact token mapping.
 *
 * The deprecated state-layer/tick-mark/label generations (primary layers,
 * the old stop-naming rows) remain transcribed-not-applied in
 * ./tokens.json's notExposed, not here.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.slider.<enabled|hover|focus|pressed>.
 *       {activeTrack,inactiveTrack,handle,stopActive,stopInactive}
 *   md.comp.slider.disabled.
 *       {activeTrack,inactiveTrack,handle,stopActive,stopInactive}
 *   md.comp.slider.valueIndicator.{container,text}
 *   md.comp.slider.insetIcon
 */

import { derive } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from "../../foundation/component-tokens";
import { withAlpha } from "../../foundation/theme";

/** The enabled rows, shared by rest and the (color-identical) interaction
 * states — a fresh object per group so each state stays independently
 * overridable. */
function enabledRow(): ComponentDefaults<SliderRowTokenContract> {
  return {
    activeTrack: (md) => md.sys.color.primary,
    inactiveTrack: (md) => md.sys.color.secondaryContainer,
    handle: (md) => md.sys.color.primary,
    // The active-side stop indicators (stop-indicator.color-selected).
    stopActive: (md) => md.sys.color.onPrimary,
    // The inactive-side and end stops (stop-indicator.color).
    stopInactive: (md) => md.sys.color.onSecondaryContainer,
  };
}

/**
 * The Slider's PUBLIC value contract, declared BEFORE the defaults.
 *
 * The enabled/interaction rows land in animatable View/Text color slots, so
 * each leaf is `AnimatedColor`. The disabled rows are `derive(...)`/
 * `withAlpha` derivations and the inset icon paints through the Icon's Canvas
 * color, so those stay `StaticColor`.
 */
export interface SliderRowTokenContract {
  activeTrack: AnimatedColor;
  inactiveTrack: AnimatedColor;
  handle: AnimatedColor;
  stopActive: AnimatedColor;
  stopInactive: AnimatedColor;
}

/** The disabled row's leaves are all `withAlpha` compositions. */
export interface SliderDisabledRowTokenContract {
  activeTrack: StaticColor;
  inactiveTrack: StaticColor;
  handle: StaticColor;
  stopActive: StaticColor;
  stopInactive: StaticColor;
}

export interface SliderTokenContract {
  enabled: SliderRowTokenContract;
  hover: SliderRowTokenContract;
  focus: SliderRowTokenContract;
  pressed: SliderRowTokenContract;
  disabled: SliderDisabledRowTokenContract;
  valueIndicator: {
    container: AnimatedColor;
    text: AnimatedColor;
  };
  insetIcon: StaticColor;
}

/** `md.comp.slider.*` — the Slider's token definitions, checked against the
 * contract above. */
export const SLIDER_TOKENS: ComponentDefaults<SliderTokenContract> = {
  enabled: enabledRow(),
  // The current generation does not change colors under interaction — only
  // the handle width reacts. The rows are kept separate so each state is
  // independently overridable (hub focus/pressed track rows = the rest rows).
  hover: enabledRow(),
  focus: enabledRow(),
  pressed: enabledRow(),
  disabled: {
    activeTrack: derive((md) => withAlpha(md.sys.color.onSurface(), 0.38)),
    inactiveTrack: derive((md) => withAlpha(md.sys.color.onSurface(), 0.12)),
    handle: derive((md) => withAlpha(md.sys.color.onSurface(), 0.38)),
    stopActive: derive((md) => withAlpha(md.sys.color.inverseOnSurface(), 0.38)),
    stopInactive: derive((md) => withAlpha(md.sys.color.onSurface(), 0.38)),
  },
  valueIndicator: {
    container: (md) => md.sys.color.inverseSurface,
    text: (md) => md.sys.color.inverseOnSurface,
  },
  // No hub/androidx row colors the inset icon; on-primary is the recorded
  // interpretation (it sits on the active primary track).
  insetIcon: (md) => md.sys.color.onPrimary,
};
