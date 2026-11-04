/**
 * Motion transition tests.
 *
 * The page-level tests drive the REAL catalog entry through the app shell and
 * assert state that comes from the library: transition phases/directions
 * recorded by `createPageTransition`/`createPresence`, the container's
 * onLayout-measured source/target frames, and the skeleton → content swap.
 * The pure tests pin the exact spec/token timing rows and the directional
 * keyframe mirroring.
 *
 * Evidence boundary: headless `nsh/test` has no bounds/transform read, so the
 * in-flight transform VALUES (the actual translate/scale numbers each frame)
 * cannot be read mid-animation. The tests observe the real phase sequence,
 * the measured frames that feed the morph, and the keyframe data the engine
 * plays; pixel-level motion is left to a platform screenshot probe.
 */

import { open } from 'nsh/test'
import { describe, expect, test } from 'vitest'
import {
  checkboxMotion,
  containerTransformValues,
  createMotionScheme,
  createThemeSource,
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
import { EASING_EMPHASIZED, layoutAnimationAllowed, noTransitionWhenReduced, springTo, timingTo } from '../../src/foundation/motion'
import { springLayout, springTransition } from '../../src/foundation/style'
import { bezier, spring } from '../../src/foundation/theme/static'
import { bezierFrom, springFrom } from '../../src/foundation/token/read'

/** The baseline layers, light appearance (the shipped static theme). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

/** The baseline layers with the requested system patch laid over them. */
function sysSource(patch: Parameters<typeof extendSys>[1]): ReturnType<typeof createThemeSource> {
  return createThemeSource({
    reference: materialRef,
    system: extendSys(lightSys, patch),
  })
}

/** Opens the catalog's Motion → Transitions page on a manual clock. */
async function openTransitions() {
  const app = await open('./playground/src/App.tsx', {
    width: 700,
    height: 900,
    clock: {},
  })
  await app.press('id:rail-styles')
  await app.press('id:entry-motion-transitions')
  await app.waitFor('id:detail-page')
  return app
}

/**
 * The one caption beginning with `prefix` (demo history/caption lines are
 * unique per pattern).
 */
function caption(app: { texts: () => string[] }, prefix: string): string {
  const line = app.texts().find(text => text.startsWith(prefix))
  expect(line).toBeTruthy()
  return line ?? ''
}

describe('motion transitions', () => {
  test('container transform: measured frames drive the morph, expanded → collapsed', async () => {
    const app = await openTransitions()

    const before = caption(app, 'Frames: source ')
    expect(before).toContain('phase: collapsed')
    const match = /source (\d+)x(\d+) → target (\d+)x(\d+)/.exec(before)
    expect(match).not.toBeNull()
    const sourceWidth = Number(match?.[1])
    const sourceHeight = Number(match?.[2])
    const targetWidth = Number(match?.[3])
    const targetHeight = Number(match?.[4])
    // REAL layout: both frames are positive and the destination is the taller
    // measured surface (the stage is 240; the card is 96).
    expect(sourceWidth).toBeGreaterThan(0)
    expect(targetWidth).toBeGreaterThan(0)
    expect(targetHeight).toBeGreaterThan(sourceHeight)

    await app.press('id:demo-container-transform-trigger')
    await app.waitFor('text:Phase: expanded')
    expect(caption(app, 'Frames: source ')).toContain('phase: expanded')
    const opened = caption(app, 'Container sequence: ')
    expect(opened).toContain('expanding')
    expect(opened).toContain('expanded')

    await app.press('id:demo-container-transform-trigger')
    await app.waitFor('text:Phase: collapsed')
    const closed = caption(app, 'Container sequence: ')
    expect(closed).toContain('collapsing')
    expect(closed.endsWith('collapsed')).toBe(true)
  })

  test('forward and backward: the shared axis reverses direction on back', async () => {
    const app = await openTransitions()

    await app.press('id:demo-forward-open')
    await app.waitFor('text:Page: message · direction: forward · phase: idle')
    const forward = caption(app, 'Forward sequence: ')
    expect(forward).toContain('forward/exiting')
    expect(forward).toContain('forward/entering')
    expect(forward.endsWith('forward/idle')).toBe(true)

    await app.press('id:demo-forward-back')
    await app.waitFor('text:Page: inbox · direction: backward · phase: idle')
    const backward = caption(app, 'Forward sequence: ')
    expect(backward).toContain('backward/exiting')
    expect(backward).toContain('backward/entering')
    expect(backward.endsWith('backward/idle')).toBe(true)
  })

  test('stop during exit: no swap, go() reports cancelled, phase resets', async () => {
    const app = await openTransitions()

    // The demo schedules stop() 50 ms into the exit (the manual clock lands it
    // there deterministically); the counters are the real controller results.
    await app.press('id:demo-forward-cancel-exit')
    await app.waitFor(
      'text:Forward outcome: cancelled · swaps: 0 · attempts: 1 · page: inbox · phase: idle',
    )
    expect(app.shows('text:Message thread')).toBe(false)
    const sequence = caption(app, 'Forward sequence: ')
    expect(sequence).toContain('forward/exiting')
    expect(sequence).not.toContain('forward/entering')
    expect(sequence.endsWith('forward/idle')).toBe(true)
  })

  test('stop during enter: go() is not success and the incoming page is not shown', async () => {
    const app = await openTransitions()

    // The swap already ran (one content change), then stop() lands 50 ms into
    // the entrance; the transition must report cancelled, not completed.
    await app.press('id:demo-forward-cancel-enter')
    await app.waitFor(
      'text:Forward outcome: cancelled · swaps: 1 · attempts: 1 · page: message · phase: idle',
    )
    const sequence = caption(app, 'Forward sequence: ')
    expect(sequence).toContain('forward/exiting')
    expect(sequence).toContain('forward/entering')
    expect(sequence.endsWith('forward/idle')).toBe(true)
  })

  test('stop then a new go(): the new transition completes once and reports success', async () => {
    const app = await openTransitions()

    // First run is cancelled in the exit (swaps stays 0); the retry is a NEW
    // go() that starts from the reset phase and must swap exactly once.
    await app.press('id:demo-forward-cancel-retry')
    await app.waitFor(
      'text:Forward outcome: completed · swaps: 1 · attempts: 2 · page: message · phase: idle',
    )
    expect(caption(app, 'Forward sequence: ')).toContain('forward/entering')
  })

  test('lateral: prev/next slide peers without a fade, direction follows the step', async () => {
    const app = await openTransitions()

    await app.press('id:demo-lateral-next')
    await app.waitFor('text:Page: Albums · direction: forward · phase: idle')
    expect(caption(app, 'Lateral sequence: ')).toContain('forward/entering')

    await app.press('id:demo-lateral-prev')
    await app.waitFor('text:Page: Artists · direction: backward · phase: idle')
    const sequence = caption(app, 'Lateral sequence: ')
    expect(sequence).toContain('backward/exiting')
    expect(sequence).toContain('backward/entering')
  })

  test('enter and exit: the element enters, then exits and unmounts', async () => {
    const app = await openTransitions()

    expect(app.shows('id:demo-enter-exit-element')).toBe(false)
    await app.waitFor('text:Phase: hidden · present: no')

    await app.press('id:demo-enter-exit-trigger')
    await app.waitFor('text:Phase: shown · present: yes')
    expect(app.shows('id:demo-enter-exit-element')).toBe(true)
    const entered = caption(app, 'Enter/exit sequence: ')
    expect(entered).toContain('entering')
    expect(entered).toContain('shown')

    await app.press('id:demo-enter-exit-trigger')
    await app.waitFor('text:Phase: hidden · present: no')
    expect(app.shows('id:demo-enter-exit-element')).toBe(false)
    const exited = caption(app, 'Enter/exit sequence: ')
    expect(exited).toContain('exiting')
    expect(exited.endsWith('hidden')).toBe(true)
  })

  test('skeleton loaders: placeholders stand in while loading and swap to content', async () => {
    const app = await openTransitions()

    expect(app.shows('id:demo-skeleton-content')).toBe(true)
    expect(app.shows('id:demo-skeleton-placeholders')).toBe(false)

    await app.press('id:demo-skeleton-start')
    expect(app.shows('id:demo-skeleton-placeholders')).toBe(true)
    expect(app.shows('id:demo-skeleton-row-0')).toBe(true)
    expect(app.shows('id:demo-skeleton-content')).toBe(false)

    await app.press('id:demo-skeleton-finish')
    expect(app.shows('id:demo-skeleton-placeholders')).toBe(false)
    expect(app.shows('id:demo-skeleton-content')).toBe(true)
    expect(caption(app, 'Skeleton sequence: ')).toBe('Skeleton sequence: skeleton → loaded')
  })

  test('timing pins: spec durations/easings and directional keyframes', () => {
    // Hub duration rows (easing-and-duration/tokens-specs.md:105,120,133,150)
    expect(TRANSITION_ENTER.duration).toBe(400)
    expect(TRANSITION_EXIT.duration).toBe(200)
    expect(TRANSITION_CONTAINER.duration).toBe(500)
    expect(TRANSITION_CONTAINER.easing).toEqual(EASING_EMPHASIZED)
    expect(SKELETON_PULSE.duration).toBe(1000)

    // androidx MaterialTransitions.kt:159 — the slide is 0.2 × content width.
    expect(SHARED_AXIS_SLIDE_FRACTION).toBe(0.2)

    // Backward is the forward motion mirrored along the same axis; opacity
    // stays identical (androidx MaterialTransitions.kt:71-89).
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
    // equality (Vitest's `toEqual` distinguishes `-0` from `0`).
    const translation = (xs: number[]) => xs.map(v => v + 0)
    expect(translation(backwardEnter.translateX)).toEqual([-30, 0])
    expect(translation(backwardExit.translateX)).toEqual([0, 30])
    expect(backwardEnter.opacity).toEqual([0, 1])

    // Lateral is deliberately fade-free: no opacity channel at all, and the
    // measured distance is the whole pane (hub transition-patterns.md:158-172).
    const lateralForward = lateralX('forward', 320)
    const lateralBackward = lateralX('backward', 320)
    expect('opacity' in (lateralForward.enter.keyframes as object)).toBe(false)
    expect('opacity' in (lateralForward.exit.keyframes as object)).toBe(false)
    expect(translation((lateralForward.enter.keyframes as { translateX: number[] }).translateX)).toEqual([320, 0])
    expect(translation((lateralBackward.enter.keyframes as { translateX: number[] }).translateX)).toEqual([-320, 0])

    // The factory's explicit distance reaches both directions' channels.
    const axis = sharedAxisX('forward', 64)
    expect((axis.enter.keyframes as { translateX: number[] }).translateX).toEqual([64, 0])
  })

  test('container mapping: target rect is drawn onto the measured source rect', () => {
    // Target 300×200 at (0,0), source 100×50 at (0,0). The target center
    // (150,100) maps onto the source center (50,25); the scales are
    // source/target per axis — exactly the transform ContainerTransform
    // applies to the target surface.
    const values = containerTransformValues(
      {
        origin: { x: 0, y: 0 },
        size: { width: 100, height: 50 },
      },
      {
        origin: { x: 0, y: 0 },
        size: { width: 300, height: 200 },
      },
    )
    expect(values.translateX).toBe(-100)
    expect(values.translateY).toBe(-75)
    expect(Math.abs(values.scaleX - 1 / 3) < 1e-9).toBe(true)
    expect(Math.abs(values.scaleY - 0.25) < 1e-9).toBe(true)

    const offset = containerTransformValues(
      {
        origin: { x: 10, y: 20 },
        size: { width: 100, height: 50 },
      },
      {
        origin: { x: 100, y: 200 },
        size: { width: 200, height: 100 },
      },
    )
    // center source (60,45) → center target (200,250): translate (-140,-205)
    expect(offset.translateX).toBe(-140)
    expect(offset.translateY).toBe(-205)
  })

  test('presence starts hidden and reports its phase from the controller', async () => {
    const app = await openTransitions()
    // The demo's controller starts hidden; this is the library default, not
    // demo-local styling.
    await app.waitFor('text:Phase: hidden · present: no')
  })
})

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
    const app = await open('./packages/native-shell-material/tests/fixtures/spring-fade-scope.tsx', { clock: {} })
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
 * (the fixture-level coverage lives in tests/library-reduced-motion.spec.tsx).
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
        return Promise.resolve(springResult)
      },
      timing(to: number) {
        calls.timing.push(to)
        return Promise.resolve(timingResult)
      },
    },
  }
}

describe('reduced motion policy', () => {
  test('springTo lands at its end at once when reduced', async () => {
    const { calls, target } = motionTarget()
    expect(await springTo(target, 4, SPRING_FAST_SPATIAL, true)).toBe(true)
    expect(calls.set).toEqual([4])
    expect(calls.spring).toEqual([])
  })

  test('springTo runs the spring when motion is allowed', async () => {
    const { calls, target } = motionTarget()
    expect(await springTo(target, 4, SPRING_FAST_SPATIAL, false)).toBe(true)
    expect(calls.spring).toEqual([4])
    expect(calls.set).toEqual([])
  })

  test('springTo reports a stopped spring, so an exit cannot unmount early', async () => {
    const { target } = motionTarget(false)
    expect(await springTo(target, 4, SPRING_FAST_SPATIAL, false)).toBe(false)
  })

  test('timingTo mirrors springTo: a reduced entrance/exit resolves at once', async () => {
    const { calls, target } = motionTarget()
    expect(await timingTo(target, 0, { duration: 200 }, true)).toBe(true)
    expect(calls.set).toEqual([0])
    expect(calls.timing).toEqual([])
    expect(await timingTo(target, 1, { duration: 200 }, false)).toBe(true)
    expect(calls.timing).toEqual([1])
    expect(await timingTo(target, 2, { duration: 200 }, false)).toBe(true)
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
