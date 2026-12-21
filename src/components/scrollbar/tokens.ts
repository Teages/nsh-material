/**
 * Component tokens for the scrollbar family: the visual-only bar's rows and the interactive
 * bar's (androidx `InteractiveScrollbarDefaults`). The track and fade rows serve both.
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/Scrollbar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/InteractiveScrollbar.kt
 */

import type {
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'

export const SCROLLBAR_TOKEN_NAME = 'scrollbar'

/** One interaction state of the interactive thumb: a role at an opacity. */
export interface ScrollbarThumbStateTokens {
  readonly color: StaticColor
  readonly opacity: number
}

export interface ScrollbarTokenContract {
  readonly thumb: {
    readonly color: StaticColor
    readonly opacity: number
    readonly thickness: number
    readonly minLength: number
    readonly maxLengthFraction: number
    readonly mainAxisInset: number
    readonly crossAxisInset: number
  }
  readonly track: {
    /** Transparent by default. The renderer draws a track only from the `trackColor` prop. */
    readonly color: StaticColor
  }
  readonly fade: {
    readonly durationMillis: number
    readonly delayMillis: number
  }
  /**
   * The interactive bar's rows: a thicker thumb set further in from the edge, and one colour
   * and opacity per interaction. The resting row sits beside the geometry rows; the hovered,
   * pressed and dragged rows sit under it.
   */
  readonly interactive: {
    readonly thumb: {
      readonly color: StaticColor
      readonly opacity: number
      readonly thickness: number
      readonly minLength: number
      readonly maxLengthFraction: number
      readonly mainAxisInset: number
      readonly crossAxisInset: number
      readonly hovered: ScrollbarThumbStateTokens
      readonly pressed: ScrollbarThumbStateTokens
      readonly dragged: ScrollbarThumbStateTokens
    }
  }
}

export const SCROLLBAR_TOKENS: ComponentDefaults<ScrollbarTokenContract> = {
  thumb: {
    color: md => md.sys.color.outline,
    // NOTE: AndroidX supplies a precomposed thumb color. Separate leaves let themes override its opacity.
    opacity: 0.7,
    thickness: 4,
    minLength: 24,
    maxLengthFraction: 0.9,
    mainAxisInset: 2,
    crossAxisInset: 0,
  },
  track: { color: 'transparent' },
  fade: { durationMillis: 250, delayMillis: 400 },
  interactive: {
    thumb: {
      // The resting row: `outline` at ThumbOpacity (0.70).
      color: md => md.sys.color.outline,
      opacity: 0.7,
      thickness: 8,
      minLength: 24,
      maxLengthFraction: 0.9,
      mainAxisInset: 2,
      crossAxisInset: 2,
      // The pointer over the thumb: HoveredThumbOpacity (0.80).
      hovered: {
        color: md => md.sys.color.outline,
        opacity: 0.8,
      },
      // PressedThumbOpacity (0.95), for a press and a drag alike.
      pressed: {
        color: md => md.sys.color.outline,
        opacity: 0.95,
      },
      dragged: {
        color: md => md.sys.color.outline,
        opacity: 0.95,
      },
    },
  },
}
