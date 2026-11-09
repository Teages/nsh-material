/**
 * BottomSheet — the two variants (modal overlay / standard inline dock), the
 * dismissal paths (scrim, Escape, drag-to-dismiss, default handle press), the
 * drag settle-back and the dragHandle={false} anatomy.
 *
 * The md.comp.sheet.bottom rows (container color, the 28dp top corner, the
 * level1 elevations, the full-alpha drag handle, the scrim) are DECLARED in
 * `./tokens.ts`; their resolution — including the dark scheme — is the token
 * core's contract (`tests/foundation/component-tokens.spec.tsx`,
 * `material-theme.spec.tsx`) and the row addresses are guarded by
 * `tests/foundation/token-naming.spec.tsx`, so this suite no longer replays
 * them through fixture probes. What is left is the behavior a declaration
 * cannot answer, plus the DEFINITION tree's own shape (pure data).
 */

import type { CornerToken } from '../../../src/foundation/token/keys'

import { open } from 'nsh/test'
import { expect, test } from 'vitest'
import { createThemeSource, lightSys, materialRef } from '../../../src'
import {
  BOTTOM_SHEET_TOKENS,
  sheetFocusIndicator,
} from '../../../src/components/bottom-sheet/tokens'
import { cornerRadius } from '../../../src/foundation/theme/static'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

test('presses: the enabled modal sheet reports its content actions before anything else is asserted', async () => {
  const app = await open('./tests/fixtures/bottom-sheet.tsx', { clock: {} })
  await app.press('id:dx-open')
  await app.waitFor('id:mx-scrim')
  // Positive control first (checkbox false-pass precedent): an enabled
  // content action reports through its own handler (the counter bumps).
  await app.press('id:mx-act-share')
  expect(app.texts()).toContain('1')
  // Content presses never close the sheet (the caller owns open — JSON
  // behavior.dismissal): the scrim is still shown and nothing dismissed.
  expect(app.shows('id:mx-scrim')).toBe(true)
  expect(app.texts()).not.toContain('open|dismiss')
})

test('dismissal: the scrim tap and Escape both take the onDismiss path', async () => {
  const app = await open('./tests/fixtures/bottom-sheet.tsx', { clock: {} })
  // Scrim tap:
  await app.press('id:dx-open')
  await app.waitFor('id:mx-scrim')
  await app.press('id:mx-scrim')
  expect(app.texts()).toContain('open|dismiss')
  await app.waitFor('id:mx-scrim', { state: 'gone' })
  // Escape (modal + open only — the keymap when:"always" binding):
  await app.press('id:dx-open')
  await app.waitFor('id:mx-scrim')
  await app.keyboard.press('escape')
  expect(app.texts()).toContain('open|dismiss|open|dismiss')
  await app.waitFor('id:mx-scrim', { state: 'gone' })
})

test('handle: the labeled button dismisses the modal (hub: cycle presets or close)', async () => {
  const app = await open('./tests/fixtures/bottom-sheet.tsx', { clock: {} })
  await app.press('id:dx-open')
  await app.waitFor('id:mx-scrim')
  // Press via the accessibility LABEL — proves the handle is the labeled
  // button the hub a11y table requires (default label "Drag handle",
  // androidx's contentDescription string).
  await app.press('label:Drag handle')
  expect(app.texts()).toContain('open|dismiss')
  await app.waitFor('id:mx-scrim', { state: 'gone' })
})

test('a11y tree: the drag handle is the modal\'s one labeled control (role button, named)', async () => {
  const app = await open('./tests/fixtures/bottom-sheet.tsx', { clock: {} })
  await app.press('id:dx-open')
  await app.waitFor('id:mx-scrim')
  // accessibility.md §Labeling: "Label only the drag handle. The accessibility
  // role for the drag handle is 'button.'" — the scrim carries no name (it is
  // hidden from assistive tech), so the handle is the sheet's named control.
  expect(app.count('role:button[Drag handle]')).toBe(1)
  // The custom name path (the `accessibilityLabel` prop) on the standard dock.
  expect(app.count('role:button[Dock handle]')).toBe(1)
  // Activating the handle (what Space/Enter does on a focused view) dismisses
  // the modal — the hub's "… or close the sheet" arm.
  await app.press('role:button[Drag handle]')
  await app.waitFor('id:mx-scrim', { state: 'gone' })
  expect(app.texts()).toContain('open|dismiss')
})

test('back (Android): the system back button dismisses the modal sheet before the page', async () => {
  const app = await open('./tests/fixtures/bottom-sheet.tsx', { clock: {}, platform: 'android' })
  await app.press('id:dx-open')
  await app.waitFor('id:mx-scrim')
  // androidx ModalBottomSheetProperties defaults shouldDismissOnBackPress
  // (ModalBottomSheet.kt:193-195): the listener returns true, so the press
  // never reaches the page under the sheet.
  await app.back()
  await app.waitFor('id:mx-scrim', { state: 'gone' })
  expect(app.texts()).toContain('open|dismiss')
})

test('no handle: the scrim becomes the sheet\'s named dismissal control', async () => {
  const app = await open('./tests/fixtures/bottom-sheet.tsx', { clock: {} })
  await app.press('id:dx-open-nohandle')
  await app.waitFor('id:mn-scrim')
  // With the optional handle dropped there is no labeled control inside the
  // sheet, so — unlike the handle case, where the hub says "label only the
  // drag handle" — the scrim is the named AT dismissal path (iOS has no back
  // button and the scrim would otherwise be unreachable).
  expect(app.count('role:button[Dismiss sheet]')).toBe(1)
  await app.press('role:button[Dismiss sheet]')
  await app.waitFor('id:mn-scrim', { state: 'gone' })
  expect(app.texts().join('|')).toContain('open-nohandle|dismiss-nohandle')
})

/** The fixture's measured content top (`top:<y>`), or NaN before the first measure. */
function contentTop(app: { texts: () => string[] }): number {
  const hit = app.texts().find(t => t.startsWith('top:'))
  return hit === undefined
    ? Number.NaN
    : Number(hit.slice('top:'.length))
}

test('anchors: the handle grows the sheet to the expanded anchor without closing', async () => {
  const app = await open('./tests/fixtures/bottom-sheet.tsx', { clock: {} })
  await app.press('id:dx-open-tall')
  await app.waitFor('id:tall')
  // The partial anchor — guidelines.md §Modal: "the initial vertical position
  // of modal bottom sheets is capped at 50% of the screen height".
  await app.press('id:tall-measure')
  await app.waitUntil(() => contentTop(app) >= 0)
  const partial = contentTop(app)
  // The handle cycles to the expanded anchor (guidelines.md §Expansion:
  // "Selecting the drag handle should toggle through preset heights or close
  // the sheet") — the bottom-anchored card grows upward, so the content's page
  // position moves up.
  await app.press('id:tall-handle')
  await app.press('id:tall-measure')
  await app.waitUntil(() => contentTop(app) < partial)
  // Cycling is not the close arm: the sheet is still up.
  expect(app.shows('id:tall')).toBe(true)
  // … and the next press returns to the partial anchor.
  await app.press('id:tall-handle')
  await app.press('id:tall-measure')
  await app.waitUntil(() => contentTop(app) === partial)
})

test('scrolling: the body scrolls inside the partial anchor and the handle stays put', async () => {
  const app = await open('./tests/fixtures/bottom-sheet.tsx', { clock: {} })
  await app.press('id:dx-open-tall')
  await app.waitFor('id:tall')
  await app.press('id:tall-measure')
  await app.waitUntil(() => contentTop(app) >= 0)
  const before = contentTop(app)
  // guidelines.md §Behavior: "Bottom sheets should be scrollable when their
  // content exceeds the initial viewable height" — the content moves inside the
  // anchored body rather than the sheet growing.
  await app.scroll('id:tall-body', 320)
  await app.press('id:tall-measure')
  await app.waitUntil(() => contentTop(app) < before)
  // The handle sits outside the Scroll and stays reachable.
  expect(app.shows('id:tall-handle')).toBe(true)
})

test('a sheet without onDismiss refuses Escape and the system back', async () => {
  const app = await open('./tests/fixtures/bottom-sheet.tsx', { clock: {}, platform: 'android' })
  await app.press('id:dx-open-stub')
  await app.waitFor('id:stub')
  // The caller's gate refuses both native attempts: no onDismiss, no close.
  await app.keyboard.press('escape')
  await app.waitFor('id:stub')
  await app.back()
  await app.waitFor('id:stub')
  expect(app.texts()).toContain('Stubborn sheet')
})

test('drag: a downward drag dismisses; an upward drag settles back', async () => {
  const app = await open('./tests/fixtures/bottom-sheet.tsx', { clock: {} })
  // Downward drag: the synthetic drag releases at ~10pt/frame (≈600pt/s),
  // which alone passes SWIPE_DISMISS_VELOCITY (500), and 100pt also
  // passes the distance criterion on the demo card's height (both
  // ./motion engineering constants — the spec sets no numbers).
  await app.press('id:dx-open')
  await app.waitFor('id:mx-scrim')
  await app.drag('id:mx', { y: 100 })
  expect(app.texts()).toContain('open|dismiss')
  await app.waitFor('id:mx-scrim', { state: 'gone' })
  // Upward drag: neither criterion can fire — the panEnd settles the
  // card back on the default spatial spring and nothing dismisses.
  await app.press('id:dx-open')
  await app.waitFor('id:mx-scrim')
  await app.drag('id:mx', { y: -80 })
  expect(app.shows('id:mx-scrim')).toBe(true)
  expect(app.texts()).toContain('open|dismiss|open')
  expect(app.texts()).not.toContain('open|dismiss|open|dismiss')
})

test('variants: the standard dock ignores open and has no dismissal machinery; dragHandle={false} drops the handle', async () => {
  const app = await open('./tests/fixtures/bottom-sheet.tsx', { clock: {} })
  // Standard dock: rendered inline with open={false} (the drawer's
  // standard ruling), no scrim, and its content reports presses.
  expect(app.shows('id:sd')).toBe(true)
  expect(app.shows('id:sd-scrim')).toBe(false)
  await app.press('id:sd-act')
  expect(app.texts()).toContain('1')
  // Its handle has NO default dismissal (an inline dock has nothing to
  // dismiss) — only the onHandlePress override speaks; the dock stays.
  await app.press('id:sd-handle')
  expect(app.texts()).toContain('std-handle')
  expect(app.shows('id:sd')).toBe(true)
  // No-handle modal: the handle row is gone (the hub marks it optional);
  // the scrim/Escape paths still dismiss.
  await app.press('id:dx-open-nohandle')
  await app.waitFor('id:mn-scrim')
  expect(app.shows('id:mn')).toBe(true)
  expect(app.shows('id:mn-handle')).toBe(false)
  await app.press('id:mn-scrim')
  // The demo joins the event log into ONE text row — match the joined row.
  expect(app.texts().join('|')).toContain('open-nohandle|dismiss-nohandle')
  await app.waitFor('id:mn-scrim', { state: 'gone' })
})

test('geometry: the container and handle rows are component tokens (28dp top corner, 32×4 handle)', () => {
  // The container color/shape and both elevation rows are component TOKENS
  // (comp.sheet.bottom.docked.*).
  const def = BOTTOM_SHEET_TOKENS as {
    docked: {
      container: { shape: string }
      modal: { container: { elevation: (md: never) => unknown } }
      standard: { container: { elevation: (md: never) => unknown } }
      dragHandle: { width: number, height: number, color: unknown }
    }
  }
  // The 28dp top corner is the token's corner row (extra-large = 28).
  expect(def.docked.container.shape).toBe('extraLarge')
  expect(cornerRadius(def.docked.container.shape as CornerToken, 640)).toBe(28)
  // BOTH variants rest at level1 (the set's modal AND standard rows).
  expect(typeof def.docked.modal.container.elevation).toBe('function')
  expect(typeof def.docked.standard.container.elevation).toBe('function')
  // The handle's width/height/color are token rows; the pill radius is the
  // androidx clamp of the 28dp handle shape over the 4dp height.
  expect(def.docked.dragHandle.width).toBe(32)
  expect(def.docked.dragHandle.height).toBe(4)
  expect(typeof def.docked.dragHandle.color).toBe('function')
  expect(cornerRadius('full', def.docked.dragHandle.height)).toBe(2)
})

test('focus indicator: the unpublished sys values draw no ring; an assigned thickness/offset is consumed by the outline channel', () => {
  const defaults = componentTokenTree(BOTTOM_SHEET_TOKENS, BASE, 'sheet.bottom')
  expect(sheetFocusIndicator(defaults)).toEqual({})
  const stub = {
    focus: {
      indicator: {
        thickness: () => 3,
        offset: () => 2,
        color: () => '#6750a4',
      },
    },
  }
  expect(sheetFocusIndicator(stub as Parameters<typeof sheetFocusIndicator>[0])).toEqual({
    outlineWidth: 3,
    outlineOffset: 2,
    outlineColor: '#6750a4',
    outlineStyle: 'solid',
  })
})
