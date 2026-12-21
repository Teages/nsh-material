/**
 * AppBarWithSearch — what the playground cannot hold: the safe-area insets the
 * bar pads, and the SearchBar→SearchView integration where both share the
 * caller's query and the view returns focus to the bar.
 *
 * The prop combinations are `./app-bar-with-search-playground.test.tsx`'s; the
 * width and alignment math is `tests/components/search-bar/search-bar-layout.test.tsx`'s.
 */

import type { App, ViewLayout } from 'nsh/test'

import { expect, open, test } from 'nsh/test'

const FIXTURE = '../../fixtures/app-bar-with-search.tsx'

/** A view's frame; a missing one fails the test naming the id. */
function frame(app: App, id: string): ViewLayout {
  const layout = app.layout(`id:${id}`)
  if (layout === null)
    throw new Error(`no view on screen matches id:${id}`)
  return layout
}

test('insets: the default pads the top and horizontal safe area; none leaves the bar flush', async () => {
  const app = await open(FIXTURE, {
    clock: {},
    width: 390,
    safeArea: {
      top: 47,
      left: 12,
      right: 16,
      bottom: 0,
    },
  })
  const safe = frame(app, 'ab-safe')
  expect(safe.height).toBe(64 + 47)
  expect(safe.width).toBe(390)
  const noSafe = frame(app, 'ab-nosafe')
  expect(noSafe.height).toBe(64)
  // The safe bar's pill starts one left inset further in (12dp), with the same
  // navigation slot and action anatomy on both bars.
  const safePill = frame(app, 'ab-safe-search')
  const noSafePill = frame(app, 'ab-nosafe-search')
  expect(safePill.x - noSafePill.x).toBe(12)
  expect(noSafePill.x).toBe(60)
  expect(safePill.x).toBe(72)
})

test('integrated flow: the bar and the view share the query, and closing returns focus to the bar', async () => {
  const app = await open(FIXTURE, { clock: {} })
  await app.type('id:ab-flow-search-input', 'mars')
  expect(app.value('id:ab-flow-search-input')).toBe('mars')

  await app.press('role:button[Open search view]')
  await app.waitFor('id:ab-flow-view-input')
  expect(app.value('id:ab-flow-view-input')).toBe('mars')

  await app.type('id:ab-flow-view-input', 'x')
  expect(app.value('id:ab-flow-view-input')).toBe('marsx')

  await app.press('id:ab-flow-view-back')
  await app.clock!.runFor(1000)
  await app.waitFor('id:ab-flow-view-surface', { state: 'gone' })
  await app.clock!.runFor(40)
  expect(app.value('id:ab-flow-search-input')).toBe('marsx')

  await app.keyboard.press('s')
  await app.waitUntil(() => app.value('id:ab-flow-search-input') === 'marsxs')
})
