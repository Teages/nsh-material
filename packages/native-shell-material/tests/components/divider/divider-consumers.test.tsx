/**
 * Standalone-divider migration: a registered `comp.divider` override must be
 * consumed by the REAL rules embedded in Menu, Dialog, FullScreenDialog and
 * the NavigationDrawer. The fixture reports each actual Divider's onLayout
 * frame, so these assertions read rendered geometry, not a resolver mirror.
 * The color/thickness leaves have no second home: the old
 * `comp.menu.divider.*`, `comp.dialog.withDivider.divider.*` and
 * `comp.fullScreenDialog.withDivider.divider.*` trees are deleted.
 */

import { expect, open, test } from 'nsh/test'

test('Menu and NavigationDrawer rules consume the registered comp.divider thickness', async () => {
  const app = await open('../../../../../playground/tests/fixtures/divider-consumers.tsx', { clock: {} })
  await app.waitFor('id:d-menu')
  await app.waitFor('text:menu-5')
  expect(app.shows('id:d-menu-divider')).toBe(true)
  await app.waitFor('text:drawer-5')
  expect(app.shows('id:d-drawer-divider')).toBe(true)
  // The override object is live on the SAME mounted tree: toggling it
  // re-resolves both embedded Divider thicknesses without a reopen.
  await app.press('id:d-toggle')
  await app.waitFor('text:menu-2')
  await app.waitFor('text:drawer-2')
})

test('Dialog and FullScreenDialog rules consume the same registered comp.divider leaves', async () => {
  const app = await open('../../../../../playground/tests/fixtures/divider-consumers.tsx', { clock: {} })
  await app.press('id:d-open')
  await app.waitFor('id:d-dialog')
  await app.waitFor('text:dialog-5')
  expect(app.shows('id:d-dialog-divider')).toBe(true)
  // Same mount: the dialog's actual rule follows the live override.
  await app.press('id:d-toggle-dialog')
  await app.waitFor('text:dialog-2')
  await app.press('id:d-dialog-confirm')
  await app.waitFor('id:d-dialog', { state: 'gone' })
  await app.press('id:d-open-full')
  await app.waitFor('id:d-full')
  await app.waitFor('text:full-2')
  expect(app.shows('id:d-full-divider')).toBe(true)
  // Same mount: the full-screen rule follows too.
  await app.press('id:d-toggle-full')
  await app.waitFor('text:full-5')
  await app.press('id:d-full-close')
  await app.waitFor('id:d-full', { state: 'gone' })
})
