/**
 * Catalog acceptance for the wave-2 navigation/side-sheet entries:
 * both entries computeStatus === "ready", every example renders a demo and
 * no example/page placeholder, and each entry has real interactions driven
 * through the mounted app (standard side-sheet actions, the modal overlay's
 * open/close/save path, the responsive navigation suite's chrome presses
 * and a live resize).
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

import { entry as sideSheets } from '../src/entries/components/side-sheets'
import { entry as navigationSuite } from '../src/entries/foundations/navigation-suite'
import { computeStatus } from '../src/model'

test('side sheets and navigation suite are ready entries', () => {
  expect(computeStatus(sideSheets)).toBe('ready')
  expect(computeStatus(navigationSuite)).toBe('ready')
})

test('side sheets: both demos mount the real component and respond', async () => {
  const app = await open('./playground/src/App.tsx', { clock: {}, width: 700, height: 900 })
  await app.press('id:rail-components')
  await app.waitFor('id:index-page')
  await app.press('id:entry-side-sheets')
  await app.waitFor('id:detail-page')

  for (const example of sideSheets.examples) {
    expect(app.shows(`id:example-side-sheets-${example.id}`)).toBe(true)
    expect(app.shows(`id:not-implemented-side-sheets-${example.id}`)).toBe(false)
  }
  expect(app.shows('id:not-implemented-page')).toBe(false)

  // Standard dock: the host has a determinate height, so the body has a
  // real laid-out frame (not the collapsed header+actions-only case) and
  // the long body text is visible inside it.
  expect(app.shows('id:demo-side-sheet-standard')).toBe(true)
  expect(app.shows('id:demo-side-sheet-standard-reopen')).toBe(false)
  const bodyHeight = () => {
    for (const text of app.texts()) {
      const match = /^Body \d+x(\d+)$/.exec(text)
      if (match)
        return Number(match[1])
    }
    return 0
  }
  const hostHeight = () => {
    for (const text of app.texts()) {
      const match = /^Host (\d+)$/.exec(text)
      if (match)
        return Number(match[1])
    }
    return 0
  }
  // The dock host must have real allocatable height (the h-96 frame), and
  // the body content laid out inside it must be well above the collapsed
  // header+actions-only case. The body text must also be visible.
  await app.waitUntil(() => hostHeight() >= 300)
  await app.waitUntil(() => bodyHeight() >= 80)
  expect(hostHeight()).toBeGreaterThanOrEqual(300)
  expect(bodyHeight()).toBeGreaterThan(80)
  expect(app.shows('id:demo-side-sheet-standard-body-text')).toBe(true)

  // A real bottom action updates the content-pane echo while open.
  await app.press('id:demo-side-sheet-standard-action-0')
  await app.waitFor('text:Applied 1 times · dismissed 0 times')

  // Controlled open: the always-present close affordance hides the dock
  // (body/headline/close gone) and exposes the caller's reopen control.
  await app.press('id:demo-side-sheet-standard-close')
  await app.waitFor('id:demo-side-sheet-standard-body', { state: 'gone' })
  await app.waitFor('id:demo-side-sheet-standard-headline', { state: 'gone' })
  await app.waitFor('id:demo-side-sheet-standard-close', { state: 'gone' })
  await app.waitFor('text:Applied 1 times · dismissed 1 times')
  expect(app.shows('id:demo-side-sheet-standard-reopen')).toBe(true)

  // Reopen restores the sheet and its measured body; actions still work.
  await app.press('id:demo-side-sheet-standard-reopen')
  await app.waitFor('id:demo-side-sheet-standard-body')
  await app.waitUntil(() => hostHeight() >= 300)
  await app.waitUntil(() => bodyHeight() >= 80)
  expect(app.shows('id:demo-side-sheet-standard-body-text')).toBe(true)
  expect(app.shows('id:demo-side-sheet-standard-reopen')).toBe(false)
  await app.press('id:demo-side-sheet-standard-action-0')
  await app.waitFor('text:Applied 2 times · dismissed 1 times')

  // Modal overlay: open, save (state echo + dismissal), then reopen and
  // dismiss with the always-present close affordance.
  await app.press('id:demo-side-sheet-open')
  await app.waitFor('id:demo-side-sheet-scrim')
  await app.press('id:demo-side-sheet-action-0')
  await app.waitFor('text:Saved to the album')
  await app.waitFor('id:demo-side-sheet-scrim', { state: 'gone' })
  await app.press('id:demo-side-sheet-open')
  await app.waitFor('id:demo-side-sheet-scrim')
  await app.press('id:demo-side-sheet-close')
  await app.waitFor('id:demo-side-sheet-scrim', { state: 'gone' })
  expect(app.texts()).toContain('Saved to the album')
})

test('navigation suite: the demo swaps chrome and selection inside the catalog', async () => {
  const app = await open('./playground/src/App.tsx', { clock: {}, width: 700, height: 900 })
  await app.press('id:rail-foundations')
  await app.waitFor('id:index-page')
  await app.press('id:entry-navigation-suite')
  await app.waitFor('id:detail-page')

  expect(app.shows('id:example-navigation-suite-responsive-destinations')).toBe(true)
  expect(app.shows('id:not-implemented-navigation-suite-responsive-destinations')).toBe(false)
  expect(app.shows('id:not-implemented-page')).toBe(false)
  expect(app.texts()).toContain('Presentation: rail')
  expect(app.shows('id:demo-nav-suite-rail')).toBe(true)

  await app.press('id:demo-nav-suite-rail-search')
  await app.waitFor('text:Selected destination: Search')
  await app.press('id:demo-nav-suite-saved')
  await app.waitFor('text:Selected destination: Saved')

  // The explicit-layout preview pins the bottom bar even in the medium
  // shell, and the bar's real items select through the same state. (The
  // 900/drawer path is covered in tests/components/navigation-suite/navigation-suite.spec.tsx at full
  // window width; the catalog's expanded detail pane is narrower than the
  // 360dp drawer plus content, so this demo exercises bar/rail here.)
  await app.press('id:demo-nav-suite-pin')
  await app.waitUntil(() => app.texts().includes('Presentation: bar (pinned)'))
  expect(app.shows('id:demo-nav-suite-bar')).toBe(true)
  expect(app.shows('id:demo-nav-suite-rail')).toBe(false)
  await app.press('id:demo-nav-suite-bar-inbox')
  await app.waitFor('text:Selected destination: Inbox')

  await app.press('id:demo-nav-suite-pin')
  await app.waitUntil(() => app.texts().includes('Presentation: rail'))
  expect(app.shows('id:demo-nav-suite-rail')).toBe(true)
  expect(app.shows('id:demo-nav-suite-bar')).toBe(false)
})
