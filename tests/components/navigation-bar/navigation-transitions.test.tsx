/**
 * Navigation transitions — the horizontal shared-axis specs from
 * androidx-material3/NavigationTransitions.kt:59-93 and the index-order direction helper.
 *
 * The expectations come from the androidx source: SlideFraction 0.2, the 90 ms linear fade
 * after a 50 ms delay, forward = incoming +, outgoing -, backward mirrored, RTL mirrored,
 * and reduced motion keeping only the fade (zero displacement).
 */
import { expect, test } from 'nsh/test'
import {
  createNavigationTransition,
  createThemeSource,
  lightSys,
  materialRef,
  NAVIGATION_TRANSITION_FADE_DELAY,
  NAVIGATION_TRANSITION_FADE_DURATION,
  NAVIGATION_TRANSITION_SLIDE_FRACTION,
  navigationDirection,
  navigationSharedAxis,
  navigationSlideDistance,
  navigationTransitions,
  themeOf,
  withDirection,
} from '../../../src/index'

const md = themeOf(createThemeSource({ reference: materialRef, system: lightSys }))

test('navigationDirection: higher index forward, lower index backward, same index forward', () => {
  expect(navigationDirection(0, 1)).toBe('forward')
  expect(navigationDirection(1, 3)).toBe('forward')
  expect(navigationDirection(3, 1)).toBe('backward')
  expect(navigationDirection(4, 0)).toBe('backward')
  expect(navigationDirection(2, 2)).toBe('forward')
})

test('presets: forward enters from +30 and exits to -30; backward mirrors both signs', () => {
  expect(NAVIGATION_TRANSITION_SLIDE_FRACTION).toBe(0.2)
  expect(NAVIGATION_TRANSITION_FADE_DURATION).toBe(90)
  expect(NAVIGATION_TRANSITION_FADE_DELAY).toBe(50)

  const forward = navigationTransitions.forward
  expect(forward.direction).toBe('forward')
  expect(forward.enter).toEqual({
    duration: 90,
    delay: 50,
    easing: [0, 0, 1, 1],
    keyframes: {
      opacity: [0, 1],
      translateX: [30, 0],
    },
  })
  expect(forward.exit).toEqual({
    duration: 90,
    delay: 50,
    easing: [0, 0, 1, 1],
    keyframes: {
      opacity: [1, 0],
      translateX: [0, -30],
    },
  })

  const backward = navigationTransitions.backward
  expect(backward.direction).toBe('backward')
  expect(backward.enter).toEqual({
    duration: 90,
    delay: 50,
    easing: [0, 0, 1, 1],
    keyframes: {
      opacity: [0, 1],
      translateX: [-30, 0],
    },
  })
  expect(backward.exit).toEqual({
    duration: 90,
    delay: 50,
    easing: [0, 0, 1, 1],
    keyframes: {
      opacity: [1, 0],
      translateX: [0, 30],
    },
  })
})

test('createNavigationTransition: a measured width slides width × 0.2 with the 90/50 fade', () => {
  const forward = createNavigationTransition(md, 'forward', {
    width: 400,
    reducedMotion: false,
  })
  expect(forward.direction).toBe('forward')
  expect(forward.enter).toEqual({
    duration: NAVIGATION_TRANSITION_FADE_DURATION,
    delay: NAVIGATION_TRANSITION_FADE_DELAY,
    easing: [0, 0, 1, 1],
    keyframes: {
      opacity: [0, 1],
      translateX: [80, 0],
    },
  })
  expect(forward.exit).toEqual({
    duration: NAVIGATION_TRANSITION_FADE_DURATION,
    delay: NAVIGATION_TRANSITION_FADE_DELAY,
    easing: [0, 0, 1, 1],
    keyframes: {
      opacity: [1, 0],
      translateX: [0, -80],
    },
  })

  const backward = createNavigationTransition(md, 'backward', {
    width: 400,
    reducedMotion: false,
  })
  expect(backward.direction).toBe('backward')
  expect(backward.enter.keyframes).toEqual({
    opacity: [0, 1],
    translateX: [-80, 0],
  })
  expect(backward.exit.keyframes).toEqual({
    opacity: [1, 0],
    translateX: [0, 80],
  })
})

test('distance rule: explicit distance wins over width, and an unmeasured pane falls back to 30', () => {
  expect(navigationSlideDistance({ width: 500 })).toBe(100)
  expect(navigationSlideDistance({ width: 500, distance: 12 })).toBe(12)
  expect(navigationSlideDistance()).toBe(30)
  expect(navigationSlideDistance({ width: 0 })).toBe(0)

  const explicit = createNavigationTransition(md, 'forward', {
    width: 500,
    distance: 12,
    reducedMotion: false,
  })
  expect(explicit.enter.keyframes).toEqual({
    opacity: [0, 1],
    translateX: [12, 0],
  })
  expect(explicit.exit.keyframes).toEqual({
    opacity: [1, 0],
    translateX: [0, -12],
  })
})

test('RTL mirrors the horizontal axis for both directions', () => {
  const forwardRtl = createNavigationTransition(md, 'forward', {
    width: 400,
    direction: 'rtl',
    reducedMotion: false,
  })
  expect(forwardRtl.direction).toBe('forward')
  expect(forwardRtl.enter.keyframes).toEqual({
    opacity: [0, 1],
    translateX: [-80, 0],
  })
  expect(forwardRtl.exit.keyframes).toEqual({
    opacity: [1, 0],
    translateX: [0, 80],
  })

  const backwardRtl = createNavigationTransition(md, 'backward', {
    width: 400,
    direction: 'rtl',
    reducedMotion: false,
  })
  expect(backwardRtl.direction).toBe('backward')
  expect(backwardRtl.enter.keyframes).toEqual({
    opacity: [0, 1],
    translateX: [80, 0],
  })
  expect(backwardRtl.exit.keyframes).toEqual({
    opacity: [1, 0],
    translateX: [0, -80],
  })
})

test('reduced motion keeps only the fade: zero slide displacement, same direction and fade timing', () => {
  for (const direction of ['forward', 'backward'] as const) {
    const transition = createNavigationTransition(md, direction, {
      width: 400,
      reducedMotion: true,
    })
    expect(transition.direction).toBe(direction)
    expect(transition.enter).toEqual({
      duration: 90,
      delay: 50,
      easing: [0, 0, 1, 1],
      keyframes: {
        opacity: [0, 1],
      },
    })
    expect(transition.exit).toEqual({
      duration: 90,
      delay: 50,
      easing: [0, 0, 1, 1],
      keyframes: {
        opacity: [1, 0],
      },
    })
    const enterChannels = Object.keys(transition.enter.keyframes as Record<string, unknown>)
    const exitChannels = Object.keys(transition.exit.keyframes as Record<string, unknown>)
    expect(enterChannels).not.toContain('translateX')
    expect(exitChannels).not.toContain('translateX')
  }
})

test('motion spec structure: every PageTransition is an enter/exit pair with direction and channel keyframes', () => {
  const transition = createNavigationTransition(md, navigationDirection(1, 3), {
    width: 320,
    reducedMotion: false,
  })
  expect(transition.direction).toBe('forward')
  const enter = transition.enter
  const exit = transition.exit
  expect(Object.keys(enter.keyframes as Record<string, unknown>).sort()).toEqual([
    'opacity',
    'translateX',
  ])
  expect(Object.keys(exit.keyframes as Record<string, unknown>).sort()).toEqual([
    'opacity',
    'translateX',
  ])
  expect(enter.keyframes).toMatchObject({
    opacity: [0, 1],
  })
  expect(exit.keyframes).toMatchObject({
    opacity: [1, 0],
  })

  // The prebuilt baseline presets are the factory's LTR/fallback output in the baseline theme.
  expect(navigationTransitions.forward).toEqual(createNavigationTransition(md, 'forward', {
    reducedMotion: false,
  }))
  expect(navigationTransitions.backward).toEqual(createNavigationTransition(md, 'backward', {
    reducedMotion: false,
  }))
})

/** Normalize `-0` produced by `withDirection`'s negation of `0` keyframes. */
function normKf(kf: unknown): Record<string, unknown[]> {
  if (!kf || typeof kf !== 'object' || Array.isArray(kf))
    throw new Error('Expected channel keyframe map')
  return Object.fromEntries(
    Object.entries(kf as Record<string, readonly unknown[]>).map(([k, arr]) => [
      k,
      arr.map(v => (v === 0
        ? 0
        : v)),
    ]),
  )
}

test('navigationSharedAxis: canonical forward works through withDirection in both directions (played once)', () => {
  const canonical = navigationSharedAxis(md, { width: 400, reducedMotion: false })
  expect(canonical.direction).toBe('forward')
  expect(canonical.enter.keyframes).toEqual({
    opacity: [0, 1],
    translateX: [80, 0],
  })
  expect(canonical.exit.keyframes).toEqual({
    opacity: [1, 0],
    translateX: [0, -80],
  })

  // createPageTransition().go(spec, direction, swap) calls withDirection(spec, direction).
  const forward = withDirection(canonical, 'forward')
  expect(forward.direction).toBe('forward')
  expect(forward.enter.keyframes).toEqual({
    opacity: [0, 1],
    translateX: [80, 0],
  })
  expect(forward.exit.keyframes).toEqual({
    opacity: [1, 0],
    translateX: [0, -80],
  })

  const backward = withDirection(canonical, 'backward')
  expect(backward.direction).toBe('backward')
  expect(normKf(backward.enter.keyframes)).toEqual({
    opacity: [0, 1],
    translateX: [-80, 0],
  })
  expect(normKf(backward.exit.keyframes)).toEqual({
    opacity: [1, 0],
    translateX: [0, 80],
  })

  // The prebuilt canonical preset flips once too, and the pre-directed backward preset
  // equals the canonical spec flipped once (no double negation).
  expect(navigationTransitions.sharedAxis).toEqual(
    navigationSharedAxis(md, { reducedMotion: false }),
  )
  const presetBackward = withDirection(navigationTransitions.sharedAxis, 'backward')
  expect(normKf(presetBackward.enter.keyframes)).toEqual({
    opacity: [0, 1],
    translateX: [-30, 0],
  })
  expect(normKf(presetBackward.exit.keyframes)).toEqual({
    opacity: [1, 0],
    translateX: [0, 30],
  })
  expect(normKf(navigationTransitions.backward.enter.keyframes)).toEqual(
    normKf(presetBackward.enter.keyframes),
  )
  expect(normKf(navigationTransitions.backward.exit.keyframes)).toEqual(
    normKf(presetBackward.exit.keyframes),
  )
})

test('RTL canonical sharedAxis mirrors once through withDirection in both directions', () => {
  const canonicalRtl = navigationSharedAxis(md, {
    width: 400,
    direction: 'rtl',
    reducedMotion: false,
  })
  expect(canonicalRtl.enter.keyframes).toEqual({
    opacity: [0, 1],
    translateX: [-80, 0],
  })
  expect(canonicalRtl.exit.keyframes).toEqual({
    opacity: [1, 0],
    translateX: [0, 80],
  })

  const forwardRtl = withDirection(canonicalRtl, 'forward')
  expect(forwardRtl.enter.keyframes).toEqual({
    opacity: [0, 1],
    translateX: [-80, 0],
  })
  expect(forwardRtl.exit.keyframes).toEqual({
    opacity: [1, 0],
    translateX: [0, 80],
  })

  const backwardRtl = withDirection(canonicalRtl, 'backward')
  expect(normKf(backwardRtl.enter.keyframes)).toEqual({
    opacity: [0, 1],
    translateX: [80, 0],
  })
  expect(normKf(backwardRtl.exit.keyframes)).toEqual({
    opacity: [1, 0],
    translateX: [0, -80],
  })

  // Matches the already-directed RTL backward spec exactly.
  const directBackwardRtl = createNavigationTransition(md, 'backward', {
    width: 400,
    direction: 'rtl',
    reducedMotion: false,
  })
  expect(normKf(backwardRtl.enter.keyframes)).toEqual(normKf(directBackwardRtl.enter.keyframes))
  expect(normKf(backwardRtl.exit.keyframes)).toEqual(normKf(directBackwardRtl.exit.keyframes))
})

test('reduced-motion canonical sharedAxis stays fade-only under withDirection', () => {
  const canonical = navigationSharedAxis(md, { width: 400, reducedMotion: true })
  for (const direction of ['forward', 'backward'] as const) {
    const directed = withDirection(canonical, direction)
    expect(directed.direction).toBe(direction)
    expect(directed.enter.keyframes).toEqual({
      opacity: [0, 1],
    })
    expect(directed.exit.keyframes).toEqual({
      opacity: [1, 0],
    })
  }
})
