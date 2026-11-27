/**
 * Date pickers playground tests: the wiring of its `render` — the day press the
 * docked picker reports, the dialog's confirm, the component swap and the knobs
 * the tree shows. The calendar's own contract (its grid, constraints, keys) is
 * the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a day press in the docked calendar reaches the strip', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject-day-2026-01-20')
  await app.waitFor('text:onChange 2026-01-20')
})

test('the modal dialog opens from its trigger and reports its confirm', async () => {
  const app = await openPlayground('./App.tsx', { component: 'dialog' })
  await app.press('id:subject')
  await app.waitFor('id:subject-dialog')
  await app.press('id:subject-dialog-confirm')
  await app.waitFor('text:onConfirm')
})

test('the component knob swaps in the range picker', async () => {
  const app = await openPlayground('./App.tsx', { component: 'range', headline: 'Pick a day' })
  expect(app.shows('id:subject-grid')).toBe(true)
  expect(app.texts()).toContain('January 15, 2026')
  expect(app.texts()).toContain('Pick a day')
})

test('the field and disabled-dates knobs reach the docked calendar', async () => {
  const app = await openPlayground('./App.tsx', { field: true, disabledDates: 'two-days' })
  expect(app.texts()).toContain('MM/DD/YYYY')
  expect(app.enabled('id:subject-day-2026-01-12')).toBe(false)
})
