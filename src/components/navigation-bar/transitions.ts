/**
 * Horizontal shared-axis navigation transitions (`HorizontalSharedAxisNavigationTransitions`
 * in androidx-material3/NavigationTransitions.kt:59-93).
 *
 * The incoming and outgoing destinations move together along the horizontal axis while they
 * cross-fade: `forward` enters from the trailing side (+0.2 × width) and exits to the leading
 * side (-0.2 × width); `backward` mirrors both signs. The fade is androidx's
 * `FadeAnimationSpec` (90 ms, 50 ms delay, linear). RTL mirrors the horizontal axis the same
 * way, and reduced motion drops the slide and keeps only the fade.
 *
 * Two API surfaces, so direction is never applied twice:
 * - `navigationSharedAxis(md, options?)` / `navigationTransitions.sharedAxis` return the
 *   **canonical forward** `PageTransition`. Pass that to
 *   `createPageTransition().go(spec, direction, swap)`: `createPageTransition` calls
 *   `withDirection(spec, direction)` itself, so `'backward'` mirrors the slide exactly once.
 * - `createNavigationTransition(md, direction, options?)` / `navigationTransitions.forward` /
 *   `.backward` return **already-directed** specs (LTR + explicit `direction`) for direct
 *   `Motion.play` consumers. Do not pass a `'backward'` spec to `createPageTransition().go`
 *   with `'backward'` again — `withDirection` would negate `translateX` a second time.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationTransitions.kt
 *   (`HorizontalSharedAxisNavigationTransitions`: SlideFraction = 0.2f,
 *   FadeDurationMillis = 90, FadeDelayMillis = 50, LinearEasing)
 * - .agents/skills/material-design/references/styles/motion/transitions/transition-patterns.md
 *   (Forward and backward: a horizontal slide with a fade, Android default)
 * - src/foundation/motion.ts (`PageTransition`, `withDirection`)
 */

import type { Easing } from 'nsh'
import type { PageTransition, TransitionDirection } from '../../foundation/motion'
import type { BaseTheme } from '../../foundation/token/material-theme'

import { reduceMotion } from 'nsh'
import { durationFrom } from '../../foundation/token/read'

/** `SlideFraction = 0.2f` — the slide distance as a fraction of the pane width. */
export const NAVIGATION_TRANSITION_SLIDE_FRACTION = 0.2

/** `FadeDurationMillis = 90`. */
export const NAVIGATION_TRANSITION_FADE_DURATION = 90

/** `FadeDelayMillis = 50`. */
export const NAVIGATION_TRANSITION_FADE_DELAY = 50

/** `LinearEasing` (`[0, 0, 1, 1]`, the CSS path form nsh's `Easing` uses). */
export const NAVIGATION_TRANSITION_EASING: Easing = [0, 0, 1, 1]

/**
 * The fallback slide distance in points when a caller passes neither `width` nor `distance`
 * (the same unmeasured fallback `sharedAxisX` uses).
 */
export const NAVIGATION_TRANSITION_FALLBACK_DISTANCE = 30

/** The navigation transition direction (forward into the hierarchy, backward out of it). */
export type NavigationDirection = TransitionDirection

/** Layout direction the slide mirrors for. */
export type NavigationTextDirection = 'ltr' | 'rtl'

export interface NavigationTransitionOptions {
  /** Pane width in points: the slide distance becomes `width × 0.2` (androidx `SlideFraction`). */
  width?: number
  /** Explicit slide distance in points (overrides `width`). */
  distance?: number
  /** Layout direction (`ltr` default); `rtl` mirrors the horizontal axis. */
  direction?: NavigationTextDirection
  /** Force the reduced-motion (fade-only, zero slide) form; defaults to nsh's `reduceMotion()`. */
  reducedMotion?: boolean
}

interface NavigationTiming {
  readonly duration: number
  readonly delay: number
  readonly easing: Easing
}

/**
 * The pure direction rule for index-ordered destinations: moving to a higher index goes
 * `forward`, moving to a lower index goes `backward`, and staying put is `forward`.
 */
export function navigationDirection(fromIndex: number, toIndex: number): NavigationDirection {
  return toIndex < fromIndex
    ? 'backward'
    : 'forward'
}

/**
 * The slide distance in points for a pane: `distance` when given, else `width × 0.2` when a
 * width is given, else the unmeasured fallback.
 */
export function navigationSlideDistance(
  options: Pick<NavigationTransitionOptions, 'width' | 'distance'> = {},
): number {
  if (options.distance !== undefined)
    return options.distance
  if (options.width !== undefined && Number.isFinite(options.width))
    return options.width * NAVIGATION_TRANSITION_SLIDE_FRACTION
  return NAVIGATION_TRANSITION_FALLBACK_DISTANCE
}

/** The signed incoming slide start: forward LTR is positive (from the trailing side). */
function incomingSlide(
  direction: NavigationDirection,
  textDirection: NavigationTextDirection,
  distance: number,
): number {
  const directionSign = direction === 'forward'
    ? 1
    : -1
  const textSign = textDirection === 'rtl'
    ? -1
    : 1
  return directionSign * textSign * distance
}

function buildNavigationTransition(
  direction: NavigationDirection,
  incoming: number,
  timing: NavigationTiming,
  reduced: boolean,
): PageTransition {
  // Reduced motion: the fade stays (the spec's reduced-motion substitute) and the slide
  // channel is omitted so the displacement is exactly zero.
  const enterKeyframes = reduced
    ? {
        opacity: [0, 1],
      }
    : {
        opacity: [0, 1],
        translateX: [incoming, 0],
      }
  const exitKeyframes = reduced
    ? {
        opacity: [1, 0],
      }
    : {
        opacity: [1, 0],
        translateX: [0, -incoming],
      }
  return {
    direction,
    enter: {
      duration: timing.duration,
      delay: timing.delay,
      easing: timing.easing,
      keyframes: enterKeyframes,
    },
    exit: {
      duration: timing.duration,
      delay: timing.delay,
      easing: timing.easing,
      keyframes: exitKeyframes,
    },
  }
}

/**
 * Build the **canonical forward** horizontal shared-axis navigation transition in the reading
 * theme (RTL mirrors the axis; `forward` and `backward` are left to `withDirection`).
 *
 * This is the preset to hand to `createPageTransition().go(spec, direction, swap)`: the
 * controller applies `withDirection(spec, direction)` once, so `'forward'` enters from `+d`
 * / exits to `-d` and `'backward'` enters from `-d` / exits to `+d` with no double negation.
 *
 * The fade runs androidx's 90 ms linear ramp after the 50 ms delay (read through
 * `durationFrom(md, 'short1')`, the 50 ms token, so a theme duration override reaches it).
 * `reducedMotion` defaults to nsh's `reduceMotion()`, so calling this in a reactive
 * computation follows the user's preference.
 */
export function navigationSharedAxis(
  md: BaseTheme,
  options: NavigationTransitionOptions = {},
): PageTransition {
  return buildNavigation(
    md,
    'forward',
    options,
  )
}

/**
 * Build the horizontal shared-axis navigation transition with `direction` ALREADY applied
 * (`withDirection`'s mirroring is baked in along with RTL), for direct `Motion.play` consumers.
 *
 * Because this spec is already directed, do **not** hand it to `createPageTransition().go`
 * with a matching `direction`: the controller calls `withDirection` again and a `'backward'`
 * spec would double-negate `translateX`. Use `navigationSharedAxis(md, options)` with
 * `createPageTransition` instead.
 */
export function createNavigationTransition(
  md: BaseTheme,
  direction: NavigationDirection,
  options: NavigationTransitionOptions = {},
): PageTransition {
  return buildNavigation(md, direction, options)
}

function buildNavigation(
  md: BaseTheme,
  direction: NavigationDirection,
  options: NavigationTransitionOptions,
): PageTransition {
  const reduced = options.reducedMotion ?? reduceMotion()
  const distance = navigationSlideDistance(options)
  const incoming = incomingSlide(direction, options.direction ?? 'ltr', distance)
  return buildNavigationTransition(
    direction,
    incoming,
    {
      duration: NAVIGATION_TRANSITION_FADE_DURATION,
      delay: durationFrom(md, 'short1'),
      easing: NAVIGATION_TRANSITION_EASING,
    },
    reduced,
  )
}

/** The baseline timing of the prebuilt presets (androidx's 90 ms fade after a 50 ms delay). */
const PRESET_TIMING: NavigationTiming = {
  duration: NAVIGATION_TRANSITION_FADE_DURATION,
  delay: NAVIGATION_TRANSITION_FADE_DELAY,
  easing: NAVIGATION_TRANSITION_EASING,
}

/**
 * The theme-independent presets (LTR, unmeasured fallback distance).
 * - `sharedAxis` is the canonical forward `PageTransition` for
 *   `createPageTransition().go(spec, direction, swap)` — direction is applied once by
 *   `withDirection` inside the controller.
 * - `forward` / `backward` are ALREADY-directed specs for direct `Motion.play` consumers
 *   (see `createNavigationTransition`); do not pass them through `withDirection` again.
 *
 * Call `navigationSharedAxis(md, options)` or `createNavigationTransition(md, direction, options)`
 * for a measured width, RTL or the reactive reduced-motion preference.
 */
export const navigationTransitions: {
  readonly sharedAxis: PageTransition
  readonly forward: PageTransition
  readonly backward: PageTransition
} = {
  sharedAxis: buildNavigationTransition(
    'forward',
    incomingSlide('forward', 'ltr', navigationSlideDistance()),
    PRESET_TIMING,
    false,
  ),
  forward: buildNavigationTransition(
    'forward',
    incomingSlide('forward', 'ltr', navigationSlideDistance()),
    PRESET_TIMING,
    false,
  ),
  backward: buildNavigationTransition(
    'backward',
    incomingSlide('backward', 'ltr', navigationSlideDistance()),
    PRESET_TIMING,
    false,
  ),
}
