/**
 * RichTooltip — the prop combinations, driven through the tooltips playground.
 *
 * The playground's knobs are the rich card's props and its examples sweep one of
 * them with the others held, so a combination is an address
 * (`view=action&action=undo`) rather than a fixture row. What is asserted is
 * the component's: both action slots firing once and dismissing, the
 * `trigger` gate (`open` alone, every hide request through `onDismiss`), the
 * `autoHideMs` window and the transient wrapper-tap convenience of an `"anchor"`
 * wrapper (a `"neutral"` one takes no tap: `./rich-tooltip.test.tsx`), the `caret`
 * field mounting the triangle per placement, and the platform press branches.
 * The persistence matrix (an action or a link with no `autoHideMs`), the single
 * open slot, the outside-press strips, the keyboard reveals and the caret's
 * laid-out frame are `./rich-tooltip.test.tsx`'s — the playground's `autoHideMs`
 * knob always carries a value, so it cannot express the unset delay those turn
 * on. The playground's own wiring is
 * `playgrounds/tooltips/tooltips.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const CARETS = [
  'none',
  'above',
  'below',
  'start',
  'end',
] as const

const PILL = 'id:subject-anchor-tooltip'

function openTooltips(params: Record<string, unknown> = {}, options: { height?: number, platform?: 'android' | 'web' | 'macos', width?: number } = {}): Promise<App> {
  return openPlayground('tooltips', { kind: 'rich', ...params }, options)
}

test('default placement: the caret-less card sits below and to the right of its anchor (bottom-right, web)', async () => {
  const app = await openTooltips({ trigger: 'controlled', open: true }, { platform: 'web', width: 1200, height: 900 })
  await app.waitFor(PILL)
  const pill = app.layout(PILL)!
  const anchor = app.layout('id:subject')!
  // The design page's default: the pill's left edge at the parent's right edge, below the parent.
  expect(pill.x).toBe(anchor.x + anchor.width)
  expect(pill.y).toBeGreaterThanOrEqual(anchor.y + anchor.height)
  expect(pill.clipped).toBe(false)
})

test('both action slots: each fires exactly once and dismisses the tooltip it sits in', async () => {
  const cases = [
    {
      params: { action: 'undo' },
      testID: 'id:subject-anchor-action',
      event: 'onAction',
    },
    {
      params: { secondaryAction: true },
      testID: 'id:subject-anchor-action-secondary',
      event: 'onSecondaryAction',
    },
    {
      params: { action: 'undo', secondaryAction: true },
      testID: 'id:subject-anchor-action',
      event: 'onAction',
    },
    {
      params: { action: 'undo', secondaryAction: true },
      testID: 'id:subject-anchor-action-secondary',
      event: 'onSecondaryAction',
    },
  ]
  for (const { params, testID, event } of cases) {
    const app = await openTooltips({ trigger: 'controlled', open: true, ...params })
    await app.waitFor(testID)
    await app.press(testID)
    await app.waitFor(PILL, { state: 'gone' })
    expect(events(app, event)).toHaveLength(1)
    expect(events(app, 'onDismiss')).toHaveLength(1)
  }
})

test('controlled trigger: `open` alone shows it, every hide request reports through onDismiss', async () => {
  const app = await openTooltips({ action: 'undo', trigger: 'controlled' })
  expect(app.shows(PILL)).toBe(false)
  expect(events(app, 'onDismiss')).toEqual([])
  // The caller's `open` is the only reveal channel: no gesture wiring runs.
  await app.press('id:subject')
  await app.waitFor(PILL)
  expect(app.enabled('id:subject-anchor-action')).toBe(true)
  // The action runs the caller's handler once AND is a hide REQUEST.
  await app.press('id:subject-anchor-action')
  await app.waitFor(PILL, { state: 'gone' })
  expect(events(app, 'onAction')).toHaveLength(1)
  expect(events(app, 'onDismiss')).toHaveLength(1)
  // Reopened, Escape is the same request — and its binding are gone with the
  // pill, so a second Escape reports nothing.
  await app.press('id:subject')
  await app.waitFor(PILL)
  await app.keyboard.press('escape')
  await app.waitFor(PILL, { state: 'gone' })
  expect(events(app, 'onDismiss')).toHaveLength(2)
  await app.keyboard.press('escape')
  expect(events(app, 'onDismiss')).toHaveLength(2)
  // The caller's own toggle is a visibility change, not a hide request.
  await app.press('id:subject')
  await app.waitFor(PILL)
  await app.press('id:subject')
  await app.waitFor(PILL, { state: 'gone' })
  expect(events(app, 'onDismiss')).toHaveLength(2)
})

test('autoHideMs: an anchor wrapper\'s tap closes a transient card early, otherwise its window does', async () => {
  // The playground's default wrapper is neutral, and a neutral one takes no tap.
  const app = await openTooltips({ autoHideMs: 750, wrapper: 'anchor', trigger: 'longpress' })
  await app.longPress('id:subject')
  await app.waitFor(PILL)
  // A tap on the anchor wrapper hides a transient card (the no-action convenience).
  await app.press('id:subject')
  await app.waitFor(PILL, { state: 'gone' })
  // Revealed again, the explicit window runs out: push past the 750ms and the
  // exit fades.
  await app.longPress('id:subject')
  await app.waitFor(PILL)
  await app.clock!.runFor(1200)
  await app.waitFor(PILL, { state: 'gone', timeout: 3000 })
})

test('caret: every placement mounts its triangle, `none` stays bare, and it clears with the pill', async () => {
  for (const caret of CARETS) {
    const app = await openTooltips({ caret, trigger: 'controlled', open: true })
    await app.waitFor(PILL)
    if (caret === 'none')
      expect(app.shows('id:subject-anchor-caret')).toBe(false)
    else
      await app.waitFor('id:subject-anchor-caret')
    await app.press('id:subject')
    await app.waitFor(PILL, { state: 'gone' })
    expect(app.shows('id:subject-anchor-caret')).toBe(false)
  }
})

test('platforms: the action fires on android; on web the hover reveals and the pointer leaving closes at once', async () => {
  const android = await openTooltips({ action: 'undo', trigger: 'controlled', open: true }, { platform: 'android' })
  await android.waitFor('id:subject-anchor-action')
  await android.press('id:subject-anchor-action')
  await android.waitFor(PILL, { state: 'gone' })
  expect(events(android, 'onAction')).toHaveLength(1)

  // The gestured transient card on the default neutral wrapper, which takes no tap.
  const web = await openTooltips({ trigger: 'longpress' }, { platform: 'web' })
  // The hover reveal + the ink's hover-origin tracking must not throw.
  await web.hover('id:subject')
  await web.waitFor(PILL)
  // The pointer leaving the wrapper is the hide, at once (androidx
  // `PointerEventType.Exit` → `state.dismiss()`): 600ms carries the exit fade,
  // where the 1500ms transient would still show the card. The bar is the
  // landing pad: an icon button's hover ink pumps frames, and app time with
  // them, past that window on its own.
  await web.hover('id:bar')
  await web.clock!.runFor(600)
  expect(web.shows(PILL)).toBe(false)
})
