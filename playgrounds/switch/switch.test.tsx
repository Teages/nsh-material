/**
 * Switch playground tests: the wiring of its `render` — the subject's own
 * state, the change it reports, and the knobs the tree shows. The Switch's
 * contract (its a11y state, its motion) is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a press flips the subject and reports the change it asks the caller for', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject')
  await app.waitFor('text:onChange true')
  await app.press('id:subject')
  await app.waitFor('text:onChange false')
})

test('the starting state and disabled are knobs the subject starts from', async () => {
  const app = await openPlayground('./App.tsx', { checked: true, disabled: true })
  expect(app.enabled('id:subject')).toBe(false)
  expect(app.shows('id:events')).toBe(false)
})
