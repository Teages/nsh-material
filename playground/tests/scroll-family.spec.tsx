/**
 * Scroll family catalog demos — the real entry modules and the real library
 * components they mount. Covers the three entries this wave completes
 * (pull to refresh, scrollbar, scroll field): every example's demo/
 * placeholder reality, plus one real interaction per entry driven through
 * the catalog shell.
 */

import type { Entry } from '../src/model'

import { open } from 'nsh/test'
import { expect, test } from 'vitest'
import { entry as pullToRefresh } from '../src/entries/components/pull-to-refresh'
import { entry as scrollField } from '../src/entries/components/scroll-field'
import { entry as scrollbar } from '../src/entries/components/scrollbar'
import { computeStatus } from '../src/model'

const ENTRIES: Entry[] = [pullToRefresh, scrollbar, scrollField]

async function openEntry(id: string) {
  const app = await open('./App.tsx', { clock: {} })
  await app.press(`id:entry-${id}`)
  await app.waitFor('id:detail-page')
  return app
}

test('scroll family entries derive ready from their real demos', () => {
  for (const entry of ENTRIES) {
    expect(computeStatus(entry)).toBe('ready')
    expect(entry.examples.every(example => example.Demo !== undefined)).toBe(true)
  }
})

test('scroll family: every example panel matches its Demo honestly', async () => {
  for (const entry of ENTRIES) {
    const app = await openEntry(entry.id)
    expect(app.shows('id:not-implemented-page')).toBe(false)
    for (const example of entry.examples) {
      expect(app.shows(`id:example-${entry.id}-${example.id}`)).toBe(true)
      expect(app.shows(`id:not-implemented-${entry.id}-${example.id}`)).toBe(false)
    }
  }
})

test('scroll field demo: a drag moves the basic wheel and the caption follows', async () => {
  const app = await openEntry('scroll-field')
  await app.waitFor('id:demo-scroll-field-basic-wheel')
  await app.waitFor('text:Selected: 3')
  await app.drag('id:demo-scroll-field-basic-wheel', { y: -60 })
  await app.waitFor('text:Selected: 4')
  // The time example is the generic field composed into hour/minute wheels.
  await app.drag('id:demo-scroll-field-hour', { y: -60 })
  await app.waitFor('text:Time: 10:30')
  // The unit example pairs a value wheel with a unit wheel.
  await app.drag('id:demo-scroll-field-unit-wheel', { y: -60 })
  await app.waitFor('text:Amount: 5 kg')
})

test('scrollbar demo: a real scroll updates the measured caption and overlays the thumb', async () => {
  const app = await openEntry('scrollbar')
  await app.waitFor('id:demo-scrollbar-bar')
  const before = app.texts().find(t => t.startsWith('offset '))
  expect(before !== undefined).toBe(true)
  expect(before).toContain('scrollbar hidden')
  // Layout writes content / viewport before the first scroll.
  expect(before).not.toContain('content 0')
  expect(before).not.toContain('viewport 0')
  await app.scroll('id:demo-scrollbar-area-scroll', 260)
  const after = app.texts().find(t => t.startsWith('offset '))
  expect(after !== undefined).toBe(true)
  expect(after).not.toBe(before)
  expect(after).toContain('scrollbar shown')
  expect(after).toContain('viewport 238')
})

test('pull to refresh demo: a real pull refreshes the basic example, and completion clears it', async () => {
  const app = await openEntry('pull-to-refresh')
  await app.waitFor('text:Refreshes: 0 · idle')
  await app.drag('id:demo-pull-basic-area-scroll', { y: 400 })
  await app.waitFor('text:Refreshes: 1 · refreshing')
  await app.press('id:demo-pull-basic-finish')
  await app.waitFor('text:Refreshes: 1 · idle')
})

test('pull to refresh demo: the custom indicator example refreshes too', async () => {
  const app = await openEntry('pull-to-refresh')
  const custom = 'id:demo-pull-custom-area-scroll'
  await app.waitFor(custom)
  await app.drag(custom, { y: 400 })
  await app.waitFor('text:Refreshes: 1 · the caller draws the pill and follows pullValue')
  await app.press('id:demo-pull-custom-finish')
  await app.waitFor('text:Refreshes: 1 · the caller draws the pill and follows pullValue')
})
