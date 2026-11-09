/**
 * INTERACTION evidence for the dialog family: the enabled action press paths
 * with counters (positive control FIRST), the two dismissal paths (scrim tap /
 * Escape — the latter also while a form field holds the keyboard focus) plus
 * the card's press-swallow, the card's group label (the headline), the anatomy dialog
 * (icon NAME slot, divider, form slot, a DISABLED confirming action that
 * refuses presses) and the full-screen surface's header chrome plus its
 * save/close/Escape routing on the fixture's own event log.
 *
 * The declared side — `md.comp.dialog.*` / `md.comp.full-screen-dialog.*`
 * colors, typescale columns, container shapes and the androidx scrim alpha —
 * IS the specification in `src/components/dialog/tokens.ts`: resolution is the
 * token core's contract (`tests/foundation/component-tokens.spec.tsx`,
 * `material-theme.spec.tsx`), the row ADDRESSES are walked once, globally, by
 * `tests/foundation/token-naming.spec.tsx`, and painted pixels stay with
 * `tools/catalog-visual.mts`. So nothing here probes a color. The catalog
 * app's own full-screen open/save/close path lives in
 * dialog-fullscreen.spec.tsx.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

test('presses: the enabled actions report first (positive control), then close the dialog', async () => {
  const app = await open('./tests/fixtures/dialog.tsx', { clock: {} })
  await app.press('id:dx-open')
  await app.waitFor('id:mx')
  // Positive control first (checkbox false-pass precedent): the confirm
  // action reports through its handler (counter + event) and closes.
  await app.press('id:mx-confirm')
  expect(app.texts()).toContain('1')
  expect(app.texts()).toContain('open|confirm')
  await app.waitFor('id:mx', { state: 'gone' })
  // The dismiss action reports too (left of confirm, its own path).
  await app.press('id:dx-open')
  await app.waitFor('id:mx')
  await app.press('id:mx-dismiss')
  expect(app.texts()).toContain('open|confirm|open|dismiss-action')
  await app.waitFor('id:mx', { state: 'gone' })
})

test('dismissal: the scrim tap and Escape walk onDismiss; a press inside the card does not', async () => {
  const app = await open('./tests/fixtures/dialog.tsx', { clock: {} })
  // A press INSIDE the card that is not an action does not dismiss: the
  // form probe takes it (the backdrop is a sibling, not an ancestor).
  await app.press('id:dx-anatomy-open')
  await app.waitFor('id:ax')
  await app.press('id:ax-press-probe')
  expect(app.shows('id:ax')).toBe(true)
  expect(app.texts()).toContain('anatomy-open')
  await app.keyboard.press('escape')
  await app.waitFor('id:ax', { state: 'gone' })
  // Scrim tap (the backdrop's dismissal path):
  await app.press('id:dx-open')
  await app.waitFor('id:mx')
  await app.press('id:mx-scrim')
  expect(app.texts().join('|')).toContain('open|dismiss')
  await app.waitFor('id:mx', { state: 'gone' })
  // Escape (the when:"always" keymap binding, open only):
  await app.press('id:dx-open')
  await app.waitFor('id:mx')
  await app.keyboard.press('escape')
  expect(app.texts().join('|')).toContain('open|dismiss|open|dismiss')
  await app.waitFor('id:mx', { state: 'gone' })
  expect(app.shows('id:mx-scrim')).toBe(false)
  // A REMOUNTED scrim still dismisses: this third cycle goes through the
  // scrim again (not Escape), so a press handler that only survived the
  // first mount would leave the reopened overlay dead while Escape kept
  // working.
  await app.press('id:dx-open')
  await app.waitFor('id:mx')
  await app.press('id:mx-scrim')
  await app.waitFor('id:mx', { state: 'gone' })
  expect(app.texts().join('|')).toContain('open|dismiss|open|dismiss|open|dismiss')
})

test('a11y: the card names the dialog with the headline (the scrim stays out); Escape fires while a form field holds the focus', async () => {
  const app = await open('./tests/fixtures/dialog.tsx', { clock: {} })
  expect(app.shows('label:Reset settings?')).toBe(false)
  await app.press('id:dx-open')
  await app.waitFor('id:mx')
  // accessibility.md: 'The accessibility label for a dialog is typically
  // the same as the dialog's title or headline'. nsh has no dialog /
  // alertdialog role (the UNIMPLEMENTED note in ./dialog/index.tsx), so the
  // card is a named `group`; the scrim is the backdrop and is out of the
  // tree (no role, no label of its own).
  expect(app.shows('role:group[Reset settings?]')).toBe(true)
  expect(app.count('label:Reset settings?')).toBe(1)
  expect(app.shows('role:alert')).toBe(false)
  await app.press('id:mx-scrim')
  await app.waitFor('id:mx', { state: 'gone' })
  // Escape-while-editing (the whole point of when:"always"): the anatomy
  // dialog's form field takes the focus, and Escape STILL dismisses.
  await app.press('id:dx-anatomy-open')
  await app.waitFor('id:ax')
  await app.type('id:ax-field', 'Road trip')
  await app.keyboard.press('escape')
  // The demo joins the event log into ONE text row — match the joined row.
  expect(app.texts().join('|')).toContain('anatomy-open|anatomy-dismiss')
  await app.waitFor('id:ax', { state: 'gone' })
})

test('anatomy: icon NAME slot, divider, form slot — and the DISABLED confirming action refuses presses', async () => {
  const app = await open('./tests/fixtures/dialog.tsx', { clock: {} })
  await app.press('id:dx-anatomy-open')
  await app.waitFor('id:ax')
  // The icon name renders in the slot (Canvas — presence only); the
  // divider sits above the actions; the form TextField takes input.
  expect(app.shows('id:ax-icon')).toBe(true)
  expect(app.shows('id:ax-divider')).toBe(true)
  expect(app.texts()).toContain('Delete project?')
  await app.type('id:ax-field', 'Road trip')
  expect(app.value('id:ax-field')).toBe('Road trip')
  // The hub guidelines disable CONFIRMING actions until a choice is made
  // (dismissive never): the confirm refuses presses — the press rejects
  // and no event/counter moves — while the dismiss action still works.
  expect(app.enabled('id:ax-confirm')).toBe(false)
  await expect(() => app.press('id:ax-confirm')).rejects.toThrow()
  expect(app.shows('id:ax')).toBe(true)
  expect(app.texts()).not.toContain('anatomy-open|anatomy-confirm')
  await app.press('id:ax-dismiss')
  expect(app.texts()).toContain('anatomy-open|anatomy-dismiss-action')
  await app.waitFor('id:ax', { state: 'gone' })
})

test('full-screen: header chrome, the save action commits and both dismissal paths route the event log', async () => {
  const app = await open('./tests/fixtures/dialog.tsx', { clock: {} })
  await app.press('id:dx-full-open')
  await app.waitFor('id:fx')
  // The header chrome exists (the close icon, the divider rule).
  expect(app.shows('id:fx-header')).toBe(true)
  expect(app.shows('label:Close')).toBe(true)
  expect(app.shows('id:fx-divider')).toBe(true)
  // The header action commits and closes.
  await app.press('id:fx-confirm')
  await app.waitFor('id:fx', { state: 'gone' })
  expect(app.texts()).toContain('full-open|full-save')
  // The close icon dismisses.
  await app.press('id:dx-full-open')
  await app.waitFor('id:fx')
  await app.press('id:fx-close')
  await app.waitFor('id:fx', { state: 'gone' })
  // Escape dismisses too (when:"always").
  await app.press('id:dx-full-open')
  await app.waitFor('id:fx')
  await app.keyboard.press('escape')
  await app.waitFor('id:fx', { state: 'gone' })
  expect(app.texts()).toContain('full-open|full-save|full-open|full-dismiss|full-open|full-dismiss')
})

test('back (Android): the system back button dismisses the dialog before the page stack', async () => {
  const app = await open('./tests/fixtures/dialog.tsx', { clock: {}, platform: 'android' })
  await app.press('id:dx-open')
  await app.waitFor('id:mx')
  // The back listener returns true: the app under the dialog must not pop.
  // (The fixtures host no stack; the dismiss event proves the listener ran.)
  await app.back()
  await app.waitFor('id:mx', { state: 'gone' })
  expect(app.texts()).toContain('open|dismiss')
})
