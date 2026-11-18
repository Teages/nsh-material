/**
 * Slider's pure resolvers over its component tokens: the size geometry, the per-state colours, the
 * handle width and the value-indicator type.
 *
 * References:
 * - .agents/skills/material-design/references/components/sliders/{specs,guidelines}.md
 * - .agents/skills/material-3/references/androidx-material3/Slider.kt
 */

import type { TextStyle } from 'nsh'

import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { SliderTokenContract } from './tokens'
import { withAlpha } from '../../foundation/style'

export type SliderSize = 'xs' | 's' | 'm' | 'l' | 'xl'

/** `props.size` → the hub's size-set segment (`md.comp.slider.<set>`). */
export const SLIDER_SIZE_SET = {
  xs: 'xsmall',
  s: 'small',
  m: 'medium',
  l: 'large',
  xl: 'xlarge',
} as const

/** One size set's resolved geometry. */
export interface SliderSizeGeometry {
  /** The active segment thickness (`active.track.height`). */
  track: number
  /** The inactive segments' thickness. */
  inactiveTrack: number
  /** The leading outer corner radius. */
  trackCornerLeading: number
  /** The trailing outer corner radius. */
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

/** Resolves one size set plus the common handle width. */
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
   * The per-state row group to read: the generation paints the track like rest in every state and
   * only narrows the handle, so a theme can retune one state without touching its siblings.
   */
  interaction?: SliderInteraction
}

export interface SliderColors {
  activeTrack: AnimatedColor
  inactiveTrack: AnimatedColor
  handle: AnimatedColor
  /** Per-step stops on the active span (`active.stop-indicator.container.color` at its opacity). */
  stopActive: AnimatedColor
  /** Stop indicators on an inactive segment. */
  stopInactive: AnimatedColor
  /** The end stops (`stop-indicator.color`; disabled keeps the disabled inactive container row). */
  endStop: AnimatedColor
  valueIndicatorContainer: AnimatedColor
  valueIndicatorText: AnimatedColor
}

/** The colours for a state, resolved through the token tree. Pure reads: JSX/computed for reactivity. */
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
    // Only the pressed row owns a handle colour: `focus`/`hover.handle.color` are deprecated.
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
    // The hub publishes no separate disabled end-stop row: the disabled slider reuses this one.
    endStop: disabled
      ? tokens.disabled.inactive.stopIndicator.container.color()
      : tokens.stopIndicator.color(),
    valueIndicatorContainer: tokens.valueIndicator.container.color(),
    valueIndicatorText: tokens.valueIndicator.label.labelText.color(),
  }
}

/**
 * The handle width for an interaction state: `handle.width` resting, the pressed/focus row while
 * interacted (androidx halves the thumb width and it SNAPS).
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

/** The value indicator's text style: the `type` aggregate over its five mixed-scale columns. */
export function sliderValueTextStyle(
  tokens: ComponentTokenTree<SliderTokenContract>,
): TextStyle {
  return tokens.valueIndicator.label.labelText.type()
}
