/**
 * RichTooltip — the behavior matrix (persistence, dismissal paths, caret,
 * keyboard reveal) and the rich token set's DEFINITION shape.
 *
 * Split out of the Tooltip suite (which keeps the plain variant): the two
 * variants share one catalog screen, `packages/native-shell-material/tests/fixtures/tooltip.tsx`,
 * but they are separate components with separate token sets, so each family
 * owns its suite. This file drives that same fixture through the rich ids
 * (`rt-*`); the plain one (`tt-*`) lives in `../tooltip/tooltip.spec.tsx`.
 *
 * The md.comp.rich-tooltip rows (surface-container container, the on-surface-
 * variant type rows, the primary action with its per-state label/layer rows)
 * are DECLARED in `./tokens.ts`, so their resolution — light, dark or themed —
 * is the token core's contract (`tests/foundation/component-tokens.spec.tsx`,
 * `material-theme.spec.tsx`) and the row addresses are guarded by
 * `tests/foundation/token-naming.spec.tsx`. What is left here is what only the
 * definition or the real component can answer: the row SHAPE (paths + derive
 * form), the persistence/interaction matrix, and the caret geometry.
 */

import type { BaseTheme, TokenNode } from '../../../src/foundation/token/material-theme'

import { open } from 'nsh/test'
import { expect, test } from 'vitest'
import { richTooltipPlacement } from '../../../src/components/rich-tooltip/placement'
import { RICH_TOOLTIP_TOKENS } from '../../../src/components/rich-tooltip/tokens'
import { TOKEN_META, tokenPath } from '../../../src/foundation/token/material-theme'

/**
 * The role PATH a REFERENCE-form token default resolves to, without a mounted
 * app: a reference returns the token NODE and never calls it, so a
 * BaseTheme-shaped stub whose `sys.color.<role>` leaves carry their path is
 * enough.
 */
function referencedRole(def: unknown): string {
  const nodes = new Proxy(
    {},
    {
      get: (_target, key) => ({
        [TOKEN_META]: {
          path: `sys.color.${String(key)}`,
          segments: [
            'sys',
            'color',
            String(key),
          ],
        },
      }),
    },
  )
  const stub = {
    sys: { color: nodes },
  } as BaseTheme
  return tokenPath((def as (md: BaseTheme) => TokenNode<string>)(stub))
}

/**
 * The DEFINITION tree read as its contract shape (see the plain suite's
 * helper): the exported defaults are typed `ComponentDefaults<…>`, so every
 * leaf may be a literal, a reference or a derive — the tests pin the SHAPE and
 * the reference-form paths (the values are the declaration's own).
 */
interface RichTextDefaultRead {
  color: unknown
  font: unknown
  lineHeight: unknown
  size: unknown
  tracking: unknown
  weight: unknown
  type: unknown
}
interface RichStateDefaultRead {
  labelText: { color: unknown }
  stateLayer: { color: unknown, opacity: unknown }
}
interface RichDefaultsRead {
  container: { color: unknown, elevation: unknown, shadowColor: unknown, shape: string }
  subhead: RichTextDefaultRead
  supportingText: RichTextDefaultRead
  action: {
    labelText: RichTextDefaultRead
    hover: RichStateDefaultRead
    focus: RichStateDefaultRead
    pressed: RichStateDefaultRead
  }
}
const RICH = RICH_TOOLTIP_TOKENS as RichDefaultsRead

/**
 * Reads a fixture caret caption (`<id>:x,y` — the caret's REAL laid-out origin
 * within the pill, written by `caretOnLayout`).
 */
function caretFrame(app: { texts: () => string[] }, id: string) {
  const hit = app.texts().find(t => t.startsWith(`${id}:`))
  if (hit == null)
    throw new Error(`caret caption ${id} is not on screen`)
  return hit.slice(id.length + 1)
}

test('positive control: the persistent rich tooltip\'s action fires exactly once and dismisses', async () => {
  const app = await open('./tests/fixtures/tooltip.tsx', { clock: {} })
  expect(app.texts()).toContain('persistent actions:0 dynamic actions:0')
  await app.longPress('id:rt-persistent')
  await app.waitFor('id:rt-persistent-action')
  await app.press('id:rt-persistent-action')
  await app.waitFor('id:rt-persistent-action', { state: 'gone' })
  await app.waitFor('text:persistent actions:1 dynamic actions:0')
})

test('a rich tooltip with an action stays open until dismissed (no timer, wrapper taps ignored)', async () => {
  const app = await open('./tests/fixtures/tooltip.tsx', { clock: {} })
  await app.longPress('id:rt-persistent')
  await app.waitFor('id:rt-persistent-action')
  // Persistence: ~1.7 s after the reveal — well past the 1500ms
  // transient — the tooltip must still be up. NO timer runs at all in
  // this state (androidx isPersistent = true with actionable content).
  await app.wait(1700)
  expect(app.shows('id:rt-persistent-tooltip')).toBe(true)
  // A wrapper tap must NOT dismiss an actionable tooltip (no accidental
  // dismissal mid-action-click); Escape and the action are its paths out.
  await app.press('id:rt-persistent')
  expect(app.shows('id:rt-persistent-tooltip')).toBe(true)
  // The action still fires exactly once and dismisses.
  await app.press('id:rt-persistent-action')
  await app.waitFor('id:rt-persistent-action', { state: 'gone' })
  await app.waitFor('text:persistent actions:1 dynamic actions:0')
})

test('a wrapper tap reveals the hidden persistent rich tooltip; a second tap leaves it up', async () => {
  const app = await open('./tests/fixtures/tooltip.tsx', { clock: {} })
  // The hub's persistent trigger (§Behavior): "Persistent rich tooltips
  // only appear when clicked or tapped" — a quick tap on the parent
  // element, no long press.
  await app.press('id:rt-persistent')
  await app.waitFor('id:rt-persistent-action')
  // …and an up one stays (the earlier suite's visible-tap rule): the
  // anchor is not "another UI element", so a second tap cannot dismiss.
  await app.press('id:rt-persistent')
  expect(app.shows('id:rt-persistent-action')).toBe(true)
  // The action still fires exactly once and dismisses.
  await app.press('id:rt-persistent-action')
  await app.waitFor('id:rt-persistent-action', { state: 'gone' })
  await app.waitFor('text:persistent actions:1 dynamic actions:0')
})

test('escape hides the persistent rich tooltip; the binding unbinds on hide', async () => {
  const app = await open('./tests/fixtures/tooltip.tsx', { clock: {} })
  await app.longPress('id:rt-persistent')
  await app.waitFor('id:rt-persistent-action')
  // Escape takes the dialog.tsx close path (Keyboard.dismiss() + hide);
  // the binding carries when:"always", so it would hear the key even with
  // an input focused (the tooltip itself holds none).
  await app.keyboard.press('escape')
  await app.waitFor('id:rt-persistent-action', { state: 'gone' })
  // The binding unbound on hide: a second Escape is inert — the counter
  // stays at 0 (nothing re-fired), the tooltip stays gone.
  await app.keyboard.press('escape')
  expect(app.shows('id:rt-persistent-tooltip')).toBe(false)
  expect(app.texts()).toContain('persistent actions:0 dynamic actions:0')
})

test('an explicitly timed rich tooltip hides on a wrapper tap and auto-hides', async () => {
  const app = await open('./tests/fixtures/tooltip.tsx', { clock: {} })
  // Transient variant with an explicit 600ms window: the reveal survives
  // its own long-press release…
  await app.longPress('id:rt-timed')
  await app.waitFor('id:rt-timed-tooltip')
  // …and a wrapper tap hides it early (the no-action convenience).
  await app.press('id:rt-timed')
  await app.waitFor('id:rt-timed-tooltip', { state: 'gone' })
  // Reveal again: this time the explicit timer runs out (600ms; the
  // wait's ceiling stands clear of it).
  await app.longPress('id:rt-timed')
  await app.waitFor('id:rt-timed-tooltip')
  // Manual clock: push past the explicit 600ms window + the exit fades.
  await app.clock!.runFor(900)
  await app.waitFor('id:rt-timed-tooltip', { state: 'gone', timeout: 3000 })
})

test('the transient rich tooltip reveals on hover and lingers (web)', async () => {
  const app = await open('./tests/fixtures/tooltip.tsx', { platform: 'web', clock: {} })
  // Hover reveals a TRANSIENT rich tooltip (hub §Behavior)…
  await app.hover('id:rt-transient')
  await app.waitFor('id:rt-transient-tooltip')
  // …and leaving starts the 1.5s linger.
  await app.hover('id:tt-hover-away')
  // Manual clock: push past the 1.5s linger + the exit fades (the alpha
  // spring is quick; the spatial scale axis settles ~250 ms).
  await app.clock!.runFor(1800)
  await app.waitFor('id:rt-transient-tooltip', { state: 'gone', timeout: 3500 })
})

test('hover does NOT reveal a persistent actionable rich tooltip (hub ruling)', async () => {
  const app = await open('./tests/fixtures/tooltip.tsx', { platform: 'web', clock: {} })
  // Hub §Persistent rich tooltips: "Hovering doesn't trigger the
  // tooltip" — only the long press (or the controlled open) reveals it.
  await app.hover('id:rt-persistent')
  await app.wait(400)
  expect(app.shows('id:rt-persistent-tooltip')).toBe(false)
  // The long-press path still works afterwards.
  await app.longPress('id:rt-persistent')
  await app.waitFor('id:rt-persistent-action')
  await app.keyboard.press('escape')
  await app.waitFor('id:rt-persistent-action', { state: 'gone' })
})

test('adding an action mid-show makes the rich tooltip persistent', async () => {
  const app = await open('./tests/fixtures/tooltip.tsx', { clock: {} })
  // Start transient (no action, the 1500 default)…
  await app.longPress('id:rt-dynamic')
  await app.waitFor('id:rt-dynamic-tooltip')
  // …and give it an action within that window: the timer effect re-runs,
  // its cleanup kills the pending timer, the tooltip goes PERSISTENT.
  await app.press('id:tt-dynamic-give-action')
  await app.waitFor('id:rt-dynamic-action')
  // The frozen-policy bug would have hidden it at ~1500ms; persistent, it
  // must still be up well past that window.
  await app.wait(1200)
  expect(app.shows('id:rt-dynamic-tooltip')).toBe(true)
  // The action is pressable while shown: it fires exactly once and
  // dismisses the tooltip.
  await app.press('id:rt-dynamic-action')
  await app.waitFor('id:rt-dynamic-action', { state: 'gone' })
  await app.waitFor('text:persistent actions:0 dynamic actions:1')
})

/**
 * The path an ELEVATION reference default resolves to: the reference returns
 * the token NODE and never calls it, so a stub whose `sys.elevation.level2`
 * leaf carries its own path is enough.
 */
function referencedElevation(def: unknown): string {
  const leaf = {
    [TOKEN_META]: {
      path: 'sys.elevation.level2',
      segments: ['sys', 'elevation', 'level2'],
    },
  }
  const stub = {
    sys: {
      elevation: { level2: leaf },
    },
  } as unknown as BaseTheme
  return tokenPath((def as (md: BaseTheme) => TokenNode<string>)(stub))
}

/**
 * The same, for a per-state `sys.state.<state>.stateLayerOpacity` leaf (the
 * stub reports WHICH state the default asked for, so a row that referenced the
 * wrong sys opacity would fail).
 */
function referencedStateOpacity(def: unknown): string {
  const state = new Proxy(
    {},
    {
      get: (_target, key) => {
        const path = `sys.state.${String(key)}.stateLayerOpacity`
        return {
          stateLayerOpacity: {
            [TOKEN_META]: {
              path,
              segments: path.split('.'),
            },
          },
        }
      },
    },
  )
  const stub = {
    sys: { state },
  } as BaseTheme
  return tokenPath((def as (md: BaseTheme) => TokenNode<string>)(stub))
}

test('the rich set (palette, typography, action) resolves from the token definitions', () => {
  // The CURRENT hub set (md.comp.rich-tooltip): surface-container +
  // on-surface-variant content + primary action — NOT the legacy inverse
  // palette. The four container rows are component tokens (./tokens.ts),
  // asserted as live references here.
  expect(referencedRole(RICH.container.color)).toBe(
    'sys.color.surfaceContainer',
  )
  expect(referencedElevation(RICH.container.elevation)).toBe(
    'sys.elevation.level2',
  )
  // shadow-color = md.sys.color.shadow — absent from the baseline scheme, so
  // the leaf publishes the documented `scrim` substitute (recorded fallback)
  // and shadowWithColor re-tints the elevation from it.
  expect(referencedRole(RICH.container.shadowColor)).toBe('sys.color.shadow')
  // container.shape = md.sys.shape.corner.medium.
  expect(RICH.container.shape).toBe('medium')
  // Subhead: title-small, on-surface-variant.
  expect(referencedRole(RICH.subhead.color)).toBe(
    'sys.color.onSurfaceVariant',
  )
  // Supporting text: body-MEDIUM (the legacy body-small is retired),
  // on-surface-variant.
  expect(referencedRole(RICH.supportingText.color)).toBe(
    'sys.color.onSurfaceVariant',
  )
  // Action: label-large primary, 36dp min height, primary layers — the four
  // label rows and the six state-layer rows are per-state leaves now.
  expect(referencedRole(RICH.action.labelText.color)).toBe(
    'sys.color.primary',
  )
  for (const state of ['hover', 'focus', 'pressed'] as const) {
    const row = RICH.action[state]
    expect(referencedRole(row.labelText.color)).toBe('sys.color.primary')
    expect(referencedRole(row.stateLayer.color)).toBe('sys.color.primary')
  }
  // The state-layer OPACITY rows are the sys rows, referenced (not baked).
  for (const state of ['hover', 'focus', 'pressed'] as const) {
    expect(referencedStateOpacity(RICH.action[state].stateLayer.opacity)).toBe(
      `sys.state.${state}.stateLayerOpacity`,
    )
  }
})

test('platform branches: android (native ripple) and web (ink + hover) open, act and dismiss without error', async () => {
  const android = await open('./tests/fixtures/tooltip.tsx', { platform: 'android', clock: {} })
  await android.longPress('id:rt-persistent')
  await android.waitFor('id:rt-persistent-action')
  await android.press('id:rt-persistent-action')
  await android.waitFor('text:persistent actions:1 dynamic actions:0')

  const web = await open('./tests/fixtures/tooltip.tsx', { platform: 'web', clock: {} })
  // The hover reveal + the ink's hover-origin tracking must not throw.
  await web.hover('id:rt-timed')
  await web.waitFor('id:rt-timed-tooltip')
  await web.press('id:rt-timed')
  await web.waitFor('id:rt-timed-tooltip', { state: 'gone' })
  await web.longPress('id:rt-persistent')
  await web.waitFor('id:rt-persistent-action')
  await web.press('id:rt-persistent-action')
  await web.waitFor('text:persistent actions:1 dynamic actions:0')
})

test('the rich caret points at the anchor\'s center once measured, and follows a runtime anchor resize', async () => {
  const app = await open('./tests/fixtures/tooltip.tsx', { clock: {} })
  await app.longPress('id:rt-probe')
  await app.waitFor('id:rt-probe-caret')
  // The anchor (48dp tile) measured BEFORE the reveal: the caret's laid
  // out x = anchorMid 24 − box half 8 → 16. The body-capture
  // regression (or a missing measurement) freezes it at the pill's
  // midpoint fallback: left 50% of the 280 pill = 140.
  await app.waitUntil(() => caretFrame(app, 'c-rt-caret').startsWith('16,'))
  // The anchor RESIZES at runtime (48 → 96 tile): anchor mid 48, caret
  // x = 48 − 8 → 40 — the caret follows the async re-measurement.
  await app.press('id:rt-probe-wide')
  await app.waitUntil(() => caretFrame(app, 'c-rt-caret').startsWith('40,'))
  await app.press('id:rt-probe-wide')
  await app.waitUntil(() => caretFrame(app, 'c-rt-caret').startsWith('16,'))
})

test('the controlled rich tooltip shows from open alone, acts, and dismisses by request (Escape/action)', async () => {
  const app = await open('./tests/fixtures/tooltip.tsx', { clock: {} })
  // open=false → no pill at all (the pill mounts from `shown()`, which in
  // controlled mode IS the caller's `open`).
  expect(app.shows('id:rt-manual-tooltip')).toBe(false)
  expect(app.texts()).toContain('rich manual actions:0 dismissals:0')
  // The caller's toggle is the only reveal channel: no long press, no
  // hover wiring runs in controlled mode (the wrapper carries neither).
  await app.press('id:rt-manual-toggle')
  await app.waitFor('id:rt-manual-tooltip')
  expect(app.texts()).toContain('Controlled rich')
  expect(app.texts()).toContain('The caller owns this visibility')
  // The action row is a live press target while shown.
  expect(app.enabled('id:rt-manual-action')).toBe(true)
  // Action press: runs the caller's handler once AND is a hide REQUEST —
  // onDismiss reports, and the caller closes (the fixture's canonical
  // controlled wiring). No timer is involved.
  await app.press('id:rt-manual-action')
  await app.waitFor('id:rt-manual-tooltip', { state: 'gone' })
  await app.waitFor('text:rich manual actions:1 dismissals:1')
  // Reopen, then Escape: the keymap binding exists only while shown and
  // routes through the same onDismiss → the caller closes.
  await app.press('id:rt-manual-toggle')
  await app.waitFor('id:rt-manual-tooltip')
  await app.keyboard.press('escape')
  await app.waitFor('id:rt-manual-tooltip', { state: 'gone' })
  await app.waitFor('text:rich manual actions:1 dismissals:2')
  // A second Escape is inert (the binding unbound on hide): no extra
  // dismissal, no re-show.
  await app.keyboard.press('escape')
  expect(app.texts()).toContain('rich manual actions:1 dismissals:2')
  // The caller's own toggle closes directly — a visibility change, not a
  // hide request, so onDismiss does NOT fire (controlled semantics).
  await app.press('id:rt-manual-toggle')
  await app.waitFor('id:rt-manual-tooltip')
  await app.press('id:rt-manual-toggle')
  await app.waitFor('id:rt-manual-tooltip', { state: 'gone' })
  expect(app.texts()).toContain('rich manual actions:1 dismissals:2')
})

test('the rich caret mounts per placement and clears on the next press', async () => {
  const app = await open('./tests/fixtures/tooltip.tsx', { clock: {} })
  // The catalog's rich-with-caret surface.
  await app.longPress('id:rt-caret')
  await app.waitFor('id:rt-caret-caret')
  await app.press('id:rt-caret')
  await app.waitFor('id:rt-caret-caret', { state: 'gone' })
})

/* ─── keyboard focus reveal (the shared androidx keyboardBehavior) ─── */

/* androidx BasicTooltip's keyboardBehavior is shared by the plain and rich
 * boxes, so the rich wrapper — a Tab stop because it takes presses —
 * reveals on focus. The persistence matrix still governs the while-shown
 * timing (androidx's show(PreventUserInput) is neither persistent nor
 * UserInput): a transient one takes the 1500ms timeout, a persistent one
 * stays up until the blur. The dedicated fixture keeps the wrappers and
 * their following Inputs as the only stops (one Tab per row). */
test('the keyboard focus reveals the transient rich tooltip and its 1500ms transient runs', async () => {
  const app = await open('./tests/fixtures/tooltip-keyboard.tsx', { platform: 'macos', clock: {} })
  // Row order: plain wrapper → plain input → rich wrapper.
  await app.keyboard.press('tab')
  await app.keyboard.press('tab')
  await app.keyboard.press('tab')
  await app.waitFor('id:kb-rich-tooltip')
  expect(app.texts()).toContain('Keyboard rich')
  // The shown assert sits well short of the 1500 deadline and the hide
  // push well past it (see the plain tooltip's keyboard test: the
  // spatial spring's frames leak a little app time through the polling
  // steps — do not assert near the boundary).
  await app.clock!.runFor(600)
  expect(app.shows('id:kb-rich-tooltip')).toBe(true)
  await app.clock!.runFor(1500)
  await app.waitFor('id:kb-rich-tooltip', { state: 'gone', timeout: 3000 })
})

test('focus-within: Tab moves from the persistent wrapper to its action, which activates; the next blur dismisses', async () => {
  const app = await open('./tests/fixtures/tooltip-keyboard.tsx', { platform: 'macos', clock: {} })
  // plain wrapper → plain input → rich wrapper → rich input → persistent wrapper.
  for (let i = 0; i < 5; i++) await app.keyboard.press('tab')
  await app.waitFor('id:kb-rich-pin-tooltip')
  // The hub's focus order moves top to bottom between the tooltip's
  // interactive elements: the next Tab reaches the action, and the wrapper's
  // blur must NOT unmount it first (the focus-within deferral).
  await app.keyboard.press('tab')
  expect(app.shows('id:kb-rich-pin-tooltip')).toBe(true)
  await app.keyboard.press('return')
  await app.waitFor('text:actions:1')
  await app.waitFor('id:kb-rich-pin-tooltip', { state: 'gone', timeout: 3000 })
})

test('the keyboard focus reveals a PERSISTENT rich tooltip, which outlives the timer and the blur dismisses', async () => {
  const app = await open('./tests/fixtures/tooltip-keyboard.tsx', { platform: 'macos', clock: {} })
  // plain wrapper → plain input → rich wrapper → rich input → persistent wrapper.
  for (let i = 0; i < 5; i++) await app.keyboard.press('tab')
  await app.waitFor('id:kb-rich-pin-tooltip')
  expect(app.texts()).toContain('Keyboard persistent rich')
  // PERSISTENT: no auto-hide timer at all — pushed well past the 1500ms
  // transient it is still up (a timer regression hides it under the clock).
  await app.clock!.runFor(3000)
  expect(app.shows('id:kb-rich-pin-tooltip')).toBe(true)
  // The blur dismisses it (androidx: receivedKeyboardFocus && isVisible &&
  // !isFocused → dismiss) — but only once focus leaves the tooltip PAIR. Tab
  // first moves to the action (focus-within keeps the pill up), then to the
  // input after it, which is the blur that closes it.
  await app.keyboard.press('tab')
  expect(app.shows('id:kb-rich-pin-tooltip')).toBe(true)
  await app.keyboard.press('tab')
  await app.waitFor('id:kb-rich-pin-tooltip', { state: 'gone', timeout: 3000 })
})

/* ─── accessibility tree: the pill is not one labelled element ─── */

test('a11y: the pill keeps its action exposed — no container-wide label, the action is a named button', async () => {
  const app = await open('./tests/fixtures/tooltip.tsx', { clock: {} })
  await app.longPress('id:rt-persistent')
  await app.waitFor('id:rt-persistent-action')
  // The action is a real button with its visible label — reachable, not
  // swallowed by a labelled container (iOS: a labelled non-container view is
  // one element and hides its children).
  expect(app.shows('role:button[Undo]')).toBe(true)
  expect(app.texts()).toContain('Undo')
  // The old pill-wide label ("Photo archived, Moved to your archive. Changed
  // your mind?") is gone: nsh has no tooltip role (the UNIMPLEMENTED note), so
  // the container stays neutral and the children are read by their guidance.
  expect(app.shows('label:Photo archived, Moved to your archive. Changed your mind?')).toBe(false)
  expect(app.texts()).toContain('Photo archived')
  expect(app.texts()).toContain('Moved to your archive. Changed your mind?')
  // The icon-only anchor's pressable wrapper is named by `anchorLabel`
  // (without it the wrapper would be an unnamed button: the wrapped content
  // is a text-less tile).
  expect(app.shows('label:Archive status')).toBe(true)
  await app.press('id:rt-persistent-action')
  await app.waitFor('id:rt-persistent-action', { state: 'gone' })
})

/* ─── the neutral wrapper (the plain tooltip's contract on the rich pill) ─── */

test('the neutral wrapper is not a Tab stop: the control inside is, and no wrapper focus reveal fires', async () => {
  const app = await open('./tests/fixtures/rich-tooltip-neutral.tsx', { platform: 'macos', clock: {} })
  await app.keyboard.press('tab')
  await app.wait(200)
  expect(app.shows('id:kb-rich-neutral-tooltip')).toBe(false)
  // Space activates the focused pressable — the Button inside, since the
  // neutral wrapper is not a stop.
  await app.keyboard.press('space')
  await app.waitFor('text:neutral presses:1')
  expect(app.shows('id:kb-rich-neutral-tooltip')).toBe(false)
})

test('the neutral wrapper still reveals a transient rich tooltip on hover while the control keeps its press', async () => {
  const app = await open('./tests/fixtures/rich-tooltip-neutral.tsx', { platform: 'web', clock: {} })
  expect(app.shows('id:kb-rich-neutral-tooltip')).toBe(false)
  await app.hover('id:kb-rich-neutral')
  await app.waitFor('id:kb-rich-neutral-tooltip')
  expect(app.texts()).toContain('Neutral rich tip')
  // The press reaches the Button inside (its own handler), not the wrapper.
  await app.press('id:kb-rich-neutral-button')
  await app.waitFor('text:neutral presses:1')
  // The wrapper's tap path never fired; the transient timer owns the hide.
  expect(app.shows('id:kb-rich-neutral-tooltip')).toBe(true)
})

/* ─── R21: link, two buttons, outside press, one-at-a-time, placement ─── */

test('placement: default is below and extends right, flips above at the bottom edge, and snaps clamps to 8dp', () => {
  // Free space: leading edge aligned so the card extends to the right of
  // the parent, below with the 4dp anchor gap.
  const free = richTooltipPlacement({
    anchor: {
      x: 300,
      y: 100,
      width: 80,
      height: 40,
    },
    pill: { width: 280, height: 120 },
    window: { width: 600, height: 800 },
  })
  expect(free.side).toBe('below')
  expect(free.x).toBe(300)
  expect(free.y).toBe(144)
  expect(free.x + 280).toBe(580)
  // Right window edge: the clamp lands on the 8dp grid and stays on-screen.
  const right = richTooltipPlacement({
    anchor: {
      x: 350,
      y: 100,
      width: 40,
      height: 40,
    },
    pill: { width: 280, height: 120 },
    window: { width: 390, height: 800 },
  })
  expect(right.x).toBe(96)
  expect(right.x % 8).toBe(0)
  expect(right.x + 280).toBeLessThanOrEqual(390 - 8)
  // Bottom edge: flip above, never covering the anchor.
  const above = richTooltipPlacement({
    anchor: { x: 40, y: 300, width: 80, height: 40 },
    pill: { width: 280, height: 120 },
    window: { width: 390, height: 400 },
  })
  expect(above.side).toBe('above')
  expect(above.y + 120).toBeLessThanOrEqual(300 - 4)
  // Narrow window: even the clamped 8dp position stays inside the margin.
  const narrow = richTooltipPlacement({
    anchor: { x: 280, y: 80, width: 40, height: 40 },
    pill: { width: 280, height: 100 },
    window: { width: 300, height: 500 },
  })
  expect(narrow.x).toBe(8)
  expect(narrow.x + 280).toBeLessThanOrEqual(300 - 8)
})

test('rich link and two buttons: link is a role=link stop, press keeps it open, buttons follow in order', async () => {
  const app = await open('./tests/fixtures/rich-tooltip-r21.tsx', { platform: 'macos', clock: {} })
  // The fixture's first stop is the outside button; the rich wrapper is next.
  await app.keyboard.press('tab')
  await app.keyboard.press('tab')
  await app.waitFor('id:rt-rich-tooltip')
  expect(app.count('role:link[Documentation]')).toBe(1)
  expect(app.count('role:button[Accept]')).toBe(1)
  expect(app.count('role:button[Dismiss]')).toBe(1)
  // Focus order: wrapper → link → Accept → Dismiss.
  await app.keyboard.press('tab')
  await app.keyboard.press('return')
  expect(app.texts()).toContain('link:1 primary:0 secondary:0 outside:0')
  expect(app.shows('id:rt-rich-tooltip')).toBe(true)
  await app.keyboard.press('tab')
  await app.keyboard.press('tab')
  await app.keyboard.press('return')
  await app.waitFor('id:rt-rich-tooltip', { state: 'gone', timeout: 3000 })
  expect(app.texts()).toContain('link:1 primary:0 secondary:1 outside:0')
})

test('rich secondary action: fires once and dismisses the persistent tooltip', async () => {
  const app = await open('./tests/fixtures/rich-tooltip-r21.tsx', { clock: {} })
  await app.press('id:rt-rich')
  await app.waitFor('id:rt-rich-action-secondary')
  await app.press('id:rt-rich-action-secondary')
  await app.waitFor('id:rt-rich-tooltip', { state: 'gone', timeout: 3000 })
  expect(app.texts()).toContain('link:0 primary:0 secondary:1 outside:0')
})

test('persistent rich tooltip dismisses on an outside press; transient leaves the outside press alone', async () => {
  const persistent = await open('./tests/fixtures/rich-tooltip-r21.tsx', { clock: {} })
  await persistent.press('id:rt-rich')
  await persistent.waitFor('id:rt-rich-tooltip')
  await persistent.waitFor('id:rt-rich-catch')
  await persistent.press('id:rt-rich-catch')
  await persistent.waitFor('id:rt-rich-tooltip', { state: 'gone', timeout: 3000 })

  const transient = await open('./tests/fixtures/rich-tooltip-r21.tsx', { clock: {} })
  await transient.longPress('id:rt-second')
  await transient.waitFor('id:rt-second-tooltip')
  expect(transient.shows('id:rt-second-catch')).toBe(false)
  await transient.press('id:rt-outside')
  await transient.waitFor('text:link:0 primary:0 secondary:0 outside:1')
  expect(transient.shows('id:rt-second-tooltip')).toBe(true)
})

test('showing a second rich tooltip immediately closes the first', async () => {
  const app = await open('./tests/fixtures/rich-tooltip-r21.tsx', { clock: {} })
  await app.longPress('id:rt-second')
  await app.waitFor('id:rt-second-tooltip')
  await app.press('id:rt-rich')
  await app.waitFor('id:rt-rich-tooltip')
  await app.waitFor('id:rt-second-tooltip', { state: 'gone', timeout: 3000 })
})

test('one-at-a-time asks a controlled instance to close through onDismiss', async () => {
  const app = await open('./tests/fixtures/tooltip.tsx', { clock: {}, platform: 'macos' })
  await app.press('id:rt-manual-toggle')
  await app.waitFor('id:rt-manual-tooltip')
  await app.longPress('id:rt-transient')
  await app.waitFor('id:rt-transient-tooltip')
  await app.waitFor('id:rt-manual-tooltip', { state: 'gone', timeout: 3000 })
  expect(app.texts()).toContain('rich manual actions:0 dismissals:1')
})

test('a secondary action alone also makes the tooltip persistent and dismisses on press', async () => {
  const app = await open('./tests/fixtures/rich-tooltip-r21.tsx', { clock: {} })
  await app.press('id:rt-secondary-only')
  await app.waitFor('id:rt-secondary-only-action-secondary')
  await app.clock!.runFor(1700)
  expect(app.shows('id:rt-secondary-only-tooltip')).toBe(true)
  await app.press('id:rt-secondary-only-action-secondary')
  await app.waitFor('id:rt-secondary-only-tooltip', { state: 'gone', timeout: 3000 })
  expect(app.texts()).toContain('link:0 primary:0 secondary:1 outside:0')
})
