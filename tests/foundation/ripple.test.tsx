/**
 * The ripple's two pure surfaces, without a mounted host: the native Android
 * ripple's prop for a pressed layer, and the press point's move into the ink's
 * frame. The ink's own painting (origin, measured size, the wave) has no
 * headless read — it stays with `screenshots/` — and the mounted
 * press paths belong to the button and checkbox suites. The pointer rule
 * itself (a press without a pointer has no point) is `press.test.tsx`'s.
 */

import type { GestureResponderEvent, PressEvent } from 'nsh'
import { expect, test } from 'nsh/test'
import { createRipple } from '../../src/foundation/ripple'

/** A touch as the engine hands it: the local point, the page point, the event it is. */
function touch(locationX: number, locationY: number): GestureResponderEvent {
  const base: Omit<GestureResponderEvent, 'nativeEvent'> = {
    identifier: 1,
    locationX,
    locationY,
    pageX: 100 + locationX,
    pageY: 200 + locationY,
    target: 7,
    timestamp: 0,
    pointerType: 'touch',
    pressure: 0.5,
    tiltX: 0,
    tiltY: 0,
    touches: [],
    changedTouches: [],
    eraser: false,
    barrel: false,
    coalesced: [],
    modifiers: {
      control: false,
      alt: false,
      shift: false,
      platform: false,
      altGraph: false,
    },
    stopPropagation: () => {},
  }
  // The engine's event is its own `nativeEvent`.
  return { ...base, nativeEvent: base as GestureResponderEvent }
}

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

test('android: the pressed layer at its own opacity, over the host content', () => {
  const ripple = createRipple()
  // 0.1 × 255 = 25.5 → 26 = 0x1a.
  expect(ripple.android({ color: '#6750a4', opacity: 0.1 }))
    .toEqual({
      ripple: { color: '#6750a41a', foreground: true },
    })
  // 0.38 × 255 = 96.9 → 97 = 0x61.
  expect(ripple.android({ color: '#6750a4', opacity: 0.38 }).ripple.color).toBe('#6750a461')
})

test('inFrame: the local point moves into the ink frame, the page point does not', () => {
  const ripple = createRipple()
  // What the ripple's own handlers receive — the frame's sink.
  const touches: GestureResponderEvent[] = []
  const presses: PressEvent[] = []
  ripple.touchProps.onTouchStart = e => touches.push(e)
  ripple.touchProps.onPressDown = e => presses.push(e)
  const framed = ripple.inFrame(() => ({ x: 4, y: 6 }))

  framed.onTouchStart(touch(10, 20))
  expect(touches[0]).toMatchObject({ locationX: 6, locationY: 14 })
  // The touch stays the host's own event: only the local point moved.
  expect(touches[0].pageX).toBe(110)

  framed.onPressDown(pressAt([10, 20], [110, 220]))
  expect(presses[0]).toMatchObject({
    position: { x: 6, y: 14 },
    pagePosition: { x: 110, y: 220 },
  })
})

test('inFrame: no inset passes the event through as it is', () => {
  const ripple = createRipple()
  const seen: PressEvent[] = []
  ripple.touchProps.onPressDown = e => seen.push(e)
  const event = pressAt([10, 20], [110, 220])
  ripple.inFrame(() => undefined).onPressDown(event)
  // The same object, not a copy: an unshifted host hands the engine's event on.
  expect(seen[0]).toBe(event)
})
