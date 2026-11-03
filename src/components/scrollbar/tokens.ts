/**
 * The Scrollbar's component tokens (`comp.scrollbar.*`). m3.material.io has no
 * scrollbar page (catalog-only), so every row is androidx's
 * `NonInteractiveScrollbarDefaults`.
 *
 * References (under .agents/skills/material-3/references/):
 * - androidx-material3/Scrollbar.kt
 *
 * Override paths:
 *
 *   comp.scrollbar.thumb.{color,opacity,thickness,minLength,maxLengthFraction,mainAxisInset,crossAxisInset}
 *   comp.scrollbar.track.color
 *   comp.scrollbar.fade.{durationMillis,delayMillis}
 */

import type {
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'

/** The registration key / override address (`comp.scrollbar.*`). */
export const SCROLLBAR_TOKEN_NAME = 'scrollbar'

/** The scrollbar's PUBLIC value contract, declared BEFORE the defaults. */
export interface ScrollbarTokenContract {
  readonly thumb: {
    /** Static: composed with `opacity` through `withAlpha`. */
    readonly color: StaticColor
    readonly opacity: number
    readonly thickness: number
    readonly minLength: number
    readonly maxLengthFraction: number
    readonly mainAxisInset: number
    readonly crossAxisInset: number
  }
  readonly track: {
    /** Static: the transparent default (the painted track is the prop). */
    readonly color: StaticColor
  }
  readonly fade: {
    readonly durationMillis: number
    readonly delayMillis: number
  }
}

/** `comp.scrollbar.*` — the non-interactive scrollbar's token definitions. */
export const SCROLLBAR_TOKENS: ComponentDefaults<ScrollbarTokenContract> = {
  thumb: {
    color: md => md.sys.color.outline,
    // androidx publishes one composed `thumbColor`; the color and the opacity
    // stay separate leaves so the renderer composes them with `withAlpha`.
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
