/**
 * TimePicker dial on the web target: a drag that starts on a number label must
 * reach the face responder (the label is not a sibling of the gesture owner)
 * and map through the face's page origin, not the label's own location.
 *
 * Fixture: tests/fixtures/time-picker.tsx.
 */

import { expect, open, test } from 'nsh/test'

const FIXTURE = '../../fixtures/time-picker.tsx'

test('dial drag on web: a drag starting on the 12 label moves to 3 and advances to minutes', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'web' })
  // 12 sits 101dp above the center; the 3 o'clock point is (+101, +101) away.
  await app.drag('id:tp-dial-hour-12', { x: 101, y: 101 })
  expect(app.texts()).toContain('Value: 03:30 · Phase: minute')
})

test('dial drag on web: a minute drag through the top lands on the minute under the pointer', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'web' })
  // The minute toggle's press puts the minute face up (the display fields are toggles, not inputs).
  await app.press('id:tp-minute-field')
  // The 55-minute label is near 11 o'clock; 101dp right is near 1 o'clock (minute 05).
  await app.drag('id:tp-dial-minute-55', { x: 101, y: 0 })
  expect(app.texts()).toContain('Value: 09:05 · Phase: minute')
})
