/**
 * PlainTooltip — the plain reveal paths on the real component (long press
 * everywhere, desktop hover), the 1500ms transient timing of the reveals that
 * leave no pointer on the anchor (the hover goes with the pointer instead), the
 * single open slot, the caret's geometry/placement helpers and its laid-out
 * frame, the keyboard reveal, and the neutral wrapper's Tab contract.
 *
 * The prop combinations (the `trigger` gate's controlled path, the `caret`
 * field per placement) are `./tooltip-playground.test.tsx`'s.
 *
 * The RICH variant has its own suite next door
 * (`../rich-tooltip/rich-tooltip.test.tsx`): both drive the same fixture,
 * `tests/fixtures/tooltip.tsx`, but they are separate
 * components with separate token sets — this file only touches `tt-*` ids and
 * the plain token set.
 *
 * The md.comp.plain-tooltip rows (inverse-surface container, the
 * inverse-on-surface supporting-text type projection) are DECLARED in
 * `./tokens.ts`, so their resolution — light, dark or themed — is the token
 * core's contract (`tests/foundation/component-tokens.test.tsx`,
 * `material-theme.test.tsx`); the row addresses are guarded by
 * `tests/foundation/token-naming.test.tsx`. What is left of the definition here
 * is its SHAPE (paths + derive form). Painted pixels stay with
 * `screenshots/`.
 */

import { expect, open, test } from 'nsh/test'
import {
  TOOLTIP_CARET_HEIGHT,
  TOOLTIP_CARET_WIDTH,
  TOOLTIP_TRANSIENT_MS,
  tooltipCaretGeometry,
  tooltipPillPlacement,
} from '../../../src/components/tooltip'

/* ─── the plain tooltip: hover reveal + transient timing ─── */

test('the plain tooltip reveals on hover, stays while the pointer rests, and dismisses at once when the pointer leaves (web)', async () => {
  const app = await open('../../fixtures/tooltip.tsx', { platform: 'web', clock: {} })
  expect(app.shows('id:tt-plain-tooltip')).toBe(false)
  // Hub §Behavior: "hover on the parent element on desktop".
  await app.hover('id:tt-plain')
  await app.waitFor('id:tt-plain-tooltip')
  // While the pointer RESTS on the wrapper the tooltip stays (the timer
  // suspends — hub desktop placement: "remain visible while moving within
  // the target region").
  await app.wait(600)
  expect(app.shows('id:tt-plain-tooltip')).toBe(true)
  // Leaving the wrapper dismisses at once: androidx BasicTooltip's
  // `PointerEventType.Exit` → `state.dismiss()`. (The hub's "disappear 1.5
  // seconds after navigating away" is kept as the 1500ms transient of the
  // channels that leave no pointer on the anchor — the touch long press, the
  // keyboard focus, below.) 600ms carries the exit fade (the alpha spring is
  // quick; the spatial scale axis settles ~250 ms), half a linger: had the
  // old one run, the pill would still be up here.
  await app.hover('id:tt-hover-away')
  await app.clock!.runFor(600)
  expect(app.shows('id:tt-plain-tooltip')).toBe(false)
})

test('a newly shown plain tooltip immediately closes any other open tooltip (web)', async () => {
  const app = await open('../../fixtures/tooltip.tsx', { platform: 'web', clock: {} })
  await app.hover('id:tt-caret-above')
  await app.waitFor('id:tt-caret-above-tooltip')
  // The pointer RESTS on the first wrapper — it holds its own pill up and
  // fires no leave — so only the single open slot can close it (guidelines
  // §Behavior): the controlled tooltip its toggle shows takes the slot, and
  // the exit starts without a clock step.
  await app.press('id:tt-manual-toggle')
  await app.waitFor('id:tt-manual-tooltip')
  await app.waitFor('id:tt-caret-above-tooltip', { state: 'gone', timeout: 3000 })
})

test('showing another tooltip closes a controlled plain tooltip through onDismiss (web)', async () => {
  const app = await open('../../fixtures/tooltip.tsx', { platform: 'web', clock: {} })
  await app.press('id:tt-manual-toggle')
  await app.waitFor('id:tt-manual-tooltip')
  await app.hover('id:tt-caret-above')
  await app.waitFor('id:tt-caret-above-tooltip')
  await app.waitFor('id:tt-manual-tooltip', { state: 'gone', timeout: 3000 })
  expect(app.texts()).toContain('Show plain tooltip')
})

test('the plain tooltip auto-hides after the 1500ms transient duration (touch)', async () => {
  const app = await open('../../fixtures/tooltip.tsx', { clock: {} })
  await app.longPress('id:tt-plain')
  await app.waitFor('id:tt-plain-tooltip')
  // No hover on a phone platform: the transient timer runs from the
  // reveal (1500ms) + the exit fades (alpha quick, spatial ~250 ms).
  await app.wait(300)
  expect(app.shows('id:tt-plain-tooltip')).toBe(true)
  // Manual clock: push from reveal+300ms past the 1500ms transient + fades.
  await app.clock!.runFor(1600)
  await app.waitFor('id:tt-plain-tooltip', { state: 'gone', timeout: 3500 })
})

/* ─── the exported renderer constant ─── */

test('the transient duration is the hub/androidx 1500ms', () => {
  // androidx BasicTooltipDefaults.TooltipDuration = 1500L + the hub's
  // "disappear 1.5 seconds after navigating away": the long press, the
  // keyboard focus and the AT action's window (a hover is not timed).
  expect(TOOLTIP_TRANSIENT_MS).toBe(1500)
})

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
  // androidx TooltipDefaults.caretSize = DpSize(16.dp, 8.dp); the Canvas
  // box hugs the pill edge from OUTSIDE it (base on the line, apex
  // pointing at the anchor).
  expect(TOOLTIP_CARET_WIDTH).toBe(16)
  expect(TOOLTIP_CARET_HEIGHT).toBe(8)
  const half = TOOLTIP_CARET_WIDTH / 2

  // Above: caret on the pill's bottom edge, midpoint, apex down.
  const above = tooltipCaretGeometry('above')
  expect(above.edge).toBe('bottom')
  expect(above.inset).toEqual({ left: '50%', bottom: -TOOLTIP_CARET_HEIGHT })
  expect(above.translate).toEqual({ x: -half, y: 0 })

  // Below: mirrored to the top edge (apex up).
  const below = tooltipCaretGeometry('below')
  expect(below.edge).toBe('top')
  expect(below.inset).toEqual({ left: '50%', top: -TOOLTIP_CARET_HEIGHT })
  expect(below.translate).toEqual({ x: -half, y: 0 })

  // Start: pill left of the anchor — caret on the TRAILING (right) edge,
  // vertically centered.
  const start = tooltipCaretGeometry('start')
  expect(start.edge).toBe('trailing')
  expect(start.inset).toEqual({ top: '50%', right: -TOOLTIP_CARET_HEIGHT })
  expect(start.translate).toEqual({ x: 0, y: -half })

  // End: caret on the LEADING (left) edge.
  const end = tooltipCaretGeometry('end')
  expect(end.edge).toBe('leading')
  expect(end.inset).toEqual({ top: '50%', left: -TOOLTIP_CARET_HEIGHT })
  expect(end.translate).toEqual({ x: 0, y: -half })

  for (const g of [above, below, start, end]) {
    expect(g.base).toBe(16)
    expect(g.protrusion).toBe(8)
    // The renderer reads the box's orientation off `edge`: the base runs
    // along the edge (the box is base×protrusion on a top/bottom edge,
    // protrusion×base on a side edge).
  }

  // An absolute along-edge offset (the rich pill's anchor mid) moves the
  // caret center there — the box's left/top inset shifts back by half so
  // its CENTER lands on the offset, and the translate correction drops.
  const anchored = tooltipCaretGeometry('above', 24)
  expect(anchored.inset).toEqual({ left: 24 - half, bottom: -TOOLTIP_CARET_HEIGHT })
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

test('ONE plain tooltip instance follows every caret placement flip after mount', async () => {
  // web: a desktop — the hover below suspends the transient, and the ink
  // under test is this platform's.
  const app = await open('../../fixtures/tooltip.tsx', { clock: {}, platform: 'web' })
  await app.longPress('id:tt-caret-cycle-tip')
  await app.waitFor('id:tt-caret-cycle-tip-caret')
  // The expressive ink's exit pumps more app-time per press than the old
  // ink, so the 1.5 s transient would expire mid-test while the clock
  // races through the press frames. A resting pointer suspends the
  // auto-hide (the hub's hover rule), and this test is about GEOMETRY,
  // not timing.
  await app.hover('id:tt-caret-cycle-tip')
  // above: the caret Canvas hugs the pill's bottom edge from outside —
  // inset bottom −8, box 8 tall → origin y = the 24 pill height.
  expect(caretFrame(app, 'c-plain-caret').endsWith(',24')).toBe(true)
  // below → the caret jumps to the TOP edge: inset top −8 → y = −8. A
  // body capture of the mount-time geometry would keep y at 24 here.
  await app.press('id:tt-caret-cycle')
  await app.waitUntil(() => caretFrame(app, 'c-plain-caret').endsWith(',-8'))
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
 * (`tests/fixtures/tooltip-keyboard.tsx`) keeps the wrappers and the
 * Inputs after them as the ONLY stops, so one Tab is one row. */
test('the keyboard focus reveals the plain tooltip and the 1500ms transient still runs (macos)', async () => {
  const app = await open('../../fixtures/tooltip-keyboard.tsx', { platform: 'macos', clock: {} })
  expect(app.shows('id:kb-plain-tooltip')).toBe(false)
  // Tab reaches the WRAPPER (the row's first stop) and its focus reveals.
  await app.keyboard.press('tab')
  await app.waitFor('id:kb-plain-tooltip')
  expect(app.texts()).toContain('Copy settings')
  // androidx's show(PreventUserInput) is neither persistent nor UserInput:
  // it still goes through withTimeout(TooltipDuration) — the focus reveal
  // keeps the 1.5s transient (only a resting pointer suspends it). The
  // shown assert sits well short of the deadline and the hide push well
  // past it: the pill's oscillating spatial spring keeps the engine
  // pumping frames through the polling steps, and their quiet windows
  // leak a little app time — do not assert near the 1500 boundary.
  await app.clock!.runFor(600)
  expect(app.shows('id:kb-plain-tooltip')).toBe(true)
  await app.clock!.runFor(1500)
  await app.waitFor('id:kb-plain-tooltip', { state: 'gone', timeout: 3000 })
  // The focus never left the wrapper: a REVEAL needs a fresh focus edge,
  // not a re-render (androidx's receivedKeyboardFocus is edge-triggered).
  expect(app.shows('id:kb-plain-tooltip')).toBe(false)
})

test('tabbing off the wrapper dismisses the focus reveal, and tabbing back is a fresh edge', async () => {
  const app = await open('../../fixtures/tooltip-keyboard.tsx', { platform: 'macos', clock: {} })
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

/* ─── the neutral wrapper (a11y-neutral anchor around a control) ─── */

/*
 * `wrapper="neutral"` is the contract for wrapping a CONTROL: the wrapper
 * stays out of the accessibility tree and the Tab order, so the control keeps
 * its own element/role/focus and its presses. Headless cannot read the tree's
 * element flags, so these pin what IS observable: the pointer reveal still
 * works around the control, the control (not the wrapper) receives the press,
 * and the wrapper is not a Tab stop (no focus reveal fires).
 */
test('the neutral wrapper reveals on hover but leaves the press to the control inside', async () => {
  const app = await open('../../fixtures/tooltip.tsx', { platform: 'web', clock: {} })
  expect(app.shows('id:tt-neutral-tooltip')).toBe(false)
  await app.hover('id:tt-neutral')
  await app.waitFor('id:tt-neutral-tooltip')
  expect(app.texts()).toContain('Neutral tip')
  // The press reaches the Button, not the wrapper: the Button's own handler
  // runs, and the wrapper's press-to-dismiss never does.
  await app.press('id:tt-neutral-button')
  await app.waitFor('text:neutral presses:1')
  expect(app.shows('id:tt-neutral-tooltip')).toBe(true)
})

test('Escape dismisses a focus-revealed tooltip, and the following blur does not revive it', async () => {
  const app = await open('../../fixtures/tooltip-keyboard.tsx', { platform: 'macos', clock: {} })
  await app.keyboard.press('tab')
  await app.waitFor('id:kb-plain-tooltip')
  await app.keyboard.press('escape')
  await app.waitFor('id:kb-plain-tooltip', { state: 'gone', timeout: 3000 })
  await app.keyboard.press('tab')
  expect(app.shows('id:kb-plain-tooltip')).toBe(false)
})

test('Escape dismisses a shown plain tooltip', async () => {
  const app = await open('../../fixtures/tooltip.tsx', { platform: 'macos', clock: {} })
  await app.hover('id:tt-neutral')
  await app.waitFor('id:tt-neutral-tooltip')
  expect(app.texts()).toContain('Neutral tip')
  await app.keyboard.press('escape')
  await app.waitFor('id:tt-neutral-tooltip', { state: 'gone', timeout: 3000 })
})

test('the neutral wrapper is not a Tab stop: the control inside is, and no wrapper focus reveal fires', async () => {
  // Its own fixture (`tooltip-neutral.tsx`): the neutral row is the only one,
  // so ONE Tab tells the two contracts apart — the wrapper (a stop + focus
  // reveal) or the Button inside it (its own press handler).
  const app = await open('../../fixtures/tooltip-neutral.tsx', { platform: 'macos', clock: {} })
  await app.keyboard.press('tab')
  await app.wait(200)
  expect(app.shows('id:kb-neutral-tooltip')).toBe(false)
  // Space activates the focused pressable — the Button, since its own
  // handler ran.
  await app.keyboard.press('space')
  await app.waitFor('text:neutral presses:1')
  expect(app.shows('id:kb-neutral-tooltip')).toBe(false)
})

test('the blur dismisses a focus reveal even while a resting pointer suspends the timer', async () => {
  const app = await open('../../fixtures/tooltip-keyboard.tsx', { platform: 'macos', clock: {} })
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
