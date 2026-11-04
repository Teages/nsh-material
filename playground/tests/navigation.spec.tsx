/**
 * Navigation batch demo tests.
 *
 * Driven by the REAL entry modules: for every example of the six Navigation
 * entries this opens the catalog, pushes the entry and asserts that the
 * example panel exists and that its placeholder is present exactly when the
 * entry does not attach a `Demo`. Then each entry gets one real interaction
 * against its demo.
 */

import type { Entry } from '../src/model'

import { open } from 'nsh/test'
import { describe, expect, test } from 'vitest'
import { entry as appBars } from '../src/entries/components/app-bars'
import { entry as navigationBar } from '../src/entries/components/navigation-bar'
import { entry as navigationDrawer } from '../src/entries/components/navigation-drawer'
import { entry as navigationRail } from '../src/entries/components/navigation-rail'
import { entry as tabs } from '../src/entries/components/tabs'
import { entry as toolbars } from '../src/entries/components/toolbars'

const ENTRIES: Entry[] = [
  appBars,
  navigationBar,
  navigationDrawer,
  navigationRail,
  tabs,
  toolbars,
]

/** Opens a Navigation entry's detail page in the compact shell. */
async function openEntry(id: string) {
  const app = await open('./playground/src/App.tsx', { clock: {} })
  await app.press(`id:entry-${id}`)
  await app.waitFor('id:detail-page')
  return app
}

describe('navigation demos', () => {
  for (const entry of ENTRIES) {
    test(`${entry.id}: every example panel matches its Demo honestly`, async () => {
      const app = await openEntry(entry.id)
      // Every Navigation entry has at least one demo, so no page placeholder.
      expect(app.shows('id:not-implemented-page')).toBe(false)
      for (const example of entry.examples) {
        expect(app.shows(`id:example-${entry.id}-${example.id}`)).toBe(true)
        const placeholder = app.shows(`id:not-implemented-${entry.id}-${example.id}`)
        expect(placeholder).toBe(example.Demo === undefined)
      }
    })
  }

  test('app bars: the small bar\'s menu action counts', async () => {
    const app = await openEntry('app-bars')
    await app.press('id:demo-appbar-small-menu')
    await app.waitFor('text:Menu pressed: 1')
  })

  test('navigation bar: pressing a destination selects it', async () => {
    const app = await openEntry('navigation-bar')
    await app.press('id:demo-navbar-search')
    await app.waitFor('text:Selected: Search')
  })

  test('navigation drawer: opening the modal and picking a destination', async () => {
    const app = await openEntry('navigation-drawer')
    await app.press('id:demo-drawer-modal-open')
    await app.waitFor('id:demo-drawer-modal')
    await app.press('id:demo-drawer-modal-item-starred')
    await app.waitFor('text:Selected: Starred')
  })

  test('navigation rail: pressing a destination selects it', async () => {
    const app = await openEntry('navigation-rail')
    await app.press('id:demo-rail-search')
    await app.waitFor('text:Selected: Search')
  })

  test('tabs: pressing a primary tab switches the content', async () => {
    const app = await openEntry('tabs')
    await app.press('id:demo-tabs-primary-text-favorites')
    await app.waitFor('text:Favorites content')
  })

  test('toolbars: expanding the horizontal toolbar reveals its labels', async () => {
    const app = await openEntry('toolbars')
    await app.press('id:demo-toolbar-horizontal-toggle')
    await app.waitFor('text:Expanded: yes')
  })
})
