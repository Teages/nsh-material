/**
 * Containment batch: each entry with interactive demos responds to a real
 * press (sheets, cards, dialogs, lists).
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

import { backToIndex, openEntry } from '../src/containment-helpers'

test('the interactive containment demos respond to presses', async () => {
  const app = await open('./playground/src/App.tsx', { clock: {} })

  // Bottom sheets: open the modal sheet and choose a row.
  await openEntry(app, 'bottom-sheets')
  await app.press('id:demo-sheet-modal-open')
  await app.waitFor('id:demo-sheet-modal')
  await app.press('id:demo-sheet-modal-share')
  await app.waitFor('text:Shared')
  await backToIndex(app)

  // Cards: the clickable filled card counts presses.
  await openEntry(app, 'cards')
  await app.press('id:demo-card-filled-clickable')
  await app.waitFor('text:Pressed 1 time')
  await backToIndex(app)

  // Dialogs: open the basic dialog and confirm.
  await openEntry(app, 'dialogs')
  await app.press('id:demo-dialog-basic-open')
  await app.waitFor('id:demo-dialog-basic')
  await app.press('id:demo-dialog-basic-confirm')
  await app.waitFor('text:Item deleted')
  await app.waitFor('id:demo-dialog-basic', { state: 'gone' })
  // Custom content: the form field accepts typing and reports it on save.
  await app.press('id:demo-dialog-custom-open')
  await app.waitFor('id:demo-dialog-custom-field')
  await app.type('id:demo-dialog-custom-field', 'Ada')
  await app.press('id:demo-dialog-custom-confirm')
  await app.waitFor('text:Saved “Ada”')
  await backToIndex(app)

  // Divider: no interactive part — the two horizontal rules are present.
  await openEntry(app, 'divider')
  expect(app.shows('id:demo-divider-full')).toBe(true)
  expect(app.shows('id:demo-divider-inset-start')).toBe(true)
  expect(app.shows('id:demo-divider-inset-both')).toBe(true)
  await backToIndex(app)

  // Lists: the row press, the child action, and multi-selection.
  await openEntry(app, 'lists')
  await app.press('id:demo-list-clickable-mail')
  await app.waitFor('text:Last pressed: Welcome aboard')
  await app.press('id:demo-list-child-action')
  await app.waitFor('text:Action pressed 1 times')
  await app.press('id:demo-list-child-row')
  await app.waitFor('text:Row pressed 1 times')
  await app.press('id:demo-list-multi-archive')
  await app.waitFor('id:demo-list-multi-status')
  await app.press('id:demo-list-single-archive')
  await app.waitFor('text:Selected: archive')
  await backToIndex(app)
})
