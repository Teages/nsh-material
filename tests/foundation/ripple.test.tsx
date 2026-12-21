/**
 * The ripple's surfaces a host can see: the ink layer's lifetime — the element
 * `ink` returns is there from the first press until the exit fade ends, a press
 * during that fade restarts it rather than adding a second one, and
 * `wrapOnPress` starts it for an activation that has no press down.
 *
 * Evidence boundary: the layer's PAINT (its origin, measured size, the wave,
 * the flat stand-in a platform without shader views draws) has no headless
 * read: the element the harness hands back is opaque, so a test sees only
 * whether there is one. `shadersAvailable()` is `true` headless and cannot be
 * driven false, and `platform.os` is fixed (`ios`) outside an app, so neither
 * the flat stand-in nor the Android no-op on `onTouchStart` can be reached
 * here; both stay with `tools/screenshots/`. A pulse is read by its layer and by the
 * lifetime that pulse gives it; "from the center" is not readable at all. The
 * mounted press paths belong to the button and checkbox suites. The pointer
 * rule itself (a press without a pointer has no point) is `press.test.tsx`'s.
 */

import type { PressEvent } from 'nsh'
import { expect, test } from 'nsh/test'
import { createRipple } from '../../src/foundation/ripple'

/** A press as the engine hands it: the view's point and the root's. */
function pressAt(position: [number, number], pagePosition: [number, number]): PressEvent {
  return {
    position: { x: position[0], y: position[1] },
    pagePosition: { x: pagePosition[0], y: pagePosition[1] },
    modifiers: {
      control: false,
      alt: false,
      shift: false,
      platform: false,
      altGraph: false,
    },
    clickCount: 1,
  }
}

/** The pressed layer a host paints its ink with. */
const LAYER = { color: '#6750a4', opacity: 0.1 }

/**
 * Sleeps past one tap's wave: the enter window (450 ms) and the exit fade
 * (375 ms, AOSP RippleAnimationSession).
 */
function pastTap(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 900))
}

test('ink: the layer is there for one press and gone once its fade ends', async () => {
  const ripple = createRipple()
  expect(ripple.ink(LAYER)).toBeNull()
  ripple.touchProps.onPressDown(pressAt([10, 20], [110, 220]))
  expect(ripple.ink(LAYER)).toBeTruthy()
  ripple.touchProps.onPressUp()
  // The fade still plays after the release, then the host holds no frame.
  await pastTap()
  expect(ripple.ink(LAYER)).toBeNull()
  // The next press mounts its layer again.
  ripple.touchProps.onPressDown(pressAt([10, 20], [110, 220]))
  expect(ripple.ink(LAYER)).toBeTruthy()
})

test('ink: a press during the exit restarts the layer, the older fade leaves it alone', async () => {
  const ripple = createRipple()
  ripple.touchProps.onPressDown(pressAt([10, 20], [110, 220]))
  ripple.touchProps.onPressUp()
  // Mid-fade: the first tap's enter window has passed, its fade has not.
  await new Promise(resolve => setTimeout(resolve, 500))
  expect(ripple.ink(LAYER)).toBeTruthy()
  ripple.touchProps.onPressDown(pressAt([30, 40], [130, 240]))
  expect(ripple.ink(LAYER)).toBeTruthy()
  // Past the first tap's own deadline with the finger still down: a fade that
  // belonged to the older press would have taken the layer away here.
  await new Promise(resolve => setTimeout(resolve, 500))
  expect(ripple.ink(LAYER)).toBeTruthy()
  ripple.touchProps.onPressUp()
  await pastTap()
  expect(ripple.ink(LAYER)).toBeNull()
})

test('ink: a pointer press is what ends the layer, its own onPress does not restart it', async () => {
  const ripple = createRipple()
  const calls: string[] = []
  const onPress = ripple.wrapOnPress(() => calls.push('activate'))
  ripple.touchProps.onPressDown(pressAt([10, 20], [110, 220]))
  ripple.touchProps.onPressUp()
  // Mid-fade, the row's own activation arrives carrying the pointer of the
  // press that already started this ink.
  await new Promise(resolve => setTimeout(resolve, 300))
  onPress(pressAt([10, 20], [110, 220]))
  expect(calls).toEqual(['activate'])
  // The press down's deadline still ends it: a pulse started here would keep
  // the layer for another tap (past 1100 ms).
  await new Promise(resolve => setTimeout(resolve, 600))
  expect(ripple.ink(LAYER)).toBeNull()
})

test('ink: a press down a scroll cancels leaves the next pointerless activation its pulse', async () => {
  const ripple = createRipple()
  const calls: string[] = []
  const onPress = ripple.wrapOnPress(() => calls.push('activate'))
  // A touch that started a press the platform then cancelled (a scroll took
  // it): press down and press up, no activation.
  ripple.touchProps.onPressDown(pressAt([10, 20], [110, 220]))
  ripple.touchProps.onPressUp()
  await new Promise(resolve => setTimeout(resolve, 300))
  // A keyboard or TalkBack activation during the fade still pulses, which
  // carries the layer past the cancelled press's own deadline (825 ms).
  onPress(pressAt([0, 0], [0, 0]))
  expect(calls).toEqual(['activate'])
  await new Promise(resolve => setTimeout(resolve, 550))
  expect(ripple.ink(LAYER)).toBeTruthy()
  await pastTap()
  expect(ripple.ink(LAYER)).toBeNull()
})

test('wrapOnPress: the web\'s pointerless press down is the pulse, its onPress adds none', async () => {
  const ripple = createRipple()
  const calls: string[] = []
  const onPress = ripple.wrapOnPress(() => calls.push('activate'))
  // The web presses a focused control through `pressIn`, which reports a
  // pointerless press down: that is where the center pulse starts.
  ripple.touchProps.onPressDown(pressAt([0, 0], [0, 0]))
  expect(ripple.ink(LAYER)).toBeTruthy()
  ripple.touchProps.onPressUp()
  await new Promise(resolve => setTimeout(resolve, 300))
  onPress(pressAt([0, 0], [0, 0]))
  expect(calls).toEqual(['activate'])
  // A second pulse here would keep the layer past 1100 ms.
  await new Promise(resolve => setTimeout(resolve, 600))
  expect(ripple.ink(LAYER)).toBeNull()
})

test('wrapOnPress: a press down matches one activation, the next one pulses', async () => {
  const ripple = createRipple()
  const calls: string[] = []
  const onPress = ripple.wrapOnPress(() => calls.push('activate'))
  ripple.touchProps.onPressDown(pressAt([10, 20], [110, 220]))
  ripple.touchProps.onPressUp()
  onPress(pressAt([10, 20], [110, 220]))
  // The press down has had the activation it started the ink for. A second
  // pointer-bearing activation during the same fade is one of its own.
  await new Promise(resolve => setTimeout(resolve, 300))
  onPress(pressAt([10, 20], [110, 220]))
  expect(calls).toEqual(['activate', 'activate'])
  // Past the first press's deadline (825 ms) with the second pulse still
  // running: matched to the spent press down, the layer would be gone here.
  await new Promise(resolve => setTimeout(resolve, 550))
  expect(ripple.ink(LAYER)).toBeTruthy()
  await pastTap()
  expect(ripple.ink(LAYER)).toBeNull()
})

test('wrapOnPress: a press with a pointer and no press down before it pulses', async () => {
  const ripple = createRipple()
  const calls: string[] = []
  const onPress = ripple.wrapOnPress(() => calls.push('activate'))
  expect(ripple.ink(LAYER)).toBeNull()
  // A backend that only reports the press (no press down came before it),
  // with a pointer on it: nothing started this ink, so the activation does.
  onPress(pressAt([10, 20], [110, 220]))
  expect(calls).toEqual(['activate'])
  expect(ripple.ink(LAYER)).toBeTruthy()
  await pastTap()
  expect(ripple.ink(LAYER)).toBeNull()
})

test('wrapOnPress: an activation with no press down pulses the ink and always activates', async () => {
  const ripple = createRipple()
  const calls: string[] = []
  const onPress = ripple.wrapOnPress(() => calls.push('activate'))
  expect(ripple.ink(LAYER)).toBeNull()
  // Android's keyboard and TalkBack press through `performClick`: only
  // `onPress`, with the engine's pointerless event.
  onPress(pressAt([0, 0], [0, 0]))
  expect(calls).toEqual(['activate'])
  expect(ripple.ink(LAYER)).toBeTruthy()
  // The pulse is a tap's: the enter window, then the fade, then nothing.
  await pastTap()
  expect(ripple.ink(LAYER)).toBeNull()
})
