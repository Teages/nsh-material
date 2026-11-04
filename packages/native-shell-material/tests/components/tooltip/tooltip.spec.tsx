/**
 * PlainTooltip — the plain reveal paths on the real component (long press
 * everywhere, desktop hover), the 1500ms transient timing, the controlled
 * open-alone path, the caret geometry/placement helpers, the keyboard reveal,
 * and the platform press-feedback branches (android ripple vs ink).
 *
 * The RICH variant has its own suite next door
 * (`../rich-tooltip/rich-tooltip.spec.tsx`): both drive the same catalog
 * screen, `packages/native-shell-material/tests/fixtures/tooltip.tsx`, but they are separate
 * components with separate token sets — this file only touches `tt-*` ids and
 * the plain token set.
 *
 * The md.comp.plain-tooltip rows (inverse-surface container, the
 * inverse-on-surface supporting-text type projection) are DECLARED in
 * `./tokens.ts`, so their resolution — light, dark or themed — is the token
 * core's contract (`tests/foundation/component-tokens.spec.tsx`,
 * `material-theme.spec.tsx`); the row addresses are guarded by
 * `tests/foundation/token-naming.spec.tsx`. What is left of the definition here
 * is its SHAPE (paths + derive form). Painted pixels stay with
 * `tools/catalog-visual.mts`.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'
import {
  TOOLTIP_CARET_HEIGHT,
  TOOLTIP_CARET_SQUARE,
  TOOLTIP_CARET_WIDTH,
  TOOLTIP_TRANSIENT_MS,
  tooltipCaretGeometry,
  tooltipPillPlacement,
} from '../../../src/components/tooltip'

/* ─── the plain tooltip: hover reveal + transient timing ─── */

test('the plain tooltip reveals on hover and lingers 1.5s after the pointer leaves (web)', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/tooltip.tsx', { platform: 'web', clock: {} })
  expect(app.shows('id:tt-plain-tooltip')).toBe(false)
  // Hub §Behavior: "hover on the parent element on desktop".
  await app.hover('id:tt-plain')
  await app.waitFor('id:tt-plain-tooltip')
  // While the pointer RESTS on the wrapper the tooltip stays (the timer
  // suspends — hub desktop placement: "remain visible while moving within
  // the target region").
  await app.wait(600)
  expect(app.shows('id:tt-plain-tooltip')).toBe(true)
  // Leaving the wrapper starts the 1.5s linger (hub: tooltips "disappear
  // 1.5 seconds after navigating away from the target region" — androidx
  // dismisses on Exit immediately; the hub wins).
  await app.hover('id:tt-hover-away')
  // Manual clock: the linger timer only runs as the clock moves it —
  // push past the 1.5s linger + the 200ms exit fade.
  await app.clock!.runFor(1600)
  await app.waitFor('id:tt-plain-tooltip', { state: 'gone', timeout: 3500 })
})

test('the plain tooltip auto-hides after the 1500ms transient duration (touch)', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/tooltip.tsx', { clock: {} })
  await app.longPress('id:tt-plain')
  await app.waitFor('id:tt-plain-tooltip')
  // No hover on a phone platform: the transient timer runs from the
  // reveal (1500ms) + the 200ms exit fade.
  await app.wait(300)
  expect(app.shows('id:tt-plain-tooltip')).toBe(true)
  // Manual clock: push from reveal+300ms past the 1500ms transient + fade.
  await app.clock!.runFor(1400)
  await app.waitFor('id:tt-plain-tooltip', { state: 'gone', timeout: 3500 })
})

/* ─── the rich tooltip: persistence matrix ─── */

/* ─── the mid-show persistence flips (fixture signals) ─── */

/* ─── token pins (the 9 spec rows) + the exported renderer constants ─── */

test('the transient duration is the hub/androidx 1500ms', () => {
  // androidx BasicTooltipDefaults.TooltipDuration = 1500L + the hub's
  // "disappear 1.5 seconds after navigating away".
  expect(TOOLTIP_TRANSIENT_MS).toBe(1500)
})

/* ─── platform branches (snackbar precedent) ─── */

/* ─── the caret (androidx surface — pure resolvers + real-frame probes) ─── */

/**
 * Reads a fixture caret caption (`<id>:x,y` — the caret's REAL laid-out
 * origin within the pill, written by `caretOnLayout`; the icon-button
 * DynamicGeometryProbe precedent).
 */
function caretFrame(app: { texts: () => string[] }, id: string) {
  const hit = app.texts().find(t => t.startsWith(`${id}:`))
  if (hit == null)
    throw new Error(`caret caption ${id} is not on screen`)
  return hit.slice(id.length + 1)
}

test('caret geometry: the four placements pin the androidx 16×8 caret on the anchor-facing edge (pure resolvers)', () => {
  // androidx TooltipDefaults.caretSize = DpSize(16.dp, 8.dp); the rotated
  // square's diagonal is the 16 base, its half-diagonal the 8 protrusion.
  expect(TOOLTIP_CARET_WIDTH).toBe(16)
  expect(TOOLTIP_CARET_HEIGHT).toBe(8)
  expect(Math.abs(TOOLTIP_CARET_SQUARE - 16 / Math.SQRT2)).toBeLessThan(1e-9)
  const half = TOOLTIP_CARET_SQUARE / 2

  // Above: caret on the pill's bottom edge, midpoint, apex down.
  const above = tooltipCaretGeometry('above')
  expect(above.edge).toBe('bottom')
  expect(above.inset).toEqual({ left: '50%', bottom: -half })
  expect(above.translate).toEqual({ x: -half, y: 0 })

  // Below: mirrored to the top edge (the protruding top half).
  const below = tooltipCaretGeometry('below')
  expect(below.edge).toBe('top')
  expect(below.inset).toEqual({ left: '50%', top: -half })
  expect(below.translate).toEqual({ x: -half, y: 0 })

  // Start: pill left of the anchor — caret on the TRAILING (right) edge,
  // vertically centered.
  const start = tooltipCaretGeometry('start')
  expect(start.edge).toBe('trailing')
  expect(start.inset).toEqual({ top: '50%', right: -half })
  expect(start.translate).toEqual({ x: 0, y: -half })

  // End: caret on the LEADING (left) edge.
  const end = tooltipCaretGeometry('end')
  expect(end.edge).toBe('leading')
  expect(end.inset).toEqual({ top: '50%', left: -half })
  expect(end.translate).toEqual({ x: 0, y: -half })

  for (const g of [above, below, start, end]) {
    expect(g.base).toBe(16)
    expect(g.protrusion).toBe(8)
    expect(g.squareSide).toBe(TOOLTIP_CARET_SQUARE)
    expect(g.rotationDeg).toBe(45)
  }

  // An absolute along-edge offset (the rich pill's anchor mid) moves the
  // caret center there — the box's left/top inset shifts back by half so
  // its CENTER lands on the offset, and the translate correction drops.
  const anchored = tooltipCaretGeometry('above', 24)
  expect(anchored.inset).toEqual({ left: 24 - half, bottom: -half })
  expect(anchored.translate).toEqual({ x: 0, y: 0 })
})

test('caret placement: the pill frame follows the placement (pure resolvers)', () => {
  // The 4dp anchor gap rides the FACING side on every placement (androidx
  // SpacingBetweenTooltipAndAnchor), and the side placements vertically
  // center via top 50% + the pill's half height (12 = the plain 24dp
  // frame's half).
  expect(tooltipPillPlacement(undefined)).toEqual({
    class: 'absolute bottom-full z-50 self-center',
    style: { marginBottom: 4 },
  })
  expect(tooltipPillPlacement('above')).toEqual(tooltipPillPlacement(undefined))
  expect(tooltipPillPlacement('below')).toEqual({
    class: 'absolute top-full z-50 self-center',
    style: { marginTop: 4 },
  })
  expect(tooltipPillPlacement('start', { halfHeight: 12 })).toEqual({
    class: 'absolute right-full z-50',
    style: {
      top: '50%',
      transform: [
        { translateY: -12 },
      ],
      marginRight: 4,
    },
  })
  expect(tooltipPillPlacement('end', { halfHeight: 12 })).toEqual({
    class: 'absolute left-full z-50',
    style: {
      top: '50%',
      transform: [
        { translateY: -12 },
      ],
      marginLeft: 4,
    },
  })
  // The rich pill keeps its leading alignment above/below (androidx
  // rememberRichTooltipPositionProvider anchors x at the anchor's left).
  expect(tooltipPillPlacement('above', { align: 'leading' }).class).toBe(
    'absolute bottom-full z-50 left-0',
  )
  expect(tooltipPillPlacement('below', { align: 'leading' }).class).toBe(
    'absolute top-full z-50 left-0',
  )
})

test('the caret size is androidx caretSize (16×8) and its square is the rendering half', () => {
  // androidx TooltipDefaults.caretSize = DpSize(16.dp, 8.dp): the base across
  // the pill edge and the protrusion pointing at the anchor.
  expect(TOOLTIP_CARET_WIDTH).toBe(16)
  expect(TOOLTIP_CARET_HEIGHT).toBe(8)
  // The rotated square's side (16/√2) whose half-diagonal is the 8 protrusion.
  expect(Math.abs(TOOLTIP_CARET_SQUARE * Math.SQRT2 - TOOLTIP_CARET_WIDTH)).toBeLessThan(1e-9)
  expect(Math.abs(TOOLTIP_CARET_SQUARE / Math.SQRT2 - TOOLTIP_CARET_HEIGHT)).toBeLessThan(1e-9)
})

test('the controlled plain tooltip shows and hides from open alone — no timer, no hover wiring', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/tooltip.tsx', { platform: 'web', clock: {} })
  expect(app.shows('id:tt-manual-tooltip')).toBe(false)
  await app.press('id:tt-manual-toggle')
  await app.waitFor('id:tt-manual-tooltip')
  // No `caret` prop → caret-less (androidx's null default).
  expect(app.shows('id:tt-manual-caret')).toBe(false)
  // Controlled mode runs NO transient timer: pushed well past the 1500
  // default, the tooltip is still up (a timer regression hides it under
  // the clock).
  await app.wait(600)
  await app.clock!.runFor(1400)
  expect(app.shows('id:tt-manual-tooltip')).toBe(true)
  await app.press('id:tt-manual-toggle')
  await app.waitFor('id:tt-manual-tooltip', { state: 'gone' })
  // And no hover wiring while closed (controlled wrappers carry no
  // hover/long-press handlers — the caller owns visibility).
  await app.hover('id:tt-manual')
  await app.wait(200)
  expect(app.shows('id:tt-manual-tooltip')).toBe(false)
})

test('the caret mounts per placement and the default stays caret-less', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/tooltip.tsx', { clock: {} })
  // The pre-existing plain tooltip has no `caret` prop: pill without a
  // caret (androidx caretShape default null — backward compatible).
  await app.longPress('id:tt-plain')
  await app.waitFor('id:tt-plain-tooltip')
  expect(app.shows('id:tt-plain-caret')).toBe(false)
  await app.press('id:tt-plain')
  await app.waitFor('id:tt-plain-tooltip', { state: 'gone' })
  // One caret per placement, mounting and hiding with its pill.
  for (const p of ['above', 'below', 'start', 'end']) {
    await app.longPress(`id:tt-caret-${p}`)
    await app.waitFor(`id:tt-caret-${p}-caret`)
    await app.press(`id:tt-caret-${p}`)
    await app.waitFor(`id:tt-caret-${p}-caret`, { state: 'gone' })
  }
})

test('ONE plain tooltip instance follows every caret placement flip after mount', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/tooltip.tsx', { clock: {} })
  await app.longPress('id:tt-caret-cycle-tip')
  await app.waitFor('id:tt-caret-cycle-tip-caret')
  // above: caret at the pill's bottom edge — y = 24 (the fixed plain
  // pill height) − square half 5.66 → 18.
  expect(caretFrame(app, 'c-plain-caret').endsWith(',18')).toBe(true)
  // below → the caret jumps to the TOP edge: y = −5.66 → −6. A body
  // capture of the mount-time geometry would keep y at 18 here.
  await app.press('id:tt-caret-cycle')
  await app.waitUntil(() => caretFrame(app, 'c-plain-caret').endsWith(',-6'))
  // start → the TRAILING edge, vertically centered: y = 12, x at the
  // pill's right (positive, past the label's width midpoint).
  await app.press('id:tt-caret-cycle')
  await app.waitUntil(() => caretFrame(app, 'c-plain-caret').endsWith(',12'))
  const startFrame = caretFrame(app, 'c-plain-caret')
  expect(Number(startFrame.split(',')[0])).toBeGreaterThan(0)
  // end → the LEADING edge: x flips negative, y stays centered.
  await app.press('id:tt-caret-cycle')
  await app.waitUntil(() => {
    const f = caretFrame(app, 'c-plain-caret')
    return f.endsWith(',12') && Number(f.split(',')[0]) < 0
  })
})

/* ─── keyboard focus reveal (behavior.reveal.keyboardFocus) ─── */

/* The wrapper takes presses, so it is a Tab stop on macOS/web and the
 * framework delivers onFocus/onBlur to it (elements.md §Keyboard focus) —
 * androidx BasicTooltip's keyboardBehavior channel. The dedicated fixture
 * (`packages/native-shell-material/tests/fixtures/tooltip-keyboard.tsx`) keeps the wrappers and the
 * Inputs after them as the ONLY stops, so one Tab is one row. */
test('the keyboard focus reveals the plain tooltip and the 1500ms transient still runs (macos)', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/tooltip-keyboard.tsx', { platform: 'macos', clock: {} })
  expect(app.shows('id:kb-plain-tooltip')).toBe(false)
  // Tab reaches the WRAPPER (the row's first stop) and its focus reveals.
  await app.keyboard.press('tab')
  await app.waitFor('id:kb-plain-tooltip')
  expect(app.texts()).toContain('Copy settings')
  // androidx's show(PreventUserInput) is neither persistent nor UserInput:
  // it still goes through withTimeout(TooltipDuration) — the focus reveal
  // keeps the 1.5s transient (only a resting pointer suspends it).
  await app.clock!.runFor(1200)
  expect(app.shows('id:kb-plain-tooltip')).toBe(true)
  await app.clock!.runFor(500)
  await app.waitFor('id:kb-plain-tooltip', { state: 'gone', timeout: 3000 })
  // The focus never left the wrapper: a REVEAL needs a fresh focus edge,
  // not a re-render (androidx's receivedKeyboardFocus is edge-triggered).
  expect(app.shows('id:kb-plain-tooltip')).toBe(false)
})

test('tabbing off the wrapper dismisses the focus reveal, and tabbing back is a fresh edge', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/tooltip-keyboard.tsx', { platform: 'macos', clock: {} })
  // Row order: wrapper → its Input → … (the fixture keeps them adjacent, so
  // the next Tab is the blur the reveal must dismiss on: androidx's
  // `onFocusChanged` runs `state.dismiss()` when the focus that showed the
  // tooltip leaves).
  await app.keyboard.press('tab')
  await app.waitFor('id:kb-plain-tooltip')
  await app.keyboard.press('tab')
  await app.waitFor('id:kb-plain-tooltip', { state: 'gone', timeout: 3000 })
  // Shift+Tab returns to the wrapper: a NEW focus edge reveals again (the
  // reveal is edge-triggered, and the dismissal reset `focusRevealed`).
  await app.keyboard.press('shift+tab')
  await app.waitFor('id:kb-plain-tooltip')
  expect(app.texts()).toContain('Copy settings')
})

test('the blur dismisses a focus reveal even while a resting pointer suspends the timer', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/tooltip-keyboard.tsx', { platform: 'macos', clock: {} })
  // A resting pointer holds the pill up INDEFINITELY (the timer suspends —
  // behavior.reveal.desktop), so if the blur path were missing the pill
  // would still be up when this test asserts it gone.
  await app.hover('id:kb-plain')
  await app.waitFor('id:kb-plain-tooltip')
  await app.keyboard.press('tab')
  await app.wait(300)
  expect(app.shows('id:kb-plain-tooltip')).toBe(true)
  await app.keyboard.press('tab')
  await app.waitFor('id:kb-plain-tooltip', { state: 'gone', timeout: 3000 })
})
