/**
 * Component tokens for the non-interactive scrollbar.
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/Scrollbar.kt
 */

import type {
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'

export const SCROLLBAR_TOKEN_NAME = 'scrollbar'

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
}
