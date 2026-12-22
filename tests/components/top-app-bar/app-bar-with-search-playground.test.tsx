/**
 * AppBarWithSearch — the prop combinations, driven through the app-bars
 * playground's search component.
 *
 * What is asserted is the component's: the controlled query through typing,
 * clear and submit, the navigation and action presses, the alignment and width
 * policies, the scroll behaviors' height rules and the disabled gate. The
 * playground's own wiring is `playgrounds/app-bars/app-bars.test.tsx`'s.
 */

import type { App, ViewLayout } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

function openAppBar(
  params: Record<string, unknown> = {},
  options: { width?: number } = {},
): Promise<App> {
  return openPlayground('app-bars', { ...params, component: 'search' }, options)
}

/** A view's frame; a missing one fails the test naming the id. */
function frame(app: App, id: string): ViewLayout {
  const layout = app.layout(`id:${id}`)
  if (layout === null)
    throw new Error(`no view on screen matches id:${id}`)
  return layout
}

/** Waits until the search pill has laid out at the expected width. */
async function settledPill(app: App, expectedWidth: number): Promise<ViewLayout> {
  await app.waitUntil(() => app.layout('id:subject-search')?.width === expectedWidth)
  return frame(app, 'subject-search')
}

test('typing, clear and submit: the controlled query reports every edit and the return key submits', async () => {
  const app = await openAppBar({ leading: 'menu', actions: 'two' })
  await app.type('id:subject-search-input', 'mars')
  await app.waitUntil(() => {
    const changes = events(app, 'onChange')
    return changes.at(-1)?.detail !== undefined
      && (changes.at(-1)!.detail as { value: string }).value === 'mars'
  })
  expect(events(app, 'onChange').at(-1)?.detail).toEqual({ value: 'mars' })
  expect(app.value('id:subject-search-input')).toBe('mars')
  await app.waitFor('id:subject-search-clear')
  await app.submit('id:subject-search-input')
  await app.waitUntil(() => events(app, 'onSubmit').length >= 1)
  expect(events(app, 'onSubmit').map(event => event.detail)).toEqual(['mars'])
  await app.press('id:subject-search-clear')
  await app.waitFor('id:subject-search-clear', { state: 'gone' })
  expect(app.value('id:subject-search-input')).toBe('')
  await app.waitUntil(() => {
    const changes = events(app, 'onChange')
    return changes.at(-1)?.detail !== undefined
      && (changes.at(-1)!.detail as { value: string }).value === ''
  })
  expect(events(app, 'onChange').at(-1)?.detail).toEqual({ value: '' })
})

test('leading and actions: each slot reports its press and the action reports its index', async () => {
  const app = await openAppBar({ leading: 'menu', actions: 'two' })
  await app.press('id:subject-leading')
  await app.waitUntil(() => events(app, 'onLeadingPress').length >= 1)
  expect(events(app, 'onLeadingPress')).toHaveLength(1)
  await app.press('id:subject-action-0')
  await app.press('id:subject-action-1')
  await app.waitUntil(() => events(app, 'onActionPress').length >= 2)
  expect(events(app, 'onActionPress').map(event => event.detail)).toEqual([0, 1])
})

test('alignment: start, center and end move the pill across the free span on a shared row', async () => {
  const frames = new Map<string, ViewLayout>()
  for (const searchBarAlignment of ['start', 'center', 'end'] as const) {
    const app = await openAppBar({
      leading: 'menu',
      actions: 'none',
      searchBarAlignment,
    }, { width: 1000 })
    const root = frame(app, 'subject')
    const available = root.width - 52 - 16
    const expected = Math.min(available, 720)
    const pill = await settledPill(app, expected)
    expect(pill.width).toBeGreaterThan(0)
    frames.set(searchBarAlignment, pill)
  }
  const start = frames.get('start')!
  const center = frames.get('center')!
  const end = frames.get('end')!
  expect(start.x).toBeLessThan(center.x)
  expect(center.x).toBeLessThan(end.x)
  expect(start.y).toBe(center.y)
  expect(center.y).toBe(end.y)
})

test('width policy: bounded fills to 720, adaptive takes half the span, maxWidth caps it', async () => {
  const bounded = await openAppBar({
    leading: 'none',
    actions: 'none',
    searchBarWidth: 'bounded',
  }, { width: 1200 })
  const boundedWidth = frame(bounded, 'subject').width
  const boundedAvailable = boundedWidth - 16
  const boundedPill = await settledPill(bounded, Math.min(boundedAvailable, 720))
  expect(boundedPill.width).toBe(Math.min(boundedAvailable, 720))

  const adaptive = await openAppBar({
    leading: 'none',
    actions: 'none',
    searchBarWidth: 'adaptive',
  }, { width: 1200 })
  const adaptiveAvailable = frame(adaptive, 'subject').width - 16
  const adaptiveExpected = Math.max(312, Math.round(adaptiveAvailable * 0.5))
  const adaptivePill = await settledPill(adaptive, adaptiveExpected)
  expect(adaptivePill.width).toBe(adaptiveExpected)

  // The knob steps by 24, so the cap is a multiple of 24.
  const capped = await openAppBar({
    leading: 'none',
    actions: 'none',
    searchBarWidth: 'adaptive',
    searchBarMaxWidth: 384,
  }, { width: 1200 })
  const cappedAvailable = frame(capped, 'subject').width - 16
  const cappedTarget = Math.max(312, Math.round(cappedAvailable * 0.5))
  const cappedExpected = Math.min(cappedTarget, 384)
  const cappedPill = await settledPill(capped, cappedExpected)
  expect(cappedPill.width).toBe(cappedExpected)
})

test('scroll: enterAlways shrinks the row, none, pinned and exitUntilCollapsed keep it', async () => {
  for (const scrollBehavior of ['none', 'pinned', 'exitUntilCollapsed'] as const) {
    const rest = await openAppBar({ scrollBehavior, scrollOffset: 0 })
    await rest.waitUntil(() => rest.layout('id:subject') !== null)
    const scrolled = await openAppBar({ scrollBehavior, scrollOffset: 120 })
    await scrolled.waitUntil(() => scrolled.layout('id:subject') !== null)
    const atRest = frame(rest, 'subject').height
    const atOffset = frame(scrolled, 'subject').height
    expect(atRest).toBe(64)
    expect(atOffset).toBe(atRest)
  }

  const rest = await openAppBar({ scrollBehavior: 'enterAlways', scrollOffset: 0 })
  await rest.waitUntil(() => rest.layout('id:subject')?.height === 64)
  const expanded = frame(rest, 'subject').height
  expect(expanded).toBe(64)
  const scrolled = await openAppBar({ scrollBehavior: 'enterAlways', scrollOffset: 40 })
  await scrolled.waitUntil(() => {
    const height = scrolled.layout('id:subject')?.height
    return height !== undefined && height < expanded
  })
  expect(frame(scrolled, 'subject').height).toBeLessThan(expanded)
  // A single-row enterAlways bar gives up the offset's height from its 64dp row.
  expect(frame(scrolled, 'subject').height).toBe(24)
})

test('disabled: the search field reports disabled', async () => {
  const app = await openAppBar({ disabled: true })
  expect(app.enabled('id:subject-search-input')).toBe(false)
})
