/**
 * States playground tests: the wiring of its `render` — the `component` knob
 * that picks the surface, the callbacks each surface reports, and the props the
 * tree shows. The state layers, the ripple and the drag geometry are the
 * library's own; they are observed here, never asserted.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the component knob picks the surface, and a press on it is reported', async () => {
  const button = await openPlayground('./App.tsx')
  await button.press('id:subject')
  await button.waitFor('text:onPress')

  const card = await openPlayground('./App.tsx', { component: 'card', label: 'Archive' })
  expect(card.texts()).toContain('Hover, focus or press this surface.')
  expect(card.texts()).toContain('Archive')
  await card.press('id:subject')
  await card.waitFor('text:onPress')
})

test('the slider reports where the drag it took landed', async () => {
  const app = await openPlayground('./App.tsx', { component: 'slider' })
  await app.drag('id:subject', { x: 60 })
  await app.waitUntil(() => app.texts().some(line => line.startsWith('onChange ')))
})

test('a disabled surface takes no press', async () => {
  const app = await openPlayground('./App.tsx', { disabled: true })
  expect(app.enabled('id:subject')).toBe(false)
})
