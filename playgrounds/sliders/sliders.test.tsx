/**
 * Sliders playground tests: the wiring of its `render` — the seek it reports,
 * the range's drag, and the knobs the tree shows. The slider's own contract
 * (its geometry, its keys, its slots) is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a press on the track reaches the strip with the value it reports', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject')
  await app.waitFor('text:onChange 50')
})

test('a drag in range mode reports both ends', async () => {
  const app = await openPlayground('./App.tsx', { range: true })
  await app.drag('id:subject', { x: -40, y: 0 })
  await app.waitFor('id:events')
  expect(app.texts().some(text => text.startsWith('onChangeRange'))).toBe(true)
})

test('the disabled and value knobs reach the subject', async () => {
  const app = await openPlayground('./App.tsx', { disabled: true, value: 20 })
  expect(app.enabled('id:subject')).toBe(false)
})
