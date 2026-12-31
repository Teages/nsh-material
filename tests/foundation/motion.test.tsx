/**
 * Motion tests — the engine's own contract: the exact spec/token timing rows,
 * the directional keyframe mirroring, the transition presets and factories,
 * the spring single source, the scoped fades and the reduced-motion policy.
 *
 * The controllers' state machines (`createPageTransition`, `createPresence`,
 * `ContainerTransform`) and the container frame mapping are
 * `transition.test.tsx`'s.
 *
 * Evidence boundary: headless `nsh/test` has no bounds/transform read, so the
 * in-flight transform VALUES (the actual translate/scale numbers each frame)
 * cannot be read mid-animation. The tests pin the keyframe data the engine
 * plays; pixel-level motion is left to a platform screenshot probe.
 */

import { signal } from 'nsh'
import { describe, expect, open, test } from 'nsh/test'
import {
  checkboxMotion,
  createMotionScheme,
  createThemeSource,
  EASING_EMPHASIZED,
  extendSys,
  fabMotion,
  lateralX,
  lightSys,
  materialRef,
  SHARED_AXIS_SLIDE_FRACTION,
  sharedAxisX,
  SKELETON_PULSE,
  SPRING_DEFAULT_EFFECTS,
  SPRING_DEFAULT_SPATIAL,
  SPRING_FAST_EFFECTS,
  SPRING_FAST_SPATIAL,
  SPRING_SLOW_EFFECTS,
  SPRING_SLOW_SPATIAL,
  switchMotion,
  themeOf,
  TRANSITION_CONTAINER,
  TRANSITION_ENTER,
  TRANSITION_EXIT,
  TRANSITION_SHARED_AXIS_X,
  withDirection,
} from '../../src'
import {
  createMountLatch,
  createOverlayTimeline,
  layoutAnimationAllowed,
  noTransitionWhenReduced,
  springTo,
  timingTo,
} from '../../src/foundation/motion'
import {
  springLayout,
  springTransition,
} from '../../src/foundation/style'
import {
  bezier,
  spring,
} from '../../src/foundation/theme/static'
import {
  bezierFrom,
  springFrom,
} from '../../src/foundation/token/read'

/** The baseline layers, light appearance (the shipped static theme). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

/** The baseline layers with the requested system patch laid over them. */
function sysSource(patch: Parameters<typeof extendSys>[1]): ReturnType<typeof createThemeSource> {
  return createThemeSource({
    reference: materialRef,
    system: extendSys(lightSys, patch),
  })
}

describe('spring single source and the reading theme', () => {
  const coeff = (ratio: number, stiffness: number) => ratio * 2 * Math.sqrt(stiffness)

  test('static presets are the pinned androidx springs, not a second copy', () => {
    // ExpressiveMotionTokens.kt (GM3 default): fast spatial 800/ζ0.6,
    // default spatial 380/ζ0.8, slow spatial 200/ζ0.8; effects identical in
    // both schemes (fast 3800, default 1600, slow 800, all ζ1).
    expect(SPRING_FAST_SPATIAL).toEqual({
      stiffness: 800,
      damping: coeff(0.6, 800),
      mass: 1,
    })
    expect(SPRING_DEFAULT_SPATIAL).toEqual({
      stiffness: 380,
      damping: coeff(0.8, 380),
      mass: 1,
    })
    expect(SPRING_SLOW_SPATIAL).toEqual({
      stiffness: 200,
      damping: coeff(0.8, 200),
      mass: 1,
    })
    expect(SPRING_FAST_EFFECTS.stiffness).toBe(3800)
    expect(SPRING_DEFAULT_EFFECTS.stiffness).toBe(1600)
    expect(SPRING_SLOW_EFFECTS.stiffness).toBe(800)
    expect(SPRING_FAST_EFFECTS.damping).toBe(coeff(1, 3800))

    // The standard scheme is a DIFFERENT pinned table (StandardMotionTokens
    // .kt): all spatial rows ζ0.9 (fast 1400, default 700, slow 300); the
    // expressive scheme keeps the defaults.
    const expressive = createMotionScheme('expressive')
    const standard = createMotionScheme('standard')
    expect(expressive.spatial.fast).toEqual(SPRING_FAST_SPATIAL)
    expect(standard.spatial.fast).toEqual({
      stiffness: 1400,
      damping: coeff(0.9, 1400),
      mass: 1,
    })
    expect(standard.spatial.default.stiffness).toBe(700)
    expect(standard.spatial.slow.stiffness).toBe(300)
    expect(standard.effects.fast).toEqual(SPRING_FAST_EFFECTS)
  })

  test('a registered sys.motion.spring override reaches real component animation setups', () => {
    const scoped = themeOf(
      sysSource({
        motion: {
          spring: {
            fast: {
              spatial: { stiffness: 900, damping: 0.7 },
            },
            default: {
              spatial: { stiffness: 1200 },
            },
          },
        },
      }),
    )

    // The Switch's toggle effect, the FAB's press handlers and the
    // Checkbox's check/pop effects all read these exact functions at their
    // animation setup (not a module-level preset).
    expect(switchMotion(scoped).toggle).toEqual({
      stiffness: 900,
      damping: coeff(0.7, 900),
      mass: 1,
    })
    // A sibling row the override did not touch keeps the pinned data.
    expect(switchMotion(scoped).icon.stiffness).toBe(3800)
    expect(fabMotion(scoped).press.stiffness).toBe(900)
    expect(fabMotion(scoped).morph).toEqual({
      stiffness: 1200,
      damping: coeff(0.8, 1200),
      mass: 1,
    })
    expect(checkboxMotion(scoped).check.stiffness).toBe(3800)
    expect(checkboxMotion(scoped).pop.stiffness).toBe(900)

    // The CSS projection the renderers spread follows the SAME extended row,
    // not the module's static data (the duration changes with stiffness).
    const projected = springTransition(springFrom(scoped, 'defaultSpatial'), bezierFrom(scoped, 'standard'))
    const baseline = springTransition(spring('defaultSpatial'), bezier('standard'))
    expect(projected.transitionDuration).not.toBe(baseline.transitionDuration)
    expect(projected.transitionTimingFunction).toBe(baseline.transitionTimingFunction)

    // The unpushed baseline source still answers the static data.
    expect(switchMotion(themeOf(BASE)).toggle).toEqual(SPRING_FAST_SPATIAL)
  })
})

describe('scoped spring fades', () => {
  /** The one caption whose text starts with `prefix`, as a number. */
  function measured(app: { texts: () => string[] }, prefix: string): number {
    const line = app.texts().find(text => text.startsWith(prefix))
    expect(line).toBeTruthy()
    return Number((line ?? '').slice(prefix.length))
  }

  test('a mounted fade resolves the spring at setup, not at mount', async () => {
    const app = await open('../fixtures/spring-fade-scope.tsx', { clock: {} })
    expect(app.texts()).toContain('override off')

    // First fade on the baseline defaultEffects spring (1600, critical).
    await app.press('id:fx-fade-fill')
    await app.press('id:fx-fade-baseline')
    const baseline = measured(app, 'baseline ')
    expect(baseline).toBeGreaterThan(0)

    // Same mounted instance, new provider overrides (stiffness 400): its
    // next fade must settle materially later. A spec read in the component
    // body would keep 1600 and both measurements would match.
    await app.press('id:fx-fade-fill')
    await app.press('id:fx-fade-toggle')
    await app.waitFor('text:override on')
    await app.press('id:fx-fade-overridden')
    const overridden = measured(app, 'overridden ')
    expect(overridden).toBeGreaterThan(0)
    expect(overridden).toBeGreaterThan(baseline + 150)

    // Going back re-resolves again: the row is the baseline data, not the
    // last override.
    await app.press('id:fx-fade-toggle')
    await app.waitFor('text:override off')
    await app.press('id:fx-fade-fill')
    await app.press('id:fx-fade-baseline')
    expect(measured(app, 'baseline ')).toBeLessThan(overridden - 100)
  })
})

test('springLayout: the theme spring as a LayoutAnimation phase, in step with springTransition', () => {
  const base = themeOf(createThemeSource({ reference: materialRef, system: lightSys }))
  const fast = springFrom(base, 'fastSpatial')
  // Expressive FastSpatial (k 800, ζ 0.6) settles into ±2% in ≈244 ms.
  expect(springLayout(fast)).toEqual({ duration: 240, springDamping: 0.6 })
  expect(springLayout(fast).duration).toBe(springTransition(fast, bezier('standard')).transitionDuration)
  // Critically damped effects springs keep ζ 1 (no overshoot).
  expect(springLayout(springFrom(base, 'fastEffects')).springDamping).toBe(1)

  const stiffer = themeOf(createThemeSource({
    reference: materialRef,
    system: extendSys(lightSys, {
      motion: {
        spring: {
          fast: {
            spatial: { stiffness: 1400, damping: 0.9 },
          },
        },
      },
    }),
  }))
  expect(springLayout(springFrom(stiffer, 'fastSpatial'))).toEqual({ duration: 140, springDamping: 0.9 })
})

/**
 * A recording stand-in for an AnimatedValue: the reduced-motion helpers only
 * need `set` plus the channel method, so the policy is pinned without an app
 * (the fixture-level coverage lives in tests/library-reduced-motion.test.tsx).
 */
function motionTarget(springResult = true, timingResult = true) {
  const calls = { set: [] as number[], spring: [] as number[], timing: [] as number[] }
  return {
    calls,
    target: {
      set(value: number) {
        calls.set.push(value)
      },
      spring(to: number) {
        calls.spring.push(to)
        return Promise.resolve({ finished: springResult })
      },
      timing(to: number) {
        calls.timing.push(to)
        return Promise.resolve({ finished: timingResult })
      },
    },
  }
}

describe('reduced motion policy', () => {
  test('springTo lands at its end at once when reduced', async () => {
    const { calls, target } = motionTarget()
    expect((await springTo(target, 4, SPRING_FAST_SPATIAL, true)).finished).toBe(true)
    expect(calls.set).toEqual([4])
    expect(calls.spring).toEqual([])
  })

  test('springTo runs the spring when motion is allowed', async () => {
    const { calls, target } = motionTarget()
    expect((await springTo(target, 4, SPRING_FAST_SPATIAL, false)).finished).toBe(true)
    expect(calls.spring).toEqual([4])
    expect(calls.set).toEqual([])
  })

  test('springTo reports a stopped spring, so an exit cannot unmount early', async () => {
    const { target } = motionTarget(false)
    expect((await springTo(target, 4, SPRING_FAST_SPATIAL, false)).finished).toBe(false)
  })

  test('timingTo mirrors springTo: a reduced entrance/exit resolves at once', async () => {
    const { calls, target } = motionTarget()
    expect((await timingTo(target, 0, { duration: 200 }, true)).finished).toBe(true)
    expect(calls.set).toEqual([0])
    expect(calls.timing).toEqual([])
    expect((await timingTo(target, 1, { duration: 200 }, false)).finished).toBe(true)
    expect(calls.timing).toEqual([1])
    expect((await timingTo(target, 2, { duration: 200 }, false)).finished).toBe(true)
  })

  test('spatial style transitions drop to zero duration only when reduced', () => {
    expect(noTransitionWhenReduced(true)).toEqual({ transitionDuration: 0 })
    expect(noTransitionWhenReduced(false)).toEqual({})
  })

  test('layout animations are allowed only when motion is', () => {
    expect(layoutAnimationAllowed(true)).toBe(false)
    expect(layoutAnimationAllowed(false)).toBe(true)
  })
})

/**
 * A hand-driven overlay: the flag flips by hand, each hide starts two axes (the panel's exit,
 * the scrim's fade) that resolve when the test says, and the timeline's own calls are recorded
 * in order.
 */
function overlayHarness() {
  const calls: string[] = []
  let shown = false
  const pending: Array<(result: { finished: boolean }) => void> = []
  const timeline = createOverlayTimeline({
    shown: () => shown,
    show: () => {
      calls.push('show')
    },
    hide: () => {
      calls.push('hide')
      return [0, 1].map(() => new Promise<{ finished: boolean }>((resolve) => {
        pending.push(resolve)
      }))
    },
    onExited: () => {
      calls.push('exited')
    },
  })
  /** Resolves the OLDEST unfinished axis with `finished`, then lets the timeline run on. */
  const settle = async (finished: boolean) => {
    pending.shift()?.({ finished })
    for (let turn = 0; turn < 4; turn++)
      await Promise.resolve()
  }
  return {
    calls,
    sync: timeline.sync,
    up: () => {
      shown = true
    },
    down: () => {
      shown = false
    },
    settle,
  }
}

describe('overlay timeline (createOverlayTimeline)', () => {
  test('the first pass with the flag up is the entrance; a pass while it stays up shows again and never hides', () => {
    const h = overlayHarness()
    h.up()
    h.sync()
    h.sync()
    expect(h.calls).toEqual(['show', 'show'])
  })

  test('an exit reports the unmount only once BOTH of its axes finished', async () => {
    const h = overlayHarness()
    h.up()
    h.sync()
    h.down()
    h.sync()
    expect(h.calls).toEqual(['show', 'hide'])
    // The panel's exit is done; the scrim is still fading: the overlay stays mounted.
    await h.settle(true)
    expect(h.calls).toEqual(['show', 'hide'])
    await h.settle(true)
    expect(h.calls).toEqual(['show', 'hide', 'exited'])
  })

  test('a pass over the flag while the exit runs starts no second exit', async () => {
    const h = overlayHarness()
    h.up()
    h.sync()
    h.down()
    h.sync()
    h.sync()
    await h.settle(true)
    h.sync()
    expect(h.calls).toEqual(['show', 'hide'])
  })

  test('a re-show mid-exit owns the overlay: the stale exit never reports, and the next close is a new exit', async () => {
    const h = overlayHarness()
    h.up()
    h.sync()
    h.down()
    h.sync()
    // The exit is in flight (its axes unfinished) when the overlay is shown again.
    h.up()
    h.sync()
    expect(h.calls).toEqual(['show', 'hide', 'show'])
    // The interrupted exit's springs report that something else moved them.
    await h.settle(false)
    await h.settle(false)
    expect(h.calls).toEqual(['show', 'hide', 'show'])
    // Closing again is a new exit, and only that one unmounts.
    h.down()
    h.sync()
    await h.settle(true)
    await h.settle(true)
    expect(h.calls).toEqual([
      'show',
      'hide',
      'show',
      'hide',
      'exited',
    ])
  })

  test('an exit another move interrupted hides AGAIN from where the channels were left, until it finishes', async () => {
    const h = overlayHarness()
    h.up()
    h.sync()
    h.down()
    h.sync()
    // Still closed, but the panel's spring was stopped: the overlay cannot unmount yet.
    await h.settle(false)
    await h.settle(true)
    expect(h.calls).toEqual(['show', 'hide', 'hide'])
    await h.settle(true)
    expect(h.calls).toEqual(['show', 'hide', 'hide'])
    await h.settle(true)
    expect(h.calls).toEqual(['show', 'hide', 'hide', 'exited'])
  })
})

describe('mount latch (createMountLatch)', () => {
  test('starts mounted only when open is initially true', () => {
    const isOpen = signal(false)
    const closed = createMountLatch(() => isOpen())
    expect(closed.mounted()).toBe(false)
    const initiallyOpen = createMountLatch(() => true)
    expect(initiallyOpen.mounted()).toBe(true)
  })

  test('open mounts synchronously; close stays mounted until markExited', () => {
    const isOpen = signal(false)
    const latch = createMountLatch(() => isOpen())
    expect(latch.mounted()).toBe(false)
    isOpen.set(true)
    expect(latch.mounted()).toBe(true)
    isOpen.set(false)
    expect(latch.mounted()).toBe(true)
    latch.markExited()
    expect(latch.mounted()).toBe(false)
  })

  test('markExited while reopened is stale and ignored', () => {
    const isOpen = signal(false)
    const latch = createMountLatch(() => isOpen())
    isOpen.set(true)
    expect(latch.mounted()).toBe(true)
    // A stale exit report while open must not unmount or consume the epoch.
    latch.markExited()
    expect(latch.mounted()).toBe(true)
    isOpen.set(false)
    expect(latch.mounted()).toBe(true)
    latch.markExited()
    expect(latch.mounted()).toBe(false)
  })

  test('repeated open/close cycles retract the overlay after each exit', () => {
    const isOpen = signal(false)
    const latch = createMountLatch(() => isOpen())
    for (let cycle = 0; cycle < 3; cycle++) {
      isOpen.set(true)
      expect(latch.mounted()).toBe(true)
      isOpen.set(false)
      expect(latch.mounted()).toBe(true)
      latch.markExited()
      expect(latch.mounted()).toBe(false)
    }
  })
})

describe('transition presets and directional factories', () => {
  test('the enter/exit, container and skeleton rows are the spec durations', () => {
    // Hub duration rows (easing-and-duration/tokens-specs.md:105,120,133,150).
    expect(TRANSITION_ENTER.duration).toBe(400)
    expect(TRANSITION_EXIT.duration).toBe(200)
    expect(TRANSITION_CONTAINER.duration).toBe(500)
    expect(TRANSITION_CONTAINER.easing).toEqual(EASING_EMPHASIZED)
    expect(SKELETON_PULSE.duration).toBe(1000)

    // androidx MaterialTransitions.kt:159 — the slide is 0.2 × content width.
    expect(SHARED_AXIS_SLIDE_FRACTION).toBe(0.2)
  })

  test('backward mirrors the shared-axis motion and keeps the fade', () => {
    // androidx MaterialTransitions.kt:71-89: backward is the forward motion
    // mirrored along the same axis; opacity stays identical.
    const backward = withDirection(TRANSITION_SHARED_AXIS_X, 'backward')
    const backwardEnter = backward.enter.keyframes as {
      translateX: number[]
      opacity: number[]
    }
    const backwardExit = backward.exit.keyframes as {
      translateX: number[]
      opacity: number[]
    }
    expect(backward.direction).toBe('backward')
    // The mirror negates the axis, which turns the mirrored `0` into `-0`;
    // the sign bit is invisible to a translation, so normalize before the
    // equality (`toEqual` distinguishes `-0` from `0`).
    const translation = (xs: number[]) => xs.map(v => v + 0)
    expect(translation(backwardEnter.translateX)).toEqual([-30, 0])
    expect(translation(backwardExit.translateX)).toEqual([0, 30])
    expect(backwardEnter.opacity).toEqual([0, 1])
  })

  test('lateral slides the measured width with no opacity channel', () => {
    // Hub transition-patterns.md:158-172: lateral slides peers in unison,
    // "does not use a fade or parallax effect", over the measured distance.
    const forward = lateralX('forward', 320)
    const backward = lateralX('backward', 320)
    const translation = (xs: number[]) => xs.map(v => v + 0)
    expect('opacity' in (forward.enter.keyframes as object)).toBe(false)
    expect('opacity' in (forward.exit.keyframes as object)).toBe(false)
    expect(translation((forward.enter.keyframes as { translateX: number[] }).translateX)).toEqual([320, 0])
    expect(translation((backward.enter.keyframes as { translateX: number[] }).translateX)).toEqual([-320, 0])
  })

  test('the shared-axis factory carries its explicit distance into both channels', () => {
    const axis = sharedAxisX('forward', 64)
    expect((axis.enter.keyframes as { translateX: number[] }).translateX).toEqual([64, 0])
  })
})
