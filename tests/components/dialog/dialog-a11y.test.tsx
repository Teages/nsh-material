/**
 * Dialogs — the accessibility-tree contract: the basic card is an alert
 * dialog named by its headline, the full-screen surface is a dialog named
 * by its header headline, the scrim is a backdrop (named Dismiss, hidden
 * from the platform trees), the actions are buttons, and the decorative
 * icon is hidden.
 *
 * EVIDENCE BOUNDARY: nsh's test API reads roles, labels and the enabled state,
 * not `accessibilityState` and not the `setAccessibilityFocus` command — the
 * initial focus (first action / the form's field / the full-screen close
 * button) is verified in the live web DOM by `tools/probe-menu-a11y.mts`.
 * Nothing here replays a token row or a painted color.
 */

import { expect, open, test } from 'nsh/test'

test('a11y: the basic card is the named alert dialog; the scrim is named Dismiss', async () => {
  const app = await open('../../fixtures/dialog.tsx', { clock: {} })
  expect(app.shows('role:alertdialog[Reset settings?]')).toBe(false)
  await app.press('id:dx-open')
  await app.waitFor('id:mx')
  // The headline names the alert dialog (accessibility.md §Labeling
  // elements; no aria-labelledby). Exactly one view carries the name — the
  // card, not the scrim.
  expect(app.shows('role:alertdialog[Reset settings?]')).toBe(true)
  expect(app.count('label:Reset settings?')).toBe(1)
  // A pressable with no role is a button on web, so the backdrop carries the
  // name "Dismiss" while accessibilityElementsHidden keeps it out of the
  // accessibility trees (role: queries skip hidden subtrees too); label: still
  // reads the prop and the view stays mounted for outside presses.
  expect(app.shows('role:alert')).toBe(false)
  expect(app.count('label:Dismiss')).toBe(1)
  expect(app.shows('role:button[Dismiss]')).toBe(false)
  expect(app.shows('id:mx-scrim')).toBe(true)
  // The actions are ordinary buttons with their visible labels
  // (accessibility.md §Labeling elements: contained components follow their
  // own guidelines).
  expect(app.shows('role:button[Cancel]')).toBe(true)
  expect(app.shows('role:button[Reset]')).toBe(true)
})

test('a11y: the anatomy dialog keeps its field and disabled confirm in the action tree', async () => {
  const app = await open('../../fixtures/dialog.tsx', { clock: {} })
  await app.press('id:dx-anatomy-open')
  await app.waitFor('id:ax')
  expect(app.shows('role:alertdialog[Delete project?]')).toBe(true)
  expect(app.shows('id:ax-field')).toBe(true)
  expect(app.shows('id:ax-icon')).toBe(true)
  // The confirming action is disabled until a choice is made; the dismissive
  // one is never disabled (guidelines §Buttons).
  expect(app.enabled('id:ax-confirm')).toBe(false)
  expect(app.enabled('id:ax-dismiss')).toBe(true)
})

test('a11y: the full-screen surface is named by its header headline and its controls label themselves', async () => {
  const app = await open('../../fixtures/dialog.tsx', { clock: {} })
  await app.press('id:dx-full-open')
  await app.waitFor('id:fx')
  expect(app.shows('role:dialog[Edit profile]')).toBe(true)
  expect(app.shows('role:button[Close]')).toBe(true)
  expect(app.shows('role:button[Save]')).toBe(true)
  expect(app.shows('id:fx-field')).toBe(true)
})
