/**
 * Cross-family reduced-motion coverage (nsh accessibility.md §Reduced motion;
 * the policy lives in src/foundation/motion.ts).
 *
 * The shared library fixture opens with `reducedMotion: true` — the
 * platform's Reduce Motion / Remove animations flag — and every kind of
 * motion the mode touches is driven: the sheet's `y` channel (springTo +
 * timingTo), the drawer's panel (createMotion, which nsh lands itself), the
 * snackbar's pill (spatial channel snapped, opacity fade kept), the
 * switch/checkbox/radio/segmented springs and the button group's layout
 * morph (skipped).
 *
 * Evidence boundary: headless `nsh/test` reads no transform (motion.test
 * .tsx's boundary), so these tests pin what the reduced path must still do —
 * land every state and resolve every exit (an exit that awaited a spring has
 * to unmount). The policy primitives themselves are pinned by the unit tests
 * in tests/foundation/motion.spec.tsx.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

const FIXTURE = './tests/fixtures/library.tsx'

test('reduced motion: the control springs land their state', async () => {
  const app = await open(FIXTURE, { clock: {}, reducedMotion: true })
  // Switch handle travel (springTo), checkbox check scale + pop (springTo +
  // the keyframe squash skipped), radio dot scale (springTo), segmented
  // check (springTo) and the text field's floating label (springTo).
  await app.press('id:fx-switch')
  await app.waitFor('text:Power: on')
  await app.press('id:fx-checkbox')
  await app.waitFor('text:Box: checked')
  await app.press('id:fx-radio-b')
  await app.waitFor('text:Pick: b')
  await app.press('id:fx-segmented-weeks')
  await app.waitFor('text:Plan: weeks')
  await app.type('id:fx-textfield', 'Ada')
  await app.waitFor('text:Echo: Ada')
  // The expand-on-press layout morph is skipped, but the selection still
  // commits and reports.
  await app.press('id:fx-buttongroup-All')
  await app.waitFor('text:Group: All')
})

test('reduced motion: overlays open, dismiss and resolve their exits', async () => {
  // A tablet-sized viewport for the drawer's scrim step: the modal sheet is
  // 360dp wide, so on the default 390dp viewport the full-screen scrim's own
  // centre sits BEHIND the sheet and a centre-press can never reach it (the
  // same root cause as the navigation-drawer suite's dismissal test).
  const app = await open(FIXTURE, {
    clock: {},
    reducedMotion: true,
    width: 900,
    height: 900,
  })

  // Bottom sheet: the entrance slide is snapped, the exit timing (translate
  // to the park position) resolves at once so the surface unmounts.
  await app.press('id:fx-sheet-open')
  await app.waitFor('id:fx-sheet')
  await app.press('id:fx-sheet-share')
  await app.waitFor('id:fx-sheet', { state: 'gone' })
  await app.waitFor('text:Sheet: shared')

  // Modal drawer: panel enter/exit is nsh's own reduce-motion landing (a
  // createMotion), the scrim is an opacity fade; items still select and the
  // caller's dismiss unmounts.
  await app.press('id:fx-drawer-open')
  await app.waitFor('id:fx-drawer')
  await app.press('id:fx-drawer-item-mail')
  await app.waitFor('text:Drawer: mail')
  await app.press('id:fx-drawer-scrim')
  await app.waitFor('id:fx-drawer', { state: 'gone' })

  // Dialog: the card's createMotion entrance lands at its end at once; the
  // scrim fade stays, and Escape still takes the onDismiss → unmount path.
  await app.press('id:fx-dialog-open')
  await app.waitFor('id:fx-dialog')
  await app.keyboard.press('escape')
  await app.waitFor('id:fx-dialog', { state: 'gone' })

  // Snackbar: the spatial rise is snapped (opacity still fades); its timer
  // then takes the exit, which must resolve and unmount.
  await app.press('id:fx-snackbar-open')
  await app.waitFor('text:Photo archived')
  await app.clock!.runFor(600)
  await app.waitFor('text:Photo archived', { state: 'gone' })
  await app.waitFor('text:Snack: closed')
  expect(app.shows('id:fx-snackbar')).toBe(false)
})
