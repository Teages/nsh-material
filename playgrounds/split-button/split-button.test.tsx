/**
 * Split button playground tests: the wiring of its `render` — the leading
 * action it reports, the attached menu the trailing segment opens and the pick
 * it reports, and the disabled knobs. The component's own behaviour (its two
 * halves' geometry, its corner morph, its menu placement) is the library's
 * suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the leading action reports the press', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject-action')
  await app.waitFor('text:onAction')
})

test('the trailing segment opens the menu and a row reports its pick', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject-menu')
  await app.waitFor('id:subject-panel')
  await app.press('id:subject-item-offline')
  await app.waitFor('text:onChange offline')
})

test('an items preset and disabled reach the subject', async () => {
  const app = await openPlayground('./App.tsx', { items: 'two', disabled: true })
  expect(app.enabled('id:subject-action')).toBe(false)
  expect(app.enabled('id:subject-menu')).toBe(false)
})

test('the menu segment names the action it provides options for', async () => {
  const app = await openPlayground('./App.tsx', { view: 'label' })
  expect(app.accessibility('id:subject-save-menu')?.name).toBe('More options: Save')
  expect(app.accessibility('id:subject-save-draft-menu')?.name).toBe('More options: Save draft')
})
