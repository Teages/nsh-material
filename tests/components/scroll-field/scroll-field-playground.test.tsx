/**
 * ScrollField — the prop combinations, driven through the scroll-field
 * playground.
 *
 * The playground's knobs are the wheel's props and its examples sweep one of
 * them with the others held, so a combination is an address
 * (`values=planets&value=5&disabled=true`) rather than a fixture row. What is
 * asserted is the component's: a drag's step and the wrap at both ends, a row
 * tap, the disabled gate and the same wheel moving once it ends; a finite
 * list's two ends and the rows it mounts; what a release carries under a
 * fling, and the selection spring a caller supplies; and the paired text entry
 * behind the caller's keyboard toggle. Travel math
 * is the pure functions' suite, the caller's ref and the first-Tab keyboard
 * flow stay on the library's fixture, and the playground's own wiring is
 * `playgrounds/scroll-field/scroll-field.test.tsx`'s.
 *
 * EVIDENCE BOUNDARY (as tests/components/list/list-swipe-threshold.test.tsx
 * records): the drag harness moves 10pt a frame and lifts while the pointer
 * still moves, so a `drag` is a flick; a `dragAndHold` that `wait`s past the
 * velocity window before `drop` lifts at rest.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

/** Past the release velocity's window: a pointer held this long lifts at rest. */
const REST_MS = 300

function openScroll(params: Record<string, unknown> = {}): Promise<App> {
  return openPlayground('scroll-field', params)
}

/** Every option the wheel committed, in order. */
function committed(app: App): unknown[] {
  return events(app, 'onValueChange').map(event => event.detail)
}

/** The wheel's two-digit row labels, in the order the rows are mounted. */
function rowLabels(app: App): string[] {
  return app.texts().filter(text => /^0\d$/.test(text))
}

/** Drags by `y`, holds the pointer at rest past the velocity window, and lifts it there. */
async function dragAtRest(app: App, y: number): Promise<void> {
  await app.dragAndHold('id:subject', { y })
  await app.wait(REST_MS)
  await app.drop()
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

test('a finite list stops at its ends: the wheel neither wraps nor reports a change there', async () => {
  const first = await openScroll({ count: 5, value: 0, looping: false })
  // A drag toward options before the first moves the wheel nowhere.
  await first.drag('id:subject', { y: 60 })
  expect(committed(first)).toEqual([])
  await first.drag('id:subject', { y: -60 })
  expect(committed(first)).toEqual([1])
  // …and the last option takes no drag past it, only one back.
  const last = await openScroll({ count: 5, value: 4, looping: false })
  await last.drag('id:subject', { y: -60 })
  expect(committed(last)).toEqual([])
  await last.drag('id:subject', { y: 60 })
  expect(committed(last)).toEqual([3])
})

test('a finite list mounts its options from the first, in order; a looping one shows the last directly above the first', async () => {
  const finite = rowLabels(await openScroll({ count: 5, value: 0, looping: false }))
  // The first option heads the rows — nothing wraps in above it — in order, and no option repeats.
  expect(finite[0]).toBe('00')
  expect(finite).toEqual(finite.slice().sort())
  expect(new Set(finite).size).toBe(finite.length)

  const loop = rowLabels(await openScroll({ count: 5, value: 0 }))
  const first = loop.indexOf('00')
  // Rows show above the first option, the last option directly over it.
  expect(first).toBeGreaterThan(0)
  expect(loop[first - 1]).toBe('04')
})

test('a release settles on the row it is over, and a fling walks on from there — never past its limit', async () => {
  // No fling: the harness's own flick still lands one row up, the row the finger let go over.
  const plain = await openScroll({ count: 10, value: 3, fling: 'none' })
  await plain.drag('id:subject', { y: -60 })
  expect(committed(plain)).toEqual([4])

  // A fling of one: the moving release carries to the next option past that row.
  const one = await openScroll({ count: 10, value: 3, fling: 'one' })
  await one.drag('id:subject', { y: -60 })
  expect(committed(one)).toEqual([5])

  // Up to three: the same release lands no further than the third option past the row, and at
  // least on the one a fling of one reaches.
  const three = await openScroll({ count: 10, value: 3, fling: 'three' })
  await three.drag('id:subject', { y: -60 })
  const landed = committed(three)[0]
  expect(landed).toBeGreaterThanOrEqual(5)
  expect(landed).toBeLessThanOrEqual(7)

  // A pointer that rested before lifting carries nothing, however far it may fling.
  const rested = await openScroll({ count: 10, value: 3, fling: 'three' })
  await dragAtRest(rested, -60)
  expect(committed(rested)).toEqual([4])
})

test('a fling stops at a finite list\'s ends like any other request', async () => {
  const app = await openScroll({
    count: 5,
    value: 3,
    looping: false,
    fling: 'three',
  })
  await app.drag('id:subject', { y: -60 })
  expect(committed(app)).toEqual([4])
})

test('a caller\'s selection spring carries the wheel as the spec\'s does: one commit, on arrival', async () => {
  const app = await openScroll({ count: 10, value: 3, animation: 'overshoot' })
  await app.drag('id:subject', { y: -60 })
  await app.press('id:subject-5')
  expect(committed(app)).toEqual([4, 5])
})

test('the text-input knob allows Space on the focused wheel to enter its paired text entry', async () => {
  // bare=1: the subject alone, so the first Tab lands on the wheel.
  const app = await openPlayground(
    'scroll-field',
    {
      bare: '1',
      count: 10,
      value: 3,
      textInput: true,
    },
    { platform: 'macos' },
  )
  await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor('id:subject-input')
  expect(events(app, 'onModeChange').map(event => event.detail)).toEqual(['input'])
  expect(app.value('id:subject-input')).toBe('03')
})

test('the paired text entry commits what it reads, falls back on what names no option, and hands back to the wheel', async () => {
  const app = await openScroll({ count: 24, value: 7, textInput: true })
  await app.press('id:subject-keyboard')
  await app.waitFor('id:subject-input')
  // Swapping alone commits nothing.
  expect(committed(app)).toEqual([])
  expect(events(app, 'onModeChange').map(event => event.detail)).toEqual(['input'])
  expect(app.value('id:subject-input')).toBe('07')

  // A typed option lands on the wheel at once, and stays in the entry in its label's form.
  await app.clear('id:subject-input')
  await app.type('id:subject-input', '19')
  await app.submit('id:subject-input')
  await app.waitFor('text:onValueChange 19')
  expect(app.value('id:subject-input')).toBe('19')

  // An index the list does not hold names no option: the entry falls back to the committed label.
  await app.clear('id:subject-input')
  await app.type('id:subject-input', '42')
  await app.submit('id:subject-input')
  expect(app.value('id:subject-input')).toBe('19')
  // So does text that names none at all.
  await app.clear('id:subject-input')
  await app.type('id:subject-input', 'zz')
  await app.submit('id:subject-input')
  expect(app.value('id:subject-input')).toBe('19')
  expect(committed(app)).toEqual([19])

  // The caller's toggle hands back the wheel, which travels from the typed option.
  await app.press('id:subject-keyboard')
  await app.waitFor('text:onModeChange scroll')
  expect(app.count('id:subject-input')).toBe(0)
  await app.drag('id:subject', { y: -60 })
  expect(committed(app)).toEqual([19, 20])
})

test('named options commit from their label, exactly or by its first letters', async () => {
  const app = await openScroll({ values: 'planets', value: 0, textInput: true })
  await app.press('id:subject-keyboard')
  await app.waitFor('id:subject-input')
  await app.clear('id:subject-input')
  await app.type('id:subject-input', 'mar')
  await app.submit('id:subject-input')
  await app.waitFor('text:onValueChange 3')
  await app.clear('id:subject-input')
  await app.type('id:subject-input', 'SATURN')
  await app.submit('id:subject-input')
  await app.waitFor('text:onValueChange 5')
})
