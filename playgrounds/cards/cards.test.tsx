/**
 * Cards playground tests: the wiring of its `render` — the press and the long
 * press the card reports, the disabled surface, and the content knob. The
 * card's own contract (its variants' rows, its ripple) is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a press on the pressable card reports it', async () => {
  const app = await openPlayground('./App.tsx', { onPress: true })
  await app.press('id:subject')
  await app.waitFor('text:onPress')
})

test('a long press reports the alternative the caller opens its own menu from', async () => {
  const app = await openPlayground('./App.tsx', { onPress: true })
  await app.longPress('id:subject')
  await app.clock!.runFor(600)
  await app.waitFor('text:onLongPress')
})

test('disabled takes the press host out of service', async () => {
  const app = await openPlayground('./App.tsx', { onPress: true, disabled: true })
  expect(app.enabled('id:subject')).toBe(false)
})

test('the content knob reaches the card', async () => {
  const app = await openPlayground('./App.tsx', { children: 'actions' })
  expect(app.texts()).toContain('Add')
  expect(app.texts()).toContain('Share')
})
