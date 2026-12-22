/**
 * TopAppBar — the polled `scrollValue` channel driving `collapseOnScroll` and
 * `exitUntilCollapsed`: the bar settles collapsed and elevated across several
 * poll ticks (never oscillating with the unused `scrollOffset` channel), and
 * re-expands when the value returns to rest.
 */

import type { App } from 'nsh/test'

import { expect, open, test } from 'nsh/test'

const FIXTURE = '../../fixtures/top-app-bar-scroll-value.tsx'
const CHROME = 64
const SHORT2 = 100

function heights(app: App): [number | undefined, number | undefined] {
  return [
    app.layout('id:sv-collapse')?.height,
    app.layout('id:sv-exit')?.height,
  ]
}

/** The elevation row's resolved shadow: present while the bar takes the on-scroll face. */
function elevated(app: App, id: string): boolean {
  return (app.viewStyle(`id:${id}`)?.boxShadow?.length ?? 0) > 0
}

test('scrollValue drives collapseOnScroll from scrolling back to rest', async () => {
  const app = await open(FIXTURE, { clock: {} })
  // Medium collapsed height 64, expanded 112.
  await app.waitUntil(() => heights(app)[0] !== undefined)
  const expanded = heights(app)[0]
  expect(expanded).toBeGreaterThan(CHROME)
  expect(elevated(app, 'sv-collapse')).toBe(false)

  await app.press('id:sv-high')
  await app.clock!.runFor(SHORT2 * 2)
  await app.waitUntil(() => heights(app)[0] === CHROME)
  // Height and the on-scroll elevation row stay settled across further poll
  // ticks (the old reset oscillated them on every tick).
  expect(elevated(app, 'sv-collapse')).toBe(true)
  for (let i = 0; i < 3; i++) {
    await app.clock!.runFor(SHORT2)
    expect(heights(app)[0]).toBe(CHROME)
    expect(elevated(app, 'sv-collapse')).toBe(true)
  }

  await app.press('id:sv-rest')
  await app.clock!.runFor(SHORT2 * 2)
  await app.waitUntil(() => heights(app)[0] === expanded)
  expect(elevated(app, 'sv-collapse')).toBe(false)
})

test('scrollValue drives exitUntilCollapsed across poll ticks and re-expands at rest', async () => {
  const app = await open(FIXTURE, { clock: {} })
  // Large collapsed height 64, expanded height grows to hold a wrapped title.
  await app.waitUntil(() => heights(app)[1] !== undefined)
  const expanded = heights(app)[1]
  expect(expanded).toBeGreaterThan(CHROME)
  expect(elevated(app, 'sv-exit')).toBe(false)

  await app.press('id:sv-high')
  await app.clock!.runFor(SHORT2 * 2)
  await app.waitUntil(() => heights(app)[1] === CHROME)
  expect(elevated(app, 'sv-exit')).toBe(true)
  for (let i = 0; i < 3; i++) {
    await app.clock!.runFor(SHORT2)
    expect(heights(app)[1]).toBe(CHROME)
    expect(elevated(app, 'sv-exit')).toBe(true)
  }

  await app.press('id:sv-rest')
  await app.clock!.runFor(SHORT2 * 2)
  await app.waitUntil(() => heights(app)[1] === expanded)
  expect(elevated(app, 'sv-exit')).toBe(false)
})
