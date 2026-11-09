/**
 * Dialogs — the accessibility-tree contract: the card is the named dialog
 * container (the headline is the label; nsh has no dialog/alertdialog role,
 * see the UNIMPLEMENTED note in ./dialog/index.tsx), the scrim is a backdrop
 * and not part of the tree, the actions are buttons, the decorative icon is
 * hidden, and the full-screen surface is named by its header headline.
 *
 * EVIDENCE BOUNDARY: nsh's test API reads roles, labels and the enabled state,
 * not `accessibilityState` and not the `setAccessibilityFocus` command — the
 * initial focus (first action / the form's field / the full-screen close
 * button) is verified in the live web DOM by `tools/probe-menu-a11y.mts`.
 * Nothing here replays a token row or a painted color.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

test('a11y: the basic card is the named dialog; the scrim adds no role or name', async () => {
  const app = await open('./tests/fixtures/dialog.tsx', { clock: {} })
  expect(app.shows('role:group[Reset settings?]')).toBe(false)
  await app.press('id:dx-open')
  await app.waitFor('id:mx')
  // The headline names the container (the nsh label channel; no
  // aria-labelledby). Exactly one view carries the name — the card, not the
  // scrim.
  expect(app.shows('role:group[Reset settings?]')).toBe(true)
  expect(app.count('label:Reset settings?')).toBe(1)
  // The old `role="alert"` on the scrim is gone (nsh has no dialog role; an
  // alert is a live region, not the backdrop).
  expect(app.shows('role:alert')).toBe(false)
  // The actions are ordinary buttons with their visible labels
  // (accessibility.md §Labeling elements: contained components follow their
  // own guidelines).
  expect(app.shows('role:button[Cancel]')).toBe(true)
  expect(app.shows('role:button[Reset]')).toBe(true)
})

test('a11y: the anatomy dialog keeps its field and disabled confirm in the action tree', async () => {
  const app = await open('./tests/fixtures/dialog.tsx', { clock: {} })
  await app.press('id:dx-anatomy-open')
  await app.waitFor('id:ax')
  expect(app.shows('role:group[Delete project?]')).toBe(true)
  expect(app.shows('id:ax-field')).toBe(true)
  expect(app.shows('id:ax-icon')).toBe(true)
  // The confirming action is disabled until a choice is made; the dismissive
  // one is never disabled (guidelines §Buttons).
  expect(app.enabled('id:ax-confirm')).toBe(false)
  expect(app.enabled('id:ax-dismiss')).toBe(true)
})

test('a11y: the full-screen surface is named by its header headline and its controls label themselves', async () => {
  const app = await open('./tests/fixtures/dialog.tsx', { clock: {} })
  await app.press('id:dx-full-open')
  await app.waitFor('id:fx')
  expect(app.shows('role:group[Edit profile]')).toBe(true)
  expect(app.shows('role:button[Close]')).toBe(true)
  expect(app.shows('role:button[Save]')).toBe(true)
  expect(app.shows('id:fx-field')).toBe(true)
})
