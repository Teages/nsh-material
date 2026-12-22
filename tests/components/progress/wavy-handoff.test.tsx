/**
 * Wavy progress handoff: the pure state machine / frame math and the mounted
 * wavy linear / wavy ring transitions (including non-finite progress values).
 *
 * The handoff itself is a state transition, not a token/geometry question:
 * these tests pin the resolved progress policy (undefined and non-finite are
 * indeterminate), the handoff state machine, the linear/circular interpolation
 * frames and the announced busy/value state across mounted transitions. The
 * painted pixels stay `tools/screenshots/`'s.
 */

import { expect, open, test } from 'nsh/test'
import {
  circularForwardRotation,
  circularHandoffDurationMs,
  circularHandoffFrame,
  initialWavyHandoff,
  linearHandoffFrame,
  nextWavyHandoff,
  resolveWavyProgress,
  wavyAccessibilityState,
  wavyAccessibilityValue,
  wavyHandoffCycleAction,
  wavyHandoffGoal,
} from '../../../src/components/progress'

function closeTo(actual: number, expected: number, eps = 1e-9): boolean {
  return Math.abs(actual - expected) <= eps
}

test('resolveWavyProgress: undefined and non-finite values are indeterminate; finite values clamp to 0..1', () => {
  expect(resolveWavyProgress(undefined)).toBe(null)
  expect(resolveWavyProgress(Number.NaN)).toBe(null)
  expect(resolveWavyProgress(Number.POSITIVE_INFINITY)).toBe(null)
  expect(resolveWavyProgress(Number.NEGATIVE_INFINITY)).toBe(null)
  expect(resolveWavyProgress(-0.5)).toBe(0)
  expect(resolveWavyProgress(0)).toBe(0)
  expect(resolveWavyProgress(0.42)).toBe(0.42)
  expect(resolveWavyProgress(1)).toBe(1)
  expect(resolveWavyProgress(1.5)).toBe(1)
})

test('handoff state machine: indeterminate ↔ finite transitions, retargeting, and settled value changes', () => {
  const indeterminate = initialWavyHandoff(null)
  expect(indeterminate).toEqual({ phase: 'indeterminate', target: null, from: 0 })
  expect(wavyHandoffGoal(indeterminate)).toBe(0)
  expect(nextWavyHandoff(indeterminate, null)).toBe(indeterminate)

  const settled = initialWavyHandoff(0.4)
  expect(settled).toEqual({ phase: 'determinate', target: 0.4, from: 0.4 })
  expect(wavyHandoffGoal(settled)).toBe(1)

  // indeterminate → finite starts a handoff toward the clamped target.
  const entering = nextWavyHandoff(indeterminate, 0.4)
  expect(entering).toEqual({ phase: 'handoff-to-determinate', target: 0.4, from: 0 })
  expect(wavyHandoffGoal(entering)).toBe(1)
  expect(nextWavyHandoff(entering, 0.4)).toBe(entering)

  // A finite retarget mid-handoff keeps the same transition phase.
  const retargeted = nextWavyHandoff(entering, 0.75)
  expect(retargeted).toEqual({ phase: 'handoff-to-determinate', target: 0.75, from: 0 })
  expect(wavyHandoffGoal(retargeted)).toBe(1)

  // A finite value change while settled is a settled update (no handoff).
  const updated = nextWavyHandoff(settled, 0.7)
  expect(updated).toEqual({ phase: 'determinate', target: 0.7, from: 0.7 })
  expect(wavyHandoffGoal(updated)).toBe(1)
  expect(nextWavyHandoff(settled, 0.4)).toBe(settled)

  // Leaving determinate remembers the value it departs from.
  const leaving = nextWavyHandoff(retargeted, null)
  expect(leaving).toEqual({ phase: 'handoff-to-indeterminate', target: null, from: 0.75 })
  expect(wavyHandoffGoal(leaving)).toBe(0)
  expect(nextWavyHandoff(leaving, null)).toBe(leaving)

  const leavingSettled = nextWavyHandoff(updated, null)
  expect(leavingSettled).toEqual({ phase: 'handoff-to-indeterminate', target: null, from: 0.7 })

  // Reversing mid-handoff heads back to determinate from the current phase.
  const reversing = nextWavyHandoff(leaving, 0.4)
  expect(reversing).toEqual({ phase: 'handoff-to-determinate', target: 0.4, from: 0.75 })
})

test('handoff accessibility: indeterminate is busy with no numeric value; determinate speaks clamped 0..100%', () => {
  expect(wavyAccessibilityValue(null)).toBeUndefined()
  expect(wavyAccessibilityState(null)).toEqual({ busy: true })
  expect(wavyAccessibilityValue(0)).toEqual({ min: 0, max: 100, now: 0 })
  expect(wavyAccessibilityValue(0.4)).toEqual({ min: 0, max: 100, now: 40 })
  expect(wavyAccessibilityValue(0.755)).toEqual({ min: 0, max: 100, now: 76 })
  expect(wavyAccessibilityValue(1)).toEqual({ min: 0, max: 100, now: 100 })
  expect(wavyAccessibilityValue(1.5)).toEqual({ min: 0, max: 100, now: 100 })
  expect(wavyAccessibilityState(0.4)).toBeUndefined()
})

test('linearHandoffFrame: indeterminate spans blend into [0, target] over the handoff fraction', () => {
  const base = {
    target: 0.4,
    tail1: 0.1,
    head1: 0.35,
    tail2: 0.5,
    head2: 0.8,
    amplitudeScale: 0.6,
    indeterminateWavelength: 20,
    determinateWavelength: 40,
  }
  const start = linearHandoffFrame({ ...base, fraction: 0 })
  expect(start).toEqual({
    tail1: 0.1,
    head1: 0.35,
    tail2: 0.5,
    head2: 0.8,
    secondLine: 1,
    amplitude: 1,
    wavelength: 20,
    fraction: 0,
    done: false,
  })

  const half = linearHandoffFrame({ ...base, fraction: 0.5 })
  expect(closeTo(half.tail1, 0.05)).toBe(true)
  expect(closeTo(half.head1, 0.375)).toBe(true)
  expect(closeTo(half.tail2, 0.45)).toBe(true)
  expect(closeTo(half.head2, 0.6)).toBe(true)
  expect(closeTo(half.secondLine, 0.5)).toBe(true)
  expect(closeTo(half.amplitude, 0.8)).toBe(true)
  expect(closeTo(half.wavelength, 30)).toBe(true)
  expect(half.done).toBe(false)

  const end = linearHandoffFrame({ ...base, fraction: 1 })
  expect(end.tail1).toBe(0)
  expect(end.head1).toBe(0.4)
  expect(end.tail2).toBe(0.4)
  expect(end.head2).toBe(0.4)
  expect(end.secondLine).toBe(0)
  expect(closeTo(end.amplitude, 0.6)).toBe(true)
  expect(end.wavelength).toBe(40)
  expect(end.fraction).toBe(1)
  expect(end.done).toBe(true)

  // Clamps: fraction outside [0, 1] and target outside [0, 1].
  expect(linearHandoffFrame({ ...base, fraction: 2 }).done).toBe(true)
  expect(linearHandoffFrame({ ...base, fraction: -1 }).tail1).toBe(0.1)
  const clampedTarget = linearHandoffFrame({ ...base, target: 1.5, fraction: 1 })
  expect(clampedTarget.head1).toBe(1)
  expect(clampedTarget.tail2).toBe(1)
})

test('circularHandoffFrame: rotation runs forward to 12 o\'clock while sweep blends to the target arc', () => {
  const base = {
    startSweepDeg: 180,
    target: 0.4,
    amplitudeScale: 0.6,
  }
  const start = circularHandoffFrame({ ...base, startAngleDeg: 360, fraction: 0 })
  expect(closeTo(start.rotationDeg, 90)).toBe(true)
  expect(closeTo(start.startAngleDeg, 360)).toBe(true)
  expect(closeTo(start.sweepDeg, 180)).toBe(true)
  expect(closeTo(start.amplitude, 1)).toBe(true)
  expect(start.done).toBe(false)

  const half = circularHandoffFrame({ ...base, startAngleDeg: 360, fraction: 0.5 })
  expect(closeTo(half.rotationDeg, 225)).toBe(true)
  expect(closeTo(half.startAngleDeg, 495)).toBe(true)
  expect(closeTo(half.sweepDeg, 162)).toBe(true)
  expect(closeTo(half.amplitude, 0.8)).toBe(true)
  expect(half.done).toBe(false)

  const end = circularHandoffFrame({ ...base, startAngleDeg: 360, fraction: 1 })
  expect(closeTo(end.rotationDeg, 0)).toBe(true)
  expect(closeTo(end.startAngleDeg, 270)).toBe(true)
  expect(closeTo(end.sweepDeg, 144)).toBe(true)
  expect(closeTo(end.amplitude, 0.6)).toBe(true)
  expect(end.done).toBe(true)

  // 0° rotation is treated as a full turn so the forward path lands at 12 o'clock.
  const atBase = circularHandoffFrame({ ...base, startAngleDeg: 270, fraction: 0.5 })
  expect(closeTo(atBase.rotationDeg, 0)).toBe(true)
  expect(closeTo(atBase.startAngleDeg, 270)).toBe(true)

  // Out-of-range sweeps/targets clamp.
  const clamped = circularHandoffFrame({
    ...base,
    startAngleDeg: 360,
    startSweepDeg: 500,
    target: 1.5,
    fraction: 1,
  })
  expect(closeTo(clamped.sweepDeg, 360)).toBe(true)
})

test('wavyHandoffCycleAction: freeze on determinate handoff, restart from settled determinate, finish-then-restart on mid-flight reversal', () => {
  expect(wavyHandoffCycleAction('indeterminate', 'handoff-to-determinate')).toBe('freeze')
  expect(wavyHandoffCycleAction('handoff-to-indeterminate', 'handoff-to-determinate')).toBe('freeze')
  expect(wavyHandoffCycleAction('handoff-to-determinate', 'handoff-to-determinate')).toBe('none')
  expect(wavyHandoffCycleAction('handoff-to-determinate', 'determinate')).toBe('none')
  expect(wavyHandoffCycleAction('determinate', 'handoff-to-indeterminate')).toBe('restart')
  expect(wavyHandoffCycleAction('handoff-to-determinate', 'handoff-to-indeterminate')).toBe('finish-then-restart')
  expect(wavyHandoffCycleAction('handoff-to-indeterminate', 'handoff-to-indeterminate')).toBe('none')
  expect(wavyHandoffCycleAction('handoff-to-indeterminate', 'indeterminate')).toBe('none')
})

test('linearHandoffFrame: a frozen snapshot stays monotonic across the 1,750 ms cycle boundary', () => {
  // The indeterminate loop wraps 1 → 0 at 1,750 ms. A handoff started at
  // 1,600 ms must read the snapshot taken at handoff start, not the live
  // loop, or its spans would jump across the boundary.
  const snapshot = {
    tail1: 0.8,
    head1: 0.98,
    tail2: 0.55,
    head2: 0.94,
  }
  const base = {
    ...snapshot,
    target: 0.4,
    amplitudeScale: 1,
    indeterminateWavelength: 20,
    determinateWavelength: 40,
  }
  const startMs = 1600
  const durationMs = 500
  const frames = Array.from({ length: 33 }, (_, i) => {
    const timeMs = startMs + (durationMs * i) / 32
    return {
      timeMs,
      frame: linearHandoffFrame({ ...base, fraction: (timeMs - startMs) / durationMs }),
    }
  })
  for (let i = 1; i < frames.length; i++) {
    const prev = frames[i - 1].frame
    const next = frames[i].frame
    // Every span glides monotonically toward the target with no wrap step.
    expect(next.tail1).toBeLessThanOrEqual(prev.tail1)
    expect(next.head1).toBeLessThanOrEqual(prev.head1)
    expect(next.tail2).toBeLessThanOrEqual(prev.tail2)
    expect(next.head2).toBeLessThanOrEqual(prev.head2)
    expect(prev.head1 - next.head1).toBeLessThan(0.03)
    expect(prev.tail2 - next.tail2).toBeLessThan(0.02)
  }
  // Proof the boundary is crossed: the live loop wraps to 0 at 1,750 ms and
  // would jump; the snapshot keeps the frame on its monotonic path.
  const beforeBoundary = linearHandoffFrame({
    ...base,
    fraction: (1740 - startMs) / durationMs,
  })
  const wrappedLive = linearHandoffFrame({
    ...base,
    tail1: 0,
    head1: 0,
    tail2: 0,
    head2: 0,
    fraction: (1760 - startMs) / durationMs,
  })
  const frozenAfterBoundary = linearHandoffFrame({
    ...base,
    fraction: (1760 - startMs) / durationMs,
  })
  expect(Math.abs(wrappedLive.head1 - beforeBoundary.head1)).toBeGreaterThan(0.5)
  expect(Math.abs(frozenAfterBoundary.head1 - beforeBoundary.head1)).toBeLessThan(0.05)
})

test('circularForwardRotation: 350° sweeps forward through 360°/0° without a 180° jump', () => {
  expect(closeTo(circularForwardRotation(350, 0), 350)).toBe(true)
  expect(closeTo(circularForwardRotation(350, 0.25), 352.5)).toBe(true)
  expect(closeTo(circularForwardRotation(350, 0.5), 355)).toBe(true)
  expect(closeTo(circularForwardRotation(350, 0.75), 357.5)).toBe(true)
  expect(closeTo(circularForwardRotation(350, 1), 360)).toBe(true)

  const base = {
    startAngleDeg: 270 + 350,
    startSweepDeg: 180,
    target: 0.4,
    amplitudeScale: 1,
  }
  const mid = circularHandoffFrame({ ...base, fraction: 0.5 })
  // The old live-rotation renderer jumped 180° → 0° at fraction 0.5.
  expect(closeTo(mid.rotationDeg, 355)).toBe(true)
  let prev = circularHandoffFrame({ ...base, fraction: 0 }).rotationDeg
  for (let i = 1; i <= 100; i++) {
    const cur = circularHandoffFrame({ ...base, fraction: i / 100 }).rotationDeg
    const delta = ((cur - prev + 540) % 360) - 180
    // Forward progress only, one degree per 1% step at most (crossing 360° is
    // a +0.1° wrapped delta, never a 180° jump back through 0°).
    expect(delta).toBeGreaterThanOrEqual(-1e-9)
    expect(delta).toBeLessThan(1.5)
    prev = cur
  }
})

test('circularHandoffDurationMs: interpolates medium2..long4 by the remaining rotation to 12 o\'clock', () => {
  // startAngle 270 = rotation 0 (treated as a full turn) → no wait → min.
  expect(circularHandoffDurationMs(270, 300, 600)).toBe(300)
  expect(circularHandoffDurationMs(360, 300, 600)).toBe(525)
  expect(circularHandoffDurationMs(450, 300, 600)).toBe(450)
  expect(circularHandoffDurationMs(540, 300, 600)).toBe(375)
  // Angles wrap; equivalent rotations give the same duration.
  expect(circularHandoffDurationMs(360, 300, 600)).toBe(circularHandoffDurationMs(720, 300, 600))
  expect(closeTo(circularHandoffDurationMs(620, 300, 600), 300 + 300 * (10 / 360))).toBe(true)
  expect(closeTo(circularHandoffDurationMs(100, 300, 600), 300 + 300 * (170 / 360))).toBe(true)
})

test('mounted wavy linear: undefined/NaN/Infinity are busy; finite handoff reports determinate on one progressbar', async () => {
  const app = await open('../../fixtures/progress-handoff.tsx', { clock: {} })
  expect(app.count('role:progressbar')).toBe(2)
  expect(app.accessibility('id:wavy-linear')?.busy).toBe(true)

  await app.press('id:step-wavy-linear')
  await app.waitFor('text:linear: 0.4')
  expect(app.accessibility('id:wavy-linear')?.busy).toBe(false)
  await app.clock!.runFor(700)
  expect(app.accessibility('id:wavy-linear')?.busy).toBe(false)

  await app.press('id:step-wavy-linear')
  await app.waitFor('text:linear: NaN')
  expect(app.accessibility('id:wavy-linear')?.busy).toBe(true)

  await app.press('id:step-wavy-linear')
  await app.waitFor('text:linear: 0.75')
  expect(app.accessibility('id:wavy-linear')?.busy).toBe(false)

  await app.press('id:step-wavy-linear')
  await app.waitFor('text:linear: Infinity')
  expect(app.accessibility('id:wavy-linear')?.busy).toBe(true)

  await app.press('id:step-wavy-linear')
  await app.waitFor('text:linear: 0.25')
  expect(app.accessibility('id:wavy-linear')?.busy).toBe(false)
  expect(app.accessibility('id:wavy-linear')?.role).toBe('progressbar')
  expect(app.count('role:progressbar')).toBe(2)
})

test('mounted wavy linear: a handoff started at the 1,750 ms cycle boundary still settles on the same progressbar', async () => {
  const app = await open('../../fixtures/progress-handoff.tsx', { clock: {} })
  expect(app.accessibility('id:wavy-linear')?.busy).toBe(true)
  await app.clock!.runFor(1700)
  await app.press('id:step-wavy-linear')
  await app.waitFor('text:linear: 0.4')
  expect(app.accessibility('id:wavy-linear')?.busy).toBe(false)
  await app.clock!.runFor(800)
  expect(app.accessibility('id:wavy-linear')?.busy).toBe(false)
  await app.press('id:step-wavy-linear')
  await app.waitFor('text:linear: NaN')
  expect(app.accessibility('id:wavy-linear')?.busy).toBe(true)
  await app.clock!.runFor(800)
  expect(app.accessibility('id:wavy-linear')?.busy).toBe(true)
})

test('mounted wavy ring: indeterminate → value, non-finite → indeterminate, determinate resumes on the same progressbar', async () => {
  const app = await open('../../fixtures/progress-handoff.tsx', { clock: {} })
  expect(app.accessibility('id:circular-wavy')?.busy).toBe(true)

  await app.press('id:step-circular-wavy')
  await app.waitFor('text:circular: 0.4')
  expect(app.accessibility('id:circular-wavy')?.busy).toBe(false)
  await app.clock!.runFor(700)

  await app.press('id:step-circular-wavy')
  await app.waitFor('text:circular: NaN')
  expect(app.accessibility('id:circular-wavy')?.busy).toBe(true)

  await app.press('id:step-circular-wavy')
  await app.waitFor('text:circular: undefined')
  expect(app.accessibility('id:circular-wavy')?.busy).toBe(true)

  await app.press('id:step-circular-wavy')
  await app.waitFor('text:circular: Infinity')
  expect(app.accessibility('id:circular-wavy')?.busy).toBe(true)

  await app.press('id:step-circular-wavy')
  await app.waitFor('text:circular: -Infinity')
  expect(app.accessibility('id:circular-wavy')?.busy).toBe(true)

  await app.press('id:step-circular-wavy')
  await app.waitFor('text:circular: 0.4 again')
  expect(app.accessibility('id:circular-wavy')?.busy).toBe(false)
  expect(app.count('role:progressbar')).toBe(2)
})

test('mounted reduced motion: both wavy forms settle immediately across the handoff', async () => {
  const app = await open('../../fixtures/progress-handoff.tsx', {
    clock: {},
    reducedMotion: true,
  })
  expect(app.accessibility('id:wavy-linear')?.busy).toBe(true)
  await app.press('id:step-wavy-linear')
  await app.waitFor('text:linear: 0.4')
  expect(app.accessibility('id:wavy-linear')?.busy).toBe(false)

  expect(app.accessibility('id:circular-wavy')?.busy).toBe(true)
  await app.press('id:step-circular-wavy')
  await app.waitFor('text:circular: 0.4')
  expect(app.accessibility('id:circular-wavy')?.busy).toBe(false)

  // And back to indeterminate snaps without a running handoff.
  await app.press('id:step-circular-wavy')
  await app.waitFor('text:circular: NaN')
  expect(app.accessibility('id:circular-wavy')?.busy).toBe(true)
})
