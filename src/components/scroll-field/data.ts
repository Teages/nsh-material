/**
 * The scroll field's pure resolvers over its component tokens: the colour set, a row's content
 * colour, the container's resting fill and its per-state layer.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/ScrollField.kt
 */

import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { ScrollFieldTokenContract } from './tokens'

import { platform } from 'nsh'
import { blend, withAlpha } from '../../foundation/style'

export const IS_ANDROID = platform.os === 'android'

export function scrollFieldColors(tokens: ComponentTokenTree<ScrollFieldTokenContract>): {
  container: string
  content: AnimatedColor
  selectedContent: AnimatedColor
  disabledContainer: string
  disabledContent: string
  disabledSelectedContent: string
} {
  const a = tokens.disabled.alpha()
  return {
    container: tokens.container.color(),
    content: tokens.content.color(),
    selectedContent: tokens.selectedContent.color(),
    disabledContainer: withAlpha(tokens.disabled.container.color(), a),
    disabledContent: withAlpha(tokens.disabled.content.color(), a),
    disabledSelectedContent: withAlpha(tokens.disabled.selectedContent.color(), a),
  }
}

export type ScrollFieldColors = ReturnType<typeof scrollFieldColors>

/** The caller's colour overrides; each replaces its token row when given. */
export interface ScrollFieldColorOverrides {
  container?: AnimatedColor
  content?: AnimatedColor
  selectedContent?: AnimatedColor
  disabledContainer?: AnimatedColor
  disabledContent?: AnimatedColor
  disabledSelectedContent?: AnimatedColor
}

/** The interaction layer a hover/focus surface paints. */
export type ScrollFieldInteraction = 'focus' | 'hover'

/** One row's content colour: the disabled pair while disabled, else the selected/rest pair. */
export function scrollFieldRowColor(
  overrides: ScrollFieldColorOverrides,
  colors: ScrollFieldColors,
  selected: boolean,
  enabled: boolean,
): AnimatedColor {
  if (!enabled) {
    return selected
      ? (overrides.disabledSelectedContent ?? colors.disabledSelectedContent)
      : (overrides.disabledContent ?? colors.disabledContent)
  }
  if (selected)
    return overrides.selectedContent ?? colors.selectedContent
  return overrides.content ?? colors.content
}

/** The container's resting surface: the caller's fill, else the enabled/disabled container row. */
export function scrollFieldBaseFill(
  overrides: ScrollFieldColorOverrides,
  colors: ScrollFieldColors,
  enabled: boolean,
): AnimatedColor {
  return enabled
    ? (overrides.container ?? colors.container)
    : (overrides.disabledContainer ?? colors.disabledContainer)
}

// TODO(nsh): animated fills skip the state-layer blend — remove when color blending accepts animated fills.
/** The container under one state layer (a disabled field keeps its own fill). */
export function scrollFieldStateFill(
  overrides: ScrollFieldColorOverrides,
  colors: ScrollFieldColors,
  md: BaseTheme,
  enabled: boolean,
  interaction: ScrollFieldInteraction,
): AnimatedColor {
  const base = scrollFieldBaseFill(overrides, colors, enabled)
  if (!enabled || typeof base !== 'string')
    return base
  const opacity = interaction === 'focus'
    ? md.sys.state.focus.stateLayerOpacity()
    : md.sys.state.hover.stateLayerOpacity()
  return blend(base, md.sys.color.onSurface(), opacity)
}

/** The container's surface for the state the field is in (press rides the ripple, not this). */
export function scrollFieldFill(
  overrides: ScrollFieldColorOverrides,
  colors: ScrollFieldColors,
  md: BaseTheme,
  state: { enabled: boolean, focused: boolean, hovered: boolean },
): AnimatedColor {
  if (state.enabled && (state.focused || state.hovered)) {
    return scrollFieldStateFill(
      overrides,
      colors,
      md,
      true,
      state.focused
        ? 'focus'
        : 'hover',
    )
  }
  return scrollFieldBaseFill(overrides, colors, state.enabled)
}
