/**
 * BottomSheet — the two variants (modal overlay / standard inline dock), the
 * dismissal paths (scrim, Escape, drag-to-dismiss, default handle press), the
 * drag settle-back and the dragHandle={false} anatomy.
 *
 * The md.comp.sheet.bottom rows (container color, the 28dp top corner, the
 * level1 elevations, the full-alpha drag handle, the scrim) are DECLARED in
 * `./tokens.ts`; their resolution — including the dark scheme — is the token
 * core's contract (`tests/foundation/component-tokens.test.tsx`,
 * `material-theme.test.tsx`) and the row addresses are guarded by
 * `tests/foundation/token-naming.test.tsx`, so this suite no longer replays
 * them through fixture probes. What is left is the behavior a declaration
 * cannot answer, plus the DEFINITION tree's own shape (pure data).
 */

import type { SheetSurfaceModel } from '../../../src/components/bottom-sheet/surface-model'
import type { SheetAnchor } from '../../../src/components/bottom-sheet/types'
import type { CornerToken } from '../../../src/foundation/token/keys'

import { signal } from 'nsh'
import { expect, open, test } from 'nsh/test'
import { createThemeSource, lightSys, materialRef } from '../../../src'
import { bottomSheetDragTarget } from '../../../src/components/bottom-sheet'
import { createSheetSurfaceGesture } from '../../../src/components/bottom-sheet/gesture'
import {
  BOTTOM_SHEET_TOKENS,
  sheetFocusIndicator,
} from '../../../src/components/bottom-sheet/tokens'
import { cornerRadius } from '../../../src/foundation/theme/static'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

test('presses: the enabled modal sheet reports its content actions before anything else is asserted', async () => {
  const app = await open('../../fixtures/bottom-sheet.tsx', { clock: {} })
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
  const app = await open('../../fixtures/bottom-sheet.tsx', { clock: {} })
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
  const app = await open('../../fixtures/bottom-sheet.tsx', { clock: {} })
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
  const app = await open('../../fixtures/bottom-sheet.tsx', { clock: {} })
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
  const app = await open('../../fixtures/bottom-sheet.tsx', { clock: {}, platform: 'android' })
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
  const app = await open('../../fixtures/bottom-sheet.tsx', { clock: {} })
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

test('anchors: the handle cycles partial ↔ expanded (the dismiss request reveals the anchor)', async () => {
  const app = await open('../../fixtures/bottom-sheet.tsx', { clock: {} })
  // The offset model keeps the card's LAYOUT height constant (an anchor is a
  // translate), so the anchor state is observed through the pinned dismissal
  // rule instead of a page position: a request at PARTIAL dismisses, and a
  // request at EXPANDED only collapses (androidx settleToDismiss,
  // ModalBottomSheet.kt:125-133).
  await app.press('id:dx-open-tall')
  await app.waitFor('id:tall')
  await app.keyboard.press('escape')
  await app.waitFor('id:tall', { state: 'gone' })
  expect(app.texts().some(text => text.includes('dismiss-tall'))).toBe(true)
  // The handle's first press moves to the expanded anchor (guidelines
  // §Expansion "Selecting the drag handle should toggle through preset
  // heights or close the sheet") — the next request only collapses it.
  await app.press('id:dx-open-tall')
  await app.waitFor('id:tall')
  await app.press('id:tall-handle')
  await app.keyboard.press('escape')
  await app.waitFor('id:tall')
  // Collapsing is not closing: the sheet is still up.
  expect(app.shows('id:tall')).toBe(true)
  // …and a second request at the partial anchor dismisses it.
  await app.keyboard.press('escape')
  await app.waitFor('id:tall', { state: 'gone' })
})

test('scrolling: the body scrolls inside the partial anchor and the handle stays put', async () => {
  const app = await open('../../fixtures/bottom-sheet.tsx', { clock: {} })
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
  const app = await open('../../fixtures/bottom-sheet.tsx', { clock: {}, platform: 'android' })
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
  const app = await open('../../fixtures/bottom-sheet.tsx', { clock: {} })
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

test('drag anchors: the pinned computeTarget rule over the real anchor offsets (56dp / 125dp·s⁻¹)', () => {
  // Independently derived from androidx's AnchoredDraggable.computeTarget (the
  // pinned commit's `AnchoredDraggable.kt` ~1485-1525, `closestAnchor`
  // ~1633-1650) with SheetDefaults' CONSTANT 56dp positional / 125dp·s⁻¹
  // velocity thresholds (SheetDefaults.kt:577-579; `rememberSheetState` passes
  // them, `:727-760`). Offsets grow downwards: Expanded 0 < Partial 422 <
  // Hidden 844 (the tall fixture's 50%-cap partial in an 844pt window).
  const tall = { expanded: 0, partial: 422, hidden: 844 }
  const at = (offset: number, velocityY: number, current: 'expanded' | 'partial' = 'partial') =>
    bottomSheetDragTarget({
      anchors: tall,
      current,
      offset,
      velocityY,
    })
  // velocity 0: the closest anchor by ABSOLUTE distance, no directionality (a
  // release resting near Partial settles even though an offset-sign rule would
  // have switched).
  expect(at(430, 0)).toBe('settle') // 8 from Partial
  expect(at(100, 0)).toBe('expanded') // 100 from Expanded, 322 from Partial
  expect(at(845, 0, 'expanded')).toBe('dismiss') // past Partial, nearest Hidden
  // |velocity| >= 125: the nearest anchor in the velocity's direction from the
  // released offset.
  expect(at(400, 200)).toBe('settle') // down: nearest >= 400 is Partial (current)
  expect(at(500, 600)).toBe('dismiss') // down past Partial → Hidden
  expect(at(400, -200, 'expanded')).toBe('settle') // up: nothing below 400 but Expanded
  expect(at(500, -600)).toBe('settle') // up: nearest <= 500 is Partial (current)
  // A sub-threshold velocity pointing back towards the current anchor: the
  // measuring start is that anchor, so a short distance settles...
  expect(at(400, -30)).toBe('settle') // 22 from Partial < 56 → stay
  // ...while a longer one still crosses (`relative` >= the CONSTANT 56).
  expect(at(100, -50)).toBe('expanded') // 322 from Partial >= 56 → up to Expanded
  expect(at(530, 50, 'expanded')).toBe('dismiss') // 108 from Partial >= 56 → next down
  // The anchor the velocity comes FROM is the measuring start (left when
  // moving down, right when moving up), so the same offset resolves by side.
  expect(at(400, 30)).toBe('settle') // from Expanded (left): 400 >= 56 → Partial (current)
  expect(at(350, 30)).toBe('settle') // from Expanded: 350 >= 56 → Partial (current)
  expect(at(350, -30, 'expanded')).toBe('settle') // from Partial (right): 72 >= 56 → Expanded (current)
  // Dragged past a neighbouring anchor: left/right become Partial/Hidden, so a
  // sub-threshold downward release from beyond Partial reaches Hidden.
  expect(at(600, 30)).toBe('dismiss')
  // The anchor DISTANCES matter: the same release resolves differently on a
  // sheet whose partial anchor is nearer (100 instead of 422).
  const near = { expanded: 0, partial: 100, hidden: 844 }
  expect(bottomSheetDragTarget({
    anchors: near,
    current: 'expanded',
    offset: 60,
    velocityY: 30,
  }))
    .toBe('partial') // 60 from Partial >= 56 → next down
  expect(at(60, 30, 'expanded')).toBe('partial')
  // Single-anchor modal (no partial): upward settles, downward takes Hidden.
  const single = { expanded: 0, hidden: 844 }
  expect(bottomSheetDragTarget({
    anchors: single,
    current: 'expanded',
    offset: 100,
    velocityY: -600,
  }))
    .toBe('settle')
  expect(bottomSheetDragTarget({
    anchors: single,
    current: 'expanded',
    offset: 100,
    velocityY: 600,
  }))
    .toBe('dismiss')
  // The inline dock has NO Hidden anchor: a downward release past its collapsed
  // anchor only reaches the collapsed anchor (it never dismisses).
  expect(bottomSheetDragTarget({
    anchors: { expanded: 0, partial: 120 },
    current: 'partial',
    offset: 300,
    velocityY: 600,
  })).toBe('settle')
  // Total: NaN counts as 0 (an offset of 0 is the Expanded anchor, so the
  // closest-anchor rule lands there); an offset outside the anchor range clamps
  // to the end anchor instead of throwing.
  expect(at(Number.NaN, Number.NaN)).toBe('expanded')
  expect(at(2000, 0, 'expanded')).toBe('dismiss')
})

test('drag anchors (interaction): an upward drag expands, a request only collapses, and a second request dismisses', async () => {
  const app = await open('../../fixtures/bottom-sheet.tsx', { clock: {} })
  // From the partial anchor, a drag UP past the pinned 56dp threshold settles
  // on the expanded anchor: the request that follows only COLLAPSES it.
  await app.press('id:dx-open-tall')
  await app.waitFor('id:tall')
  await app.drag('id:tall-handle', { y: -80 })
  await app.keyboard.press('escape')
  await app.waitFor('id:tall')
  expect(app.shows('id:tall')).toBe(true)
  // A downward drag from the expanded anchor goes back to partial (still not a
  // dismissal)…
  await app.drag('id:tall-handle', { y: 80 })
  await app.keyboard.press('escape')
  await app.waitFor('id:tall', { state: 'gone' })
  expect(app.texts().some(text => text.includes('dismiss-tall'))).toBe(true)
  // …and from the partial anchor an upward drag above the threshold expands
  // again, so the scrim press only collapses it (the same request path).
  await app.press('id:dx-open-tall')
  await app.waitFor('id:tall')
  await app.drag('id:tall-handle', { y: -100 })
  // The scrim element's centre is covered by the expanded card (the headless
  // press lands on the element's centre), so the same request path is driven
  // through Escape — both enter `requestDismiss`.
  await app.keyboard.press('escape')
  await app.waitFor('id:tall')
  expect(app.shows('id:tall')).toBe(true)
})

test('standard dock anchors: peekHeight gives collapsed/expanded, the handle press and a drag toggle them', async () => {
  const app = await open('../../fixtures/bottom-sheet.tsx', { clock: {} })
  // Initially COLLAPSED (androidx BottomSheetScaffold's PartiallyExpanded
  // initial state): the reported anchor says collapsed and the tail row is
  // clipped by the peek height.
  const height = () => app.layout('id:sd-anchored')?.height
  expect(app.texts()).toContain('anchored: collapsed')
  expect(height()).toBe(56)
  // The handle press expands (guidelines §Expansion "Selecting the drag handle
  // should toggle through preset heights"): the report flips and the dock grows
  // to its natural content height (handle 48 + row 24 + spacer 200 + row 24).
  await app.press('label:Anchored dock handle')
  await app.waitFor('text:anchored: expanded')
  await app.waitUntil(() => height() === 296)
  // A second press collapses it again.
  await app.press('label:Anchored dock handle')
  await app.waitFor('text:anchored: collapsed')
  await app.waitUntil(() => height() === 56)
  // A drag UP past the 56dp threshold expands through the same pinned rule…
  await app.drag('id:sd-anchored-handle', { y: -80 })
  await app.waitFor('text:anchored: expanded')
  await app.waitUntil(() => height() === 296)
  // …and a drag DOWN returns to the collapsed peek anchor (the inline dock has
  // no Hidden anchor, so it never dismisses).
  await app.drag('id:sd-anchored-handle', { y: 80 })
  await app.waitFor('text:anchored: collapsed')
  await app.waitUntil(() => height() === 56)
  expect(app.shows('id:sd-anchored')).toBe(true)
})

test('variants: the standard dock ignores open and has no dismissal machinery; dragHandle={false} drops the handle', async () => {
  const app = await open('../../fixtures/bottom-sheet.tsx', { clock: {} })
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

test('focus indicator: the hub rows draw the 3dp ring 2dp outside the handle; an assigned thickness/offset is consumed by the outline channel; a null row draws none', () => {
  // The rows resolve the sys focus indicator (3dp thick); the bottom-sheet rows name
  // `focus-indicator.outer-offset`, so the ring is drawn outside the handle.
  const defaults = componentTokenTree(BOTTOM_SHEET_TOKENS, BASE, 'sheet.bottom')
  expect(sheetFocusIndicator(defaults)).toEqual({
    outlineWidth: 3,
    outlineOffset: 2,
    outlineColor: defaults.focus.indicator.color(),
    outlineStyle: 'solid',
  })
  const stub = {
    focus: {
      indicator: {
        thickness: () => 4,
        offset: () => 1,
        color: () => '#6750a4',
      },
    },
  }
  expect(sheetFocusIndicator(stub as Parameters<typeof sheetFocusIndicator>[0])).toEqual({
    outlineWidth: 4,
    outlineOffset: 1,
    outlineColor: '#6750a4',
    outlineStyle: 'solid',
  })
  // A theme nulls a row to switch the ring off: nothing is drawn in its place.
  const off = {
    focus: {
      indicator: {
        thickness: () => null,
        offset: () => 1,
        color: () => '#6750a4',
      },
    },
  }
  expect(sheetFocusIndicator(off as Parameters<typeof sheetFocusIndicator>[0])).toEqual({})
})

test('a modal without its handle can be dismissed using the keyboard', async () => {
  const app = await open('../../fixtures/bottom-sheet.tsx', { clock: {}, platform: 'web' })
  await app.press('id:dx-open-nohandle')
  await app.waitFor('role:button[Dismiss sheet]')
  await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor('id:mn-scrim', { state: 'gone' })
  expect(app.texts()).toContain('open-nohandle|dismiss-nohandle')
})

test('drag-to-dismiss folds the released offset into y before clearing dragY (no snap-back frame)', () => {
  const restMirror = signal(0)
  const dragging = signal(true)
  const anchor = signal<SheetAnchor>('expanded')
  let yVal = 0
  let dragVal = 180
  let dismissSnapshot: { y: number, drag: number, restMirror: number, dragging: boolean } | null = null
  const model = {
    y: {
      set: (v: number) => {
        yVal = v
      },
      stop: async () => ({ value: yVal }),
    },
    dragY: {
      set: (v: number) => {
        dragVal = v
      },
    },
    anchor,
    anchors: () => ({ expanded: 0, hidden: 400 }),
    baseFor: () => 0,
    restMirror,
    dragging,
    requestDismiss: () => {
      dismissSnapshot = {
        y: yVal,
        drag: dragVal,
        restMirror: restMirror(),
        dragging: dragging(),
      }
    },
    settleOffset: async () => true,
  } as unknown as SheetSurfaceModel

  const gesture = createSheetSurfaceGesture(model)
  gesture.panEnd({
    origin: { x: 0, y: 0 },
    translation: { x: 0, y: 180 },
    value: { x: 0, y: 180 },
    velocity: { x: 0, y: 300 },
    cancelled: false,
  })

  // At the moment dismissal is requested, the visual offset (y + drag) is still 180 and
  // `dragging` is still true so the rest-anchor effect cannot race the exit animation.
  expect(dismissSnapshot).toEqual({
    y: 180,
    drag: 0,
    restMirror: 180,
    dragging: true,
  })
  // Once requestDismiss returns, dragging clears so a refused dismiss settles smoothly back.
  expect(dragging()).toBe(false)
})
