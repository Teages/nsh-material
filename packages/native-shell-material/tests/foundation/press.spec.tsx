/**
 * The press event's pointer rule: a keyboard or an accessibility activation carries no point, so
 * the ink starts at the host's center (`foundation/ripple.tsx`) and the slider does not seek to
 * the origin. The first three hand the rule events by shape; the last drives the engine's own
 * events on the macOS platform profile, where Return activates a focused view — when nsh stops
 * handing such a press the origin, that test fails and the workaround can go.
 */

import type { PressEvent } from 'nsh'
import { open } from 'nsh/test'
import { describe, expect, test } from 'vitest'
import { isPointerPress } from '../../src/foundation/press'

/** A press event as nsh hands it: the pointer in the view and in its root. */
function press(position: [number, number], pagePosition: [number, number]): PressEvent {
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

describe('press pointer', () => {
  test('a pointer press has one: the ink starts at its point', () => {
    expect(isPointerPress(press([10, 6], [34, 30]))).toBe(true)
  })

  test('a press without a pointer does not: nsh hands it the origin', () => {
    expect(isPointerPress(press([0, 0], [0, 0]))).toBe(false)
    expect(isPointerPress(undefined)).toBe(false)
  })

  test('a wrapper that shifted the point into its layer is still told by the page point', () => {
    // The wrappers that translate `position` into the ripple layer's coordinates (chip, fab,
    // checkbox, icon button, radio, split button, switch) leave `pagePosition` alone.
    expect(isPointerPress(press([-8, -8], [0, 0]))).toBe(false)
    expect(isPointerPress(press([-8, -8], [34, 30]))).toBe(true)
  })
})

test('the engine itself: a keyboard activation is no pointer press, a press is', async () => {
  const app = await open('./tests/fixtures/press.tsx', { platform: 'macos', clock: {} })
  const clock = app.clock
  if (!clock)
    throw new Error('expected a manual clock')
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  await clock.runFor(100)
  expect(app.texts()).toContain('none;')
  await app.press('id:press-host')
  await clock.runFor(100)
  expect(app.texts()).toContain('none;pointer;')
})
