/**
 * RichTooltip — the behavior matrix (persistence, the dismissal paths, the
 * single open slot, the keyboard reveal) and the rich token set's DEFINITION
 * shape.
 *
 * Split out of the Tooltip suite (which keeps the plain variant): the two
 * variants share one fixture, `tests/fixtures/tooltip.tsx`,
 * but they are separate components with separate token sets, so each family
 * owns its suite. This file drives that same fixture through the rich ids
 * (`rt-*`); the plain one (`tt-*`) lives in `../tooltip/tooltip.test.tsx`.
 *
 * The prop combinations (the `trigger` gate's controlled path, the action
 * slots firing once and dismissing, the explicit `autoHideMs` window, the
 * `caret` field per placement, the platform press branches) are
 * `./rich-tooltip-playground.test.tsx`'s. `trigger="hover"` is no playground
 * knob: the wrapper contract it turns on is asserted here, next to the neutral
 * wrapper's.
 *
 * The md.comp.rich-tooltip rows (surface-container container, the on-surface-
 * variant type rows, the primary action with its per-state label/layer rows)
 * are DECLARED in `./tokens.ts`, so their resolution — light, dark or themed —
 * is the token core's contract (`tests/foundation/component-tokens.test.tsx`,
 * `material-theme.test.tsx`) and the row addresses are guarded by
 * `tests/foundation/token-naming.test.tsx`. What is left here is what only the
 * definition or the real component can answer: the row SHAPE (paths + derive
 * form), the persistence matrix an unset `autoHideMs` turns on, the
 * interaction/dismissal matrix, and the caret geometry.
 */

import type { BaseTheme, TokenNode } from '../../../src/foundation/token/material-theme'

import { expect, open, test } from 'nsh/test'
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

test('a rich tooltip with an action stays open until dismissed (no timer, wrapper taps ignored)', async () => {
  const app = await open('../../fixtures/tooltip.tsx', { clock: {} })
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
  const app = await open('../../fixtures/tooltip.tsx', { clock: {} })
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
  const app = await open('../../fixtures/tooltip.tsx', { clock: {} })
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

test('the transient rich tooltip reveals on hover, and the pointer leaving dismisses it at once (web)', async () => {
  const app = await open('../../fixtures/tooltip.tsx', { platform: 'web', clock: {} })
  // Hover reveals a TRANSIENT rich tooltip (hub §Behavior)…
  await app.hover('id:rt-transient')
  await app.waitFor('id:rt-transient-tooltip')
  // …and leaving is the hide, at once: androidx BasicTooltip's
  // `PointerEventType.Exit` → `state.dismiss()` for a non-persistent tooltip.
  // (The hub's "1.5 seconds after navigating away" is kept as the 1500ms
  // transient of the reveals that leave no pointer on the anchor — the touch
  // long press, the keyboard focus.) 600ms carries the exit fade (the alpha
  // spring is quick; the spatial scale axis settles ~250 ms), half a linger:
  // had the old one run, the pill would still be up here.
  await app.hover('id:tt-hover-away')
  await app.clock!.runFor(600)
  expect(app.shows('id:rt-transient-tooltip')).toBe(false)
})

test('hover does NOT reveal a persistent actionable rich tooltip (hub ruling)', async () => {
  const app = await open('../../fixtures/tooltip.tsx', { platform: 'web', clock: {} })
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
  const app = await open('../../fixtures/tooltip.tsx', { clock: {} })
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

test('the rich caret points at the anchor\'s center once measured, and follows a runtime anchor resize', async () => {
  const app = await open('../../fixtures/tooltip.tsx', { clock: {} })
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

/* ─── keyboard focus reveal (the shared androidx keyboardBehavior) ─── */

/* androidx BasicTooltip's keyboardBehavior is shared by the plain and rich
 * boxes, so the rich wrapper — a Tab stop because it takes presses —
 * reveals on focus. The persistence matrix still governs the while-shown
 * timing (androidx's show(PreventUserInput) is neither persistent nor
 * UserInput): a transient one takes the 1500ms timeout, a persistent one
 * stays up until the blur. The dedicated fixture keeps the wrappers and
 * their following Inputs as the only stops (one Tab per row). */
test('the keyboard focus reveals the transient rich tooltip and its 1500ms transient runs', async () => {
  const app = await open('../../fixtures/tooltip-keyboard.tsx', { platform: 'macos', clock: {} })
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
  const app = await open('../../fixtures/tooltip-keyboard.tsx', { platform: 'macos', clock: {} })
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
  const app = await open('../../fixtures/tooltip-keyboard.tsx', { platform: 'macos', clock: {} })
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

/* ─── accessibilityDescribedBy: trigger → mounted pill ─── */

test('a11y: the anchor wrapper describes itself with the mounted rich pill and clears on blur', async () => {
  const app = await open('../../fixtures/tooltip-keyboard.tsx', { platform: 'macos', clock: {} })
  expect(app.accessibility('id:kb-rich')?.description).toBeUndefined()
  // plain wrapper → plain input → rich wrapper.
  for (let i = 0; i < 3; i++) await app.keyboard.press('tab')
  await app.waitFor('id:kb-rich-tooltip')
  await app.waitUntil(() => app.accessibility('id:kb-rich')?.description === 'Keyboard rich')
  // Tab to the input after the wrapper: the pill leaves and the description clears.
  await app.keyboard.press('tab')
  await app.waitFor('id:kb-rich-tooltip', { state: 'gone', timeout: 3000 })
  await app.waitUntil(() => app.accessibility('id:kb-rich')?.description === undefined)
})

test('a11y: a neutral rich wrapper describes the Button inside, and skips an anchorLabel identical to the text', async () => {
  const neutral = await open('../../fixtures/rich-tooltip-neutral.tsx', { platform: 'web', clock: {} })
  expect(neutral.accessibility('id:kb-rich-neutral-button')?.description).toBeUndefined()
  await neutral.hover('id:kb-rich-neutral')
  await neutral.waitFor('id:kb-rich-neutral-tooltip')
  await neutral.waitUntil(() =>
    neutral.accessibility('id:kb-rich-neutral-button')?.description === 'Neutral rich tip')
  expect(neutral.accessibility('id:kb-rich-neutral')?.description).toBeUndefined()

  const dedup = await open('../../fixtures/rich-tooltip-dedup.tsx', { platform: 'web', clock: {} })
  await dedup.hover('id:rt-equal')
  await dedup.waitFor('id:rt-equal-tooltip')
  // The pill still shows; its text equals the anchor's own name, so no redundant description is
  // wired (the anchor derives its name from the text inside it).
  expect(dedup.accessibility('id:rt-equal')?.description).toBeUndefined()
})

/* ─── accessibility tree: the pill is not one labelled element ─── */

test('a11y: the pill keeps its action exposed — no container-wide label, the action is a named button', async () => {
  const app = await open('../../fixtures/tooltip.tsx', { clock: {} })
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

/* ─── the neutral wrapper, and the hover-only trigger (the plain tooltip's contract on the rich
 * pill) ─── */

test('the neutral wrapper is not a Tab stop: the control inside is, and no wrapper focus reveal fires', async () => {
  const app = await open('../../fixtures/rich-tooltip-neutral.tsx', { platform: 'macos', clock: {} })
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
  const app = await open('../../fixtures/rich-tooltip-neutral.tsx', { platform: 'web', clock: {} })
  expect(app.shows('id:kb-rich-neutral-tooltip')).toBe(false)
  await app.hover('id:kb-rich-neutral')
  await app.waitFor('id:kb-rich-neutral-tooltip')
  expect(app.texts()).toContain('Neutral rich tip')
  // The press reaches the Button inside (its own handler), not the wrapper.
  await app.press('id:kb-rich-neutral-button')
  await app.waitFor('text:neutral presses:1')
  // The wrapper has no tap path: the transient timer owns the hide.
  expect(app.shows('id:kb-rich-neutral-tooltip')).toBe(true)
})

/* The fixture's bare tiles sit on a surface that HEARS presses
 * (`kb-rich-neutral-behind`): a press that no view in the tooltip takes falls
 * through to it, and its counter is what says the wrapper took none. */
test('the neutral wrapper takes no press of its own: the long press still reveals, and a tap on the bare tile falls through — it neither hides nor reveals', async () => {
  const app = await open('../../fixtures/rich-tooltip-neutral.tsx', { clock: {} })
  // The touch long press is the default trigger's on a neutral wrapper too.
  await app.longPress('id:kb-rich-neutral-tile-anchor')
  await app.waitFor('id:kb-rich-neutral-tile-tooltip')
  // The tap goes THROUGH the wrapper to the surface behind, and hides nothing:
  // 400ms is past the exit fade a wrapper tap would have started, and well
  // short of the 1500ms transient that owns the hide.
  await app.press('id:kb-rich-neutral-tile-anchor')
  await app.waitFor('text:through presses:1')
  await app.clock!.runFor(400)
  expect(app.shows('id:kb-rich-neutral-tile-tooltip')).toBe(true)
  await app.clock!.runFor(1600)
  await app.waitFor('id:kb-rich-neutral-tile-tooltip', { state: 'gone', timeout: 3500 })
  // A persistent one is not revealed by the tap either (the anchor wrapper's
  // tap-to-reveal is off under a neutral wrapper)…
  await app.press('id:kb-rich-neutral-pin-anchor')
  await app.waitFor('text:through presses:2')
  await app.clock!.runFor(300)
  expect(app.shows('id:kb-rich-neutral-pin-tooltip')).toBe(false)
  // …while the row is wired all the same: the long press reveals it, and its
  // action runs and dismisses.
  await app.longPress('id:kb-rich-neutral-pin-anchor')
  await app.waitFor('id:kb-rich-neutral-pin-action')
  await app.press('id:kb-rich-neutral-pin-action')
  await app.waitFor('id:kb-rich-neutral-pin-action', { state: 'gone' })
  await app.waitFor('text:pin actions:1')
})

/* `trigger="hover"`: the wrapper is neutral whatever `wrapper` says (the
 * fixture's row keeps the default), so the pointer is the only channel. */
test('`trigger="hover"`: a press, a long press and the Tab focus reveal nothing — the press falls through, the traversal passes over', async () => {
  const app = await open('../../fixtures/rich-tooltip-neutral.tsx', { platform: 'macos', clock: {} })
  // The tap is no view's in the tooltip: it reaches the surface behind.
  await app.press('id:kb-rich-hover-anchor')
  await app.waitFor('text:through presses:1')
  await app.clock!.runFor(300)
  expect(app.shows('id:kb-rich-hover-tooltip')).toBe(false)
  // The long press reaches that surface too, which has no long press: the
  // reveal the default trigger's wrapper would have made never comes.
  await app.longPress('id:kb-rich-hover-anchor')
  await app.clock!.runFor(600)
  expect(app.shows('id:kb-rich-hover-tooltip')).toBe(false)
  // The wrapper is no Tab stop: the traversal goes Button → the Button after
  // the tiles, over it, and no focus reveal fires on the way.
  await app.keyboard.press('tab')
  await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor('text:after presses:1')
  await app.clock!.runFor(300)
  expect(app.shows('id:kb-rich-hover-tooltip')).toBe(false)
})

test('`trigger="hover"`: the pointer reveals after the delay, and leaving dismisses at once (macos)', async () => {
  const app = await open('../../fixtures/rich-tooltip-neutral.tsx', { platform: 'macos', clock: {} })
  // The hover `delay` is honoured: nothing before it (the fixture's delay is 400ms)…
  await app.hover('id:kb-rich-hover-anchor')
  await app.clock!.runFor(200)
  expect(app.shows('id:kb-rich-hover-tooltip')).toBe(false)
  // …shown once it has passed…
  await app.clock!.runFor(300)
  await app.waitFor('id:kb-rich-hover-tooltip')
  // …and the pointer leaving is the hide, at once (androidx `PointerEventType.Exit`
  // → `state.dismiss()`): 600ms carries the exit fade, where a 1500ms linger
  // would still show the pill.
  await app.hover('id:kb-rich-hover-away')
  await app.clock!.runFor(600)
  expect(app.shows('id:kb-rich-hover-tooltip')).toBe(false)
})

/* `trigger="hover"` steps aside for a press on the control it wraps: the press is the control's
 * own (the wrapper claims none — a bare tile's tap falls through, above), and a pointer going down
 * hides the tooltip. */
test('`trigger="hover"`: a press on the control inside fires the control and hides the tooltip at once, and cancels a reveal still waiting out the delay', async () => {
  const app = await open('../../fixtures/rich-tooltip-neutral.tsx', { platform: 'web', clock: {} })
  // Shown after its delay…
  await app.hover('id:kb-rich-hover-btn-control')
  await app.waitFor('id:kb-rich-hover-btn-tooltip')
  // …and the press on the control is the control's: it fires once, and the tooltip is gone at
  // once — 600ms carries the exit fade, where the 1500ms transient would still show the pill.
  await app.press('id:kb-rich-hover-btn-control')
  await app.waitFor('text:hover button presses:1')
  await app.clock!.runFor(600)
  expect(app.shows('id:kb-rich-hover-btn-tooltip')).toBe(false)
  // A reveal in flight: the pointer leaves and comes back, and the press lands inside the delay.
  // The press fires, the pending reveal is cancelled, and nothing opens once the delay would have
  // passed (600ms carries it: well past the fixture's 400ms delay).
  await app.hover('id:kb-rich-hover-away')
  await app.hover('id:kb-rich-hover-btn-control')
  await app.clock!.runFor(200)
  expect(app.shows('id:kb-rich-hover-btn-tooltip')).toBe(false)
  await app.press('id:kb-rich-hover-btn-control')
  await app.waitFor('text:hover button presses:2')
  await app.clock!.runFor(600)
  expect(app.shows('id:kb-rich-hover-btn-tooltip')).toBe(false)
})

/* ─── R21: link, two buttons, outside press, one-at-a-time, placement ─── */

test('placement: default is below and to the right of the parent (bottom-right), shifts left / flips above at edges, and snaps clamps to 8dp', () => {
  // Free space: the pill's left edge sits at the parent's right edge — the design page's
  // bottom-right default — below with the 4dp anchor gap.
  const free = richTooltipPlacement({
    anchor: {
      x: 300,
      y: 100,
      width: 80,
      height: 40,
    },
    pill: { width: 280, height: 120 },
    window: { width: 800, height: 800 },
  })
  expect(free.side).toBe('below')
  expect(free.x).toBe(380)
  expect(free.y).toBe(144)
  expect(free.x).toBe(300 + 80)
  // Right window edge: it shifts to the left side of the parent instead of leaving the window.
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
  expect(right.x).toBe(350 - 280)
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
  const app = await open('../../fixtures/rich-tooltip-r21.tsx', { platform: 'macos', clock: {} })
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

test('persistent rich tooltip dismisses on an outside press; transient leaves the outside press alone', async () => {
  const persistent = await open('../../fixtures/rich-tooltip-r21.tsx', { clock: {} })
  await persistent.press('id:rt-rich')
  await persistent.waitFor('id:rt-rich-tooltip')
  await persistent.waitFor('id:rt-rich-catch')
  await persistent.press('id:rt-rich-catch')
  await persistent.waitFor('id:rt-rich-tooltip', { state: 'gone', timeout: 3000 })

  const transient = await open('../../fixtures/rich-tooltip-r21.tsx', { clock: {} })
  await transient.longPress('id:rt-second')
  await transient.waitFor('id:rt-second-tooltip')
  expect(transient.shows('id:rt-second-catch')).toBe(false)
  await transient.press('id:rt-outside')
  await transient.waitFor('text:link:0 primary:0 secondary:0 outside:1')
  expect(transient.shows('id:rt-second-tooltip')).toBe(true)
})

test('showing a second rich tooltip immediately closes the first', async () => {
  const app = await open('../../fixtures/rich-tooltip-r21.tsx', { clock: {} })
  await app.longPress('id:rt-second')
  await app.waitFor('id:rt-second-tooltip')
  await app.press('id:rt-rich')
  await app.waitFor('id:rt-rich-tooltip')
  await app.waitFor('id:rt-second-tooltip', { state: 'gone', timeout: 3000 })
})

test('one-at-a-time asks a controlled instance to close through onDismiss', async () => {
  const app = await open('../../fixtures/tooltip.tsx', { clock: {}, platform: 'macos' })
  await app.press('id:rt-manual-toggle')
  await app.waitFor('id:rt-manual-tooltip')
  await app.longPress('id:rt-transient')
  await app.waitFor('id:rt-transient-tooltip')
  await app.waitFor('id:rt-manual-tooltip', { state: 'gone', timeout: 3000 })
  expect(app.texts()).toContain('rich manual actions:0 dismissals:1')
})

test('a secondary action alone also makes the tooltip persistent and dismisses on press', async () => {
  const app = await open('../../fixtures/rich-tooltip-r21.tsx', { clock: {} })
  await app.press('id:rt-secondary-only')
  await app.waitFor('id:rt-secondary-only-action-secondary')
  await app.clock!.runFor(1700)
  expect(app.shows('id:rt-secondary-only-tooltip')).toBe(true)
  await app.press('id:rt-secondary-only-action-secondary')
  await app.waitFor('id:rt-secondary-only-tooltip', { state: 'gone', timeout: 3000 })
  expect(app.texts()).toContain('link:0 primary:0 secondary:1 outside:0')
})
