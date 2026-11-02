/**
 * Slider's pure resolvers over its component tokens: the per-size geometry
 * view, the per-state color projection, the handle width and the
 * value-indicator type.
 *
 * Every resolver takes the resolved `comp.slider` token tree, so a theme
 * override (or a mode switch) is followed at read time. No data mirror
 * remains: the size sets, the track/handle/stop geometry and the
 * value-indicator type are leaves in ./tokens.ts.
 */

import type { TextStyle } from 'nsh'

import type { AnimatedColor, ComponentTokenTree } from '../../foundation/component-tokens'
import type { SliderTokenContract } from './tokens'
import { withAlpha } from '../../foundation/theme'

export type SliderSize = 'xs' | 's' | 'm' | 'l' | 'xl'

/** `props.size` → the hub's size-set segment (`md.comp.slider.<set>`). */
export const SLIDER_SIZE_SET = {
  xs: 'xsmall',
  s: 'small',
  m: 'medium',
  l: 'large',
  xl: 'xlarge',
} as const

/** One size set's resolved geometry (the hub's LENGTH rows). */
export interface SliderSizeGeometry {
  /** `active.track.height` — the active segment thickness. */
  track: number
  /** `inactive.track.height` — the inactive segments' thickness. */
  inactiveTrack: number
  /** `active.track.shape.leading` — the leading outer corner radius. */
  trackCornerLeading: number
  /** `inactive.track.shape.trailing` — the trailing outer corner radius. */
  trackCornerTrailing: number
  /** `active.handle.height`. */
  handle: number
  /** `handle.width` (4dp at every size). */
  handleWidth: number
  /** `icon.size` — absent for xs/s (the hub publishes no icon rows). */
  insetIconSize: number | undefined
  /** `icon.padding`. */
  insetIconPadding: number | undefined
}

/**
 * Resolves one size set (`md.comp.slider.{xsmall..xlarge}.*`) plus the
 * common handle width. Read inside JSX accessors to stay reactive.
 */
export function sliderSize(
  size: SliderSize,
  tokens: ComponentTokenTree<SliderTokenContract>,
): SliderSizeGeometry {
  const set = tokens[SLIDER_SIZE_SET[size]]
  return {
    track: set.active.track.height(),
    inactiveTrack: set.inactive.track.height(),
    trackCornerLeading: set.active.track.shape.leading(),
    trackCornerTrailing: set.inactive.track.shape.trailing(),
    handle: set.active.handle.height(),
    handleWidth: tokens.handle.width(),
    insetIconSize: set.icon.size(),
    insetIconPadding: set.icon.padding(),
  }
}

export type SliderInteraction = 'hover' | 'focus' | 'pressed'

export interface SliderColorsState {
  disabled?: boolean
  /**
   * Which per-state row group to read (the current generation colors the
   * track like rest in every interaction state and only narrows the
   * handle; the groups exist so a theme can retune one state without
   * touching its siblings).
   */
  interaction?: SliderInteraction
}

export interface SliderColors {
  activeTrack: AnimatedColor
  inactiveTrack: AnimatedColor
  handle: AnimatedColor
  /**
   * Per-step stop indicators on the active span (`active.stop-indicator
   * .container.color` at its opacity row).
   */
  stopActive: AnimatedColor
  /** Stop indicators on an inactive segment. */
  stopInactive: AnimatedColor
  /**
   * The trailing/leading END stops (`stop-indicator.color`; the disabled
   * slider keeps the disabled inactive container row).
   */
  endStop: AnimatedColor
  valueIndicatorContainer: AnimatedColor
  valueIndicatorText: AnimatedColor
}

/**
 * The slider's colors for a state, resolved through the token tree.
 * Exported because the headless tests can only read TEXT spans and the
 * track/handle/stops are View-drawn — the fixture binds probe Texts to this
 * same resolver; that verifies the RESOLVER's values and reactivity, NOT
 * the rendered visuals. Pure token reads: call it inside JSX/computed when
 * it must be reactive.
 */
export function sliderColors(
  state: SliderColorsState,
  tokens: ComponentTokenTree<SliderTokenContract>,
): SliderColors {
  const disabled = state.disabled === true
  const interaction = state.interaction
  return {
    activeTrack: disabled
      ? withAlpha(tokens.disabled.active.track.color(), tokens.disabled.active.track.opacity())
      : interaction === 'pressed'
        ? tokens.pressed.active.track.color()
        : interaction === 'focus'
          ? tokens.focus.active.track.color()
          : tokens.active.track.color(),
    inactiveTrack: disabled
      ? withAlpha(
          tokens.disabled.inactive.track.color(),
          tokens.disabled.inactive.track.opacity(),
        )
      : interaction === 'pressed'
        ? tokens.pressed.inactive.track.color()
        : interaction === 'focus'
          ? tokens.focus.inactive.track.color()
          : tokens.inactive.track.color(),
    // The current pressed row owns the handle color; the focus/hover handle
    // color rows are deprecated (./token-data.ts) and fall back to the rest
    // row. A disabled slider paints the disabled derivation (the narrowing
    // is suppressed separately).
    handle: disabled
      ? withAlpha(tokens.disabled.handle.color(), tokens.disabled.handle.opacity())
      : interaction === 'pressed'
        ? (tokens.pressed.handle.color() ?? tokens.handle.color())
        : tokens.handle.color(),
    stopActive: disabled
      ? tokens.disabled.active.stopIndicator.container.color()
      : withAlpha(
          tokens.active.stopIndicator.container.color(),
          tokens.active.stopIndicator.container.opacity(),
        ),
    stopInactive: disabled
      ? tokens.disabled.inactive.stopIndicator.container.color()
      : withAlpha(
          tokens.inactive.stopIndicator.container.color(),
          tokens.inactive.stopIndicator.container.opacity(),
        ),
    // The end stops read the hub's set-root stop-indicator.color row (the
    // inactive/mixed side); a disabled slider keeps the disabled inactive
    // container row (the hub publishes no separate disabled end-stop row).
    endStop: disabled
      ? tokens.disabled.inactive.stopIndicator.container.color()
      : tokens.stopIndicator.color(),
    // The value indicator never shows while disabled (it rides a drag);
    // its rows are state-independent.
    valueIndicatorContainer: tokens.valueIndicator.container.color(),
    valueIndicatorText: tokens.valueIndicator.label.labelText.color(),
  }
}

/**
 * The handle width for an interaction state: `handle.width` resting,
 * `pressed.handle.width` while pressed/dragged/focused (androidx
 * ThumbContent halves the thumb width and it SNAPS — no transition). The
 * caller passes `false` while disabled (disabled.handle.width is the full
 * rest width).
 */
export function sliderHandleWidth(
  interacted: boolean,
  tokens: ComponentTokenTree<SliderTokenContract>,
  interaction?: SliderInteraction,
): number {
  if (!interacted) {
    return interaction === 'hover'
      ? tokens.hover.handle.width()
      : tokens.handle.width()
  }
  return interaction === 'focus'
    ? tokens.focus.handle.width()
    : tokens.pressed.handle.width()
}

/**
 * The value indicator's text style — the hub's VERBATIM mixed row:
 * size/line-height/font from label-large, weight/tracking from body-large,
 * composed by the `type` aggregate over the five column tokens.
 */
export function sliderValueTextStyle(
  tokens: ComponentTokenTree<SliderTokenContract>,
): TextStyle {
  return tokens.valueIndicator.label.labelText.type()
}
