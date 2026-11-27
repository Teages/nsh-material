/**
 * ScrollField — the prop combinations, driven through the scroll-field
 * playground.
 *
 * The playground's knobs are the wheel's props and its examples sweep one of
 * them with the others held, so a combination is an address
 * (`values=planets&value=5&disabled=true`) rather than a fixture row. What is
 * asserted is the component's: a drag's step and the wrap at both ends, a row
 * tap, the disabled gate and the same wheel moving once it ends. Travel math
 * and the spoken value are the pure functions' suites, the caller's ref stays
 * on the library's fixture, and the playground's own wiring is
 * `playgrounds/scroll-field/scroll-field.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

function openScroll(params: Record<string, unknown> = {}): Promise<App> {
  return openPlayground('scroll-field', params)
}

/** Every option the wheel committed, in order. */
function committed(app: App): unknown[] {
  return events(app, 'onValueChange').map(event => event.detail)
}

test('a drag steps one row and a row press selects it', async () => {
  const app = await openScroll({ count: 10, value: 3 })
  await app.drag('id:subject', { y: -60 })
  await app.press('id:subject-5')
  expect(committed(app)).toEqual([4, 5])
})

test('the wheel wraps at both ends, counted or named', async () => {
  const counted = await openScroll({ count: 2, value: 0 })
  await counted.drag('id:subject', { y: -60 })
  await counted.drag('id:subject', { y: -60 })
  expect(committed(counted)).toEqual([1, 0])

  // A `values` array sets the count, so the wrap lands on its last option.
  const named = await openScroll({ values: 'planets', value: 5 })
  await named.drag('id:subject', { y: -60 })
  await named.drag('id:subject', { y: 60 })
  expect(committed(named)).toEqual([0, 5])
})

test('disabled takes no drag, and the same wheel moves once the knob ends it', async () => {
  const app = await openScroll({ value: 7, disabled: true })
  expect(app.enabled('id:subject')).toBe(false)
  await app.drag('id:subject', { y: -60 })
  expect(committed(app)).toEqual([])

  await app.press('id:expand')
  await app.waitFor('id:panel')
  await app.press('id:knob-disabled')
  expect(app.enabled('id:subject')).toBe(true)
  await app.drag('id:subject', { y: -60 })
  expect(committed(app)).toEqual([8])
})
