/**
 * DockedToolbar — the prop combinations, driven through the toolbars
 * playground.
 *
 * The playground's knobs are the bar's props and its examples sweep one of them
 * with the others held, so a combination is an address
 * (`view=variant`, `items=many&overflow=menu`, `fab-position`) rather than a
 * fixture row. What is asserted is the component's: press routing per instance,
 * the disabled gate, the fit at the window it is given (in place, or the
 * trailing menu), the attached FAB's end, the scroll-exit rule and the
 * selection report of both colour configurations. The measured frames, the
 * arrangement/density frames, the per-action slots, dividers and emphasis stay
 * in `docked-toolbar.test.tsx`; the playground's own wiring is
 * `playgrounds/toolbars/toolbars.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const MANY = [
  'edit',
  'photos',
  'share',
  'delete',
  'favorite',
  'star',
]

function openDocked(
  params: Record<string, unknown> = {},
  options: { width?: number } = {},
) {
  return openPlayground('toolbars', { component: 'docked', ...params }, options)
}

/** The payloads one callback reported, in order. */
function reported(app: App, name: string): unknown[] {
  return events(app, name).map(event => event.detail)
}

test('every colour configuration selects through its own bar', async () => {
  const app = await openDocked({ view: 'variant' })
  await app.press('id:subject-standard-photos')
  await app.press('id:subject-vibrant-photos')
  expect(events(app, 'onChange').map(event => event.instance)).toEqual(['standard', 'vibrant'])
  expect(reported(app, 'onChange')).toEqual(['photos', 'photos'])
})

test('disabled: the gate swallows one action\'s press and lifting it restores the press', async () => {
  const app = await openDocked({ disabled: true })
  expect(app.enabled('id:subject-share')).toBe(false)
  expect(app.enabled('id:subject-photos')).toBe(true)
  await expect(() => app.press('id:subject-share')).rejects.toThrow()
  expect(reported(app, 'onChange')).toEqual([])
  await app.press('id:subject-photos')
  expect(reported(app, 'onChange')).toEqual(['photos'])
  await app.press('id:expand')
  await app.waitFor('id:panel')
  await app.press('id:knob-disabled')
  await app.press('id:subject-share')
  expect(reported(app, 'onChange')).toEqual(['photos', 'share'])
})

test('items: the run fits the window it is given, and the menu keeps the rest reachable', async () => {
  // 250dp holds two actions and the trigger; the other four move into the
  // menu, which reports them as the caller's group (a selection is set).
  const narrow = await openDocked({ items: 'many', overflow: 'menu' }, { width: 250 })
  expect(narrow.shows('id:subject-edit')).toBe(true)
  expect(narrow.shows('id:subject-star')).toBe(false)
  expect(reported(narrow, 'onOverflowChange').at(-1)).toEqual({
    visible: 2,
    hidden: 4,
    overflow: true,
  })
  await narrow.press('id:subject-overflow-button')
  await narrow.waitFor('id:subject-overflow-menu')
  expect(narrow.shows('role:menuitemradio[Star]')).toBe(true)
  await narrow.press('id:subject-overflow-menu-star')
  expect(reported(narrow, 'onChange')).toEqual(['star'])
  await narrow.waitFor('id:subject-overflow-menu', { state: 'gone' })

  // The same six fit a wide window with no trigger at all.
  const wide = await openDocked({ items: 'many', overflow: 'menu' }, { width: 800 })
  for (const id of MANY)
    expect(wide.shows(`id:subject-${id}`)).toBe(true)
  expect(wide.shows('id:subject-overflow-button')).toBe(false)
  expect(reported(wide, 'onOverflowChange').at(-1)).toEqual({
    visible: 6,
    hidden: 0,
    overflow: false,
  })

  // `none` keeps every action in the run even when the window cannot show it.
  const inPlace = await openDocked({ items: 'many', overflow: 'none' }, { width: 250 })
  for (const id of MANY)
    expect(inPlace.shows(`id:subject-${id}`)).toBe(true)
  expect(inPlace.shows('id:subject-overflow-button')).toBe(false)
})

test('fab: the attached action renders at either end of the bar', async () => {
  const app = await openDocked({ view: 'fab-position' })
  expect(app.count('role:button[Create]')).toBe(2)
  expect(app.count('role:toolbar[Docked toolbar]')).toBe(2)
})

test('exit-always: a growing offset hides the bar and a shrinking one re-enters it; fixed never hides', async () => {
  for (const scrollBehavior of ['fixed', 'exit-always']) {
    const app = await openDocked({ scrollBehavior })
    await app.press('id:expand')
    await app.waitFor('id:panel')
    // The caller's offset is a knob here; the rule is the component's.
    await app.drag('id:knob-scrollOffset', { x: 60 })
    const hidden = reported(app, 'onVisibilityChange')
    await app.drag('id:knob-scrollOffset', { x: -120 })
    const shown = reported(app, 'onVisibilityChange')
    if (scrollBehavior === 'fixed') {
      expect(hidden).toEqual([])
      expect(shown).toEqual([])
    }
    else {
      expect(hidden).toEqual([false])
      // Hidden is a transform, not an unmount.
      expect(app.shows('id:subject')).toBe(true)
      expect(shown).toEqual([false, true])
    }
  }
})
