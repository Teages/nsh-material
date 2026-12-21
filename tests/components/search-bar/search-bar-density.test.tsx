/**
 * SearchBar — the `density` option's gate, and the field's `autoFocus` and key channels, on
 * tests/fixtures/search-bar.tsx. The bar's prop combinations are
 * ./search-bar-playground.test.tsx's; the caller's label, avatar and `inputRef` rows,
 * ./search-bar.test.tsx's.
 *
 * EVIDENCE BOUNDARY: the two geometries are declared rows in `tokens.ts` (`container.height`,
 * `contained.leading-margin`, and the house `compact` set); what is asserted is that the gate picks
 * one or the other — the default bar above it is the control — read through `app.layout`, the
 * technique of ../bottom-sheet/bottom-sheet-layout.test.tsx. The compact pill's elevation, its
 * 20dp icons and its slot paddings stay with `tools/screenshots/`.
 *
 * The key channels: the headless host delivers a focused input's `onKeyPress` (the typed key here)
 * and none of its `onKeyDown` (the input keeps the keys that edit it), so `onKeyDown` is forwarded
 * by the source and `onKeyPress` is the one this suite drives.
 */

import type { App, ViewLayout } from 'nsh/test'
import { expect, open, test } from 'nsh/test'

const FIXTURE = '../../fixtures/search-bar.tsx'
/** Narrower than the clamp's 720dp plus the default's margins, wider than its 360dp floor. */
const WINDOW_WIDTH = 600
/** The standard bar's declared height and margin in its host (`tokens.ts`). */
const STANDARD_HEIGHT = 56
const STANDARD_MARGIN = 24
/** The compact pill's declared height (`compact.container.height`). */
const COMPACT_HEIGHT = 40
/** The fixture page's padding: where a flush bar's edge sits. */
const HOST_INSET = 16
/** The width the host hands a bar: the window less the page's padding. */
const SLOT_WIDTH = WINDOW_WIDTH - HOST_INSET * 2

/** A view's frame; a missing one fails the test naming the id. */
function frame(app: App, id: string): ViewLayout {
  const layout = app.layout(`id:${id}`)
  if (layout === null)
    throw new Error(`no view on screen matches id:${id}`)
  return layout
}

test('density: the compact pill is the shorter bar, flush in its host, and still types and clears; the default beside it is unchanged', async () => {
  const app = await open(FIXTURE, { clock: {}, width: WINDOW_WIDTH, height: 900 })
  // The control: the default keeps its height, and stands its margin in from the host's edge on
  // both sides…
  const standard = frame(app, 'bar-standard')
  expect(standard.height).toBe(STANDARD_HEIGHT)
  expect(standard.x).toBe(HOST_INSET + STANDARD_MARGIN)
  expect(standard.width).toBe(SLOT_WIDTH - STANDARD_MARGIN * 2)
  // …and the compact pill is the embedded height, flush with both of the host's edges.
  const compact = frame(app, 'bar-compact')
  expect(compact.height).toBe(COMPACT_HEIGHT)
  expect(compact.x).toBe(HOST_INSET)
  expect(compact.width).toBe(SLOT_WIDTH)
  // Taking the focus adds the compact pill no margin (the default's closes from 24 to 12).
  await app.type('id:bar-compact-input', 'ping')
  await app.waitFor('id:bar-compact-clear')
  expect(app.value('id:bar-compact-input')).toBe('ping')
  expect(frame(app, 'bar-compact').x).toBe(HOST_INSET)
  expect(frame(app, 'bar-compact').height).toBe(COMPACT_HEIGHT)
  // Its actions are the bar's own on the smaller target: the clear empties the query and hands
  // the focus back to the field, which takes the next character.
  await app.press('id:bar-compact-clear')
  await app.waitFor('id:bar-compact-clear', { state: 'gone' })
  expect(app.value('id:bar-compact-input')).toBe('')
  await app.keyboard.press('a')
  await app.waitUntil(() => app.value('id:bar-compact-input') === 'a')
  // The default above never moved.
  expect(frame(app, 'bar-standard').x).toBe(HOST_INSET + STANDARD_MARGIN)
  expect(frame(app, 'bar-standard').height).toBe(STANDARD_HEIGHT)
})

test('autoFocus: the field has the focus when the bar appears, with no press before it, and the key channel reports what the input lets through', async () => {
  const app = await open(FIXTURE, { clock: {} })
  // The auto-focused bar reports the focus at mount. The control: a bar focused only through its
  // `inputRef` has reported none.
  await app.waitFor('text:auto-focused:yes')
  expect(app.texts()).toContain('ref-focused:no')
  // A typed key needs no press to reach the focused field: the input's own channel reports it
  // (`onKeyDown` is the desktop channel the headless host does not deliver to an input).
  await app.keyboard.press('a')
  await app.waitFor('text:press:a')
})
