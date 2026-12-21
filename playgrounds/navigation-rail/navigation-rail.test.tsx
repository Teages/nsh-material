/**
 * Navigation rail playground tests: the wiring of its `render` — a destination
 * press selects and reports its id, the dismissible overlay opens on its
 * default (or starts collapsed inline with `hideOnCollapse: false`), reports a
 * dismissal and reopens from the trigger, and the header's built-in menu
 * reports its press. The width knob now defaults to wide (96dp). The rail's own contract (its widths, the
 * overlay's motion, focus order) is the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a destination press selects it and reports the id', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject-rail-search')
  await app.waitFor('text:onChange search')
  expect(app.accessibility('id:subject-rail-search')?.selected).toBe(true)
})

test('the dismissible overlay starts open, dismisses from the scrim, and reopens from the trigger', async () => {
  const app = await openPlayground('./App.tsx', { dismissible: true })
  // The rail covers the scrim's start edge; press the uncovered side.
  await app.press('id:subject-rail-scrim', {
    position: { x: 300, y: 400 },
  })
  await app.waitFor('text:onDismiss')
  await app.waitFor('id:subject-rail-scrim', { state: 'gone' })
  await app.press('id:subject')
  await app.waitFor('id:subject-rail-scrim')
})

test('hideOnCollapse=false keeps the collapsed rail inline while the dismissible modal is closed', async () => {
  const app = await openPlayground('./App.tsx', { dismissible: true, hideOnCollapse: false })
  // Collapsed inline at first: no scrim, destinations pressable.
  expect(app.shows('id:subject-rail-scrim')).toBe(false)
  expect(app.shows('id:subject-rail-home')).toBe(true)
  await app.press('id:subject-rail-search')
  await app.waitFor('text:onChange search')

  // The trigger mounts the expanded modal overlay over the scrim.
  await app.press('id:subject')
  await app.waitFor('id:subject-rail-scrim')

  // Dismissing from the scrim returns to the inline collapsed rail.
  await app.press('id:subject-rail-scrim', {
    position: { x: 300, y: 400 },
  })
  await app.waitFor('id:subject-rail-scrim', { state: 'gone' })
  await app.waitFor('text:onDismiss')
  expect(app.shows('id:subject-rail-home')).toBe(true)
  await app.press('id:subject-rail-favorites')
  await app.waitFor('text:onChange favorites')
})

test('the header preset mounts the rail\'s built-in menu and reports its press', async () => {
  const app = await openPlayground('./App.tsx', { header: 'menu' })
  await app.press('id:subject-rail-menu')
  await app.waitFor('text:onClick')
})

test('the item set is a knob, and its disabled destination takes no press', async () => {
  const app = await openPlayground('./App.tsx', { items: 'disabled' })
  expect(app.enabled('id:subject-rail-favorites')).toBe(false)
  expect(app.enabled('id:subject-rail-home')).toBe(true)
})

test('the alignment examples have room to show three different positions', async () => {
  const app = await openPlayground('./App.tsx', { view: 'alignment' }, { width: 1280, height: 900 })
  const [top, center, bottom] = ['top', 'center', 'bottom'].map(
    alignment => app.layout(`id:subject-${alignment}-rail-home`)!.y,
  )
  expect(top).toBeLessThan(center!)
  expect(center).toBeLessThan(bottom!)
})

test('each header example gives its last destination room inside the rail', async () => {
  const app = await openPlayground('./App.tsx', { view: 'header' }, { width: 1280, height: 900 })
  for (const header of ['none', 'menu', 'fab']) {
    const rail = app.layout(`id:subject-${header}-rail`)!
    const last = app.layout(`id:subject-${header}-rail-profile`)!
    expect(last.y + last.height).toBeLessThanOrEqual(rail.y + rail.height)
  }
})
