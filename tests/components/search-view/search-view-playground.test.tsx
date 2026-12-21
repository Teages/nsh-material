/**
 * SearchView — the prop combinations, driven through the search playground.
 *
 * The playground's knobs are the view's props and its examples sweep one of
 * them with the others held, so a combination is an address
 * (`component=view&variant=divided&layout=docked`) rather than a fixture row.
 * What is asserted is the component's: the closed→open mount, the header's
 * controlled query, the focus the open pass takes and the blur that leaves the
 * view open, the close paths (back, scrim, Escape, the native dismissal
 * attempt) and the reopen that keeps the caller's query, the built-in rows
 * against the caller's slot, the accessible names, the docked anatomy and the
 * platform branches. The playground's own wiring is
 * `playgrounds/search/search.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const VARIANTS = ['contained', 'divided'] as const
const RESULT_SETS = ['planets', 'units'] as const
/** The first row of each built-in set: its id and its label. */
const FIRST_ROW = {
  planets: ['mercury', 'Mercury'],
  units: ['mg', 'Milligrams'],
} as const

function openSearch(params: Record<string, unknown> = {}, options: { platform?: 'android' | 'web' | 'macos', width?: number } = {}): Promise<App> {
  return openPlayground('search', { component: 'view', ...params }, options)
}

/** The last thing the subject reported under `name`. */
function reported(app: App, name: string): unknown {
  const reported = events(app, name)
  return reported[reported.length - 1]?.detail
}

/** Waits until the subject has reported `name` `count` times, then returns those events. */
async function until(app: App, name: string, count = 1) {
  await app.waitUntil(() => events(app, name).length >= count)
  return events(app, name)
}

/** Opens the surface through the trigger. */
async function openSurface(app: App): Promise<void> {
  await app.press('id:subject')
  await app.waitFor('id:subject-view-input')
}

test('every variant: closed renders nothing; opening mounts the surface; the clear empties the query', async () => {
  for (const variant of VARIANTS) {
    const app = await openSearch({ variant })
    expect(app.shows('id:subject-view-surface')).toBe(false)
    expect(app.shows('id:subject-view-input')).toBe(false)
    expect(app.shows('id:subject-view-bar')).toBe(false)
    await openSurface(app)
    // The divided style's own header replaces the embedded bar.
    expect(app.shows('id:subject-view-bar')).toBe(variant === 'divided')
    await app.type('id:subject-view-input', 'ma')
    await app.waitFor('id:subject-view-clear')
    expect(app.value('id:subject-view-input')).toBe('ma')
    await app.press('id:subject-view-clear')
    await app.waitFor('id:subject-view-clear', { state: 'gone' })
    expect(app.value('id:subject-view-input')).toBe('')
  }
})

test('every variant: the field takes the initial focus, and the post-submit blur leaves the view open', async () => {
  for (const variant of VARIANTS) {
    const app = await openSearch({ variant })
    await app.press('id:subject')
    expect((await until(app, 'onFocusChange', 1)).map(event => event.detail)).toEqual([true])
    await app.type('id:subject-view-input', 'Mars')
    await app.submit('id:subject-view-input')
    await until(app, 'onFocusChange', 2)
    expect(reported(app, 'onSubmit')).toBe('Mars')
    expect(events(app, 'onFocusChange').map(event => event.detail)).toEqual([true, false])
    expect(app.shows('id:subject-view-surface')).toBe(true)
    expect(app.value('id:subject-view-input')).toBe('Mars')
  }
})

test('every variant: the back affordance closes, and a reopen keeps the caller-owned query', async () => {
  for (const variant of VARIANTS) {
    const app = await openSearch({ variant })
    await openSurface(app)
    await app.type('id:subject-view-input', 'Ma')
    await app.press('id:subject-view-back')
    await app.waitFor('id:subject-view-surface', { state: 'gone' })
    // The whole surface is gone, not just covered.
    expect(app.shows('id:subject-view-input')).toBe(false)
    expect(reported(app, 'onOpenChange')).toBe(false)
    await openSurface(app)
    expect(app.value('id:subject-view-input')).toBe('Ma')
  }
})

test('every variant: Escape closes while the field holds the focus, and the binding re-binds per open', async () => {
  for (const variant of VARIANTS) {
    const app = await openSearch({ variant })
    await openSurface(app)
    await app.type('id:subject-view-input', 'Ma')
    await app.keyboard.press('escape')
    await app.waitFor('id:subject-view-surface', { state: 'gone' })
    await openSurface(app)
    await app.keyboard.press('escape')
    await app.waitFor('id:subject-view-surface', { state: 'gone' })
  }
})

test('android back and the macOS dismissal attempt both close the surface', async () => {
  const android = await openSearch({}, { platform: 'android' })
  await openSurface(android)
  await android.back()
  await android.waitFor('id:subject-view-surface', { state: 'gone' })

  const mac = await openSearch({ variant: 'divided' }, { platform: 'macos' })
  await openSurface(mac)
  await mac.back()
  await mac.waitFor('id:subject-view-surface', { state: 'gone' })
})

test('the built-in rows press, and the caller\'s slot takes their place', async () => {
  for (const resultItems of RESULT_SETS) {
    const [id, label] = FIRST_ROW[resultItems]
    const app = await openSearch({ resultItems })
    await openSurface(app)
    await app.press(`id:subject-view-result-${id}`)
    expect(reported(app, 'onPress')).toBe(label)
  }

  const caller = await openSearch({ resultItems: 'planets', results: true })
  await openSurface(caller)
  expect(caller.shows('id:subject-view-result-mercury')).toBe(false)
  expect(caller.shows('id:subject-result-mars')).toBe(true)
  await caller.press('id:subject-result-mars')
  expect(reported(caller, 'onPress')).toBe('Mars')
})

test('a11y: the placeholder names the field, the actions are named, and results are a list', async () => {
  for (const results of [false, true]) {
    for (const placeholder of ['Search planets', 'Search']) {
      const app = await openSearch({ placeholder, results })
      await openSurface(app)
      expect(app.shows(`role:search[${placeholder}]`)).toBe(true)
      expect(app.shows('role:button[Back]')).toBe(true)
      expect(app.shows('role:list')).toBe(true)
      await app.type('id:subject-view-input', 'm')
      await app.waitFor('id:subject-view-clear')
      expect(app.shows('role:button[Clear search]')).toBe(true)
      await app.press('id:subject-view-back')
      await app.waitFor('id:subject-view-surface', { state: 'gone' })
    }
  }
})

test('the docked layout: the scrim and the back affordance both close; a popup row presses', async () => {
  // Docked is the medium/expanded window's layout (search/guidelines).
  const app = await openSearch({ layout: 'docked' }, { width: 900 })
  expect(app.shows('id:subject-view-surface')).toBe(false)
  await openSurface(app)
  await app.press('id:subject-view-scrim')
  await app.waitFor('id:subject-view-surface', { state: 'gone' })
  expect(reported(app, 'onOpenChange')).toBe(false)
  await openSurface(app)
  await app.press('id:subject-view-result-venus')
  expect(reported(app, 'onPress')).toBe('Venus')
  await app.press('id:subject-view-back')
  await app.waitFor('id:subject-view-surface', { state: 'gone' })
})

test('the docked scrim is a pointer backdrop, not a named close control', async () => {
  const app = await openSearch({ layout: 'docked' }, { width: 900 })
  await openSurface(app)
  expect(app.shows('role:search[Search planets]')).toBe(true)
  expect(app.shows('role:button[Close search]')).toBe(false)
  expect(app.count('label:Close search')).toBe(0)
})

test('platform branches: android and web open, type, hover and close without error', async () => {
  for (const platform of ['android', 'web'] as const) {
    const app = await openSearch({}, { platform })
    await openSurface(app)
    await app.type('id:subject-view-input', 'go')
    await app.waitFor('id:subject-view-clear')
    if (platform === 'web')
      await app.hover('id:subject-view-back')
    await app.press('id:subject-view-back')
    await app.waitFor('id:subject-view-surface', { state: 'gone' })
  }
})

test('the caller\'s List joins the surface\'s focus walk: Tab, arrows, Enter', async () => {
  const app = await openSearch({ results: true }, { platform: 'macos' })
  await app.press('id:subject')
  await until(app, 'onFocusChange', 1)
  // From the focused field: Tab reaches the list's one stop, Down walks to the
  // next row, Enter presses it (search/accessibility.md: results are a list).
  await app.keyboard.press('tab')
  await app.keyboard.press('down')
  await app.keyboard.press('enter')
  expect(reported(app, 'onPress')).toBe('Venus')
})

test('resultItems: one Tab stop and the arrows move between the family rows', async () => {
  const app = await openSearch({ resultItems: 'planets' }, { platform: 'web' })
  await app.press('id:subject')
  await until(app, 'onFocusChange', 1)
  expect(app.shows('role:list')).toBe(true)
  expect(app.shows('role:button[Mercury]')).toBe(true)
  await app.type('id:subject-view-input', 'ma')
  expect(app.value('id:subject-view-input')).toBe('ma')
  // From the field: the clear affordance, then the group's ONE stop; Down and
  // Enter press the row the walk reached.
  await app.keyboard.press('tab')
  await app.keyboard.press('tab')
  await app.keyboard.press('down')
  await app.keyboard.press('down')
  await app.keyboard.press('enter')
  expect(reported(app, 'onPress')).toBe('Earth')
})

test('the docked layout clears the top edge so the header focus ring is not clipped', async () => {
  const app = await openSearch({ layout: 'docked' }, { width: 900 })
  await openSurface(app)
  // The pill draws a 3dp ring 2dp outside its box: its top edge needs at least 5dp.
  const bar = app.layout('id:subject-view')
  expect(bar).not.toBeNull()
  expect(bar!.y).toBeGreaterThanOrEqual(5)
})

test('the divided header search role node is named, above the native field', async () => {
  const app = await openSearch({ variant: 'divided' }, { platform: 'web' })
  await openSurface(app)
  const node = app.accessibility('role:search[Search planets]')
  expect(node?.role).toBe('search')
  expect(node?.label).toBe('Search planets')
  expect(node?.children.some(child => child.label === 'Search planets')).toBe(true)
})
