/**
 * Switch — the prop combinations, driven through the switch playground.
 *
 * The playground's knobs are the Switch's props, so a combination is an address
 * (`icons=selected&checked=true`) rather than a fixture row. What is asserted is
 * the component's: the controlled toggle cycle from either starting state, the
 * three icon configurations' glyph layers in both states, the disabled gate on
 * presses and drags, the drag release rule, and the platform branches (the
 * android ripple, the web ink and its hover circle). The fixture keeps what this
 * playground cannot hold — the caller's label on the switch's one control, the
 * keyboard focus circle (the bar takes the first Tab stops) and a drag followed
 * by a keyboard activation. The playground's own wiring is
 * `playgrounds/switch/switch.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const ICONS = ['none', 'selected', 'both'] as const

function openSwitch(
  params: Record<string, unknown> = {},
  options: { platform?: 'android' | 'web' } = {},
): Promise<App> {
  return openPlayground('switch', params, options)
}

/** Every state the subject asked the caller for, in order. */
function changes(app: App): (boolean | undefined)[] {
  return events(app, 'onChange').map(event => event.detail as boolean)
}

test('the toggle cycle: either starting state reports the flip it asks for', async () => {
  const off = await openSwitch()
  expect(off.accessibility('id:subject')?.checked).toBe('false')
  await off.press('id:subject')
  await off.press('id:subject')
  expect(changes(off)).toEqual([true, false])

  const on = await openSwitch({ checked: true })
  expect(on.accessibility('id:subject')?.checked).toBe('true')
  await on.press('id:subject')
  await on.press('id:subject')
  expect(changes(on)).toEqual([false, true])
})

test('a11y: the switch is one control, and a press reports the change it asks for', async () => {
  // The track is the one control: the handle and the icon layers inside it are
  // decorative, not extra stops.
  const app = await openSwitch()
  expect(app.count('role:switch')).toBe(1)
  await app.press('role:switch')
  expect(changes(app)).toEqual([true])
})

test('icons: every configuration mounts its own glyph layers in both states, and still toggles', async () => {
  for (const icons of ICONS) {
    for (const checked of [false, true] as const) {
      const app = await openSwitch({ icons, checked })
      // None: neither glyph layer exists. Both: both do. Selected-only: the
      // check layer exists on both handles and the close layer does not exist
      // at all (the off handle stays glyph-free).
      expect(app.shows('id:subject-icon-on')).toBe(icons !== 'none')
      expect(app.shows('id:subject-icon-off')).toBe(icons === 'both')
    }
  }
  const selected = await openSwitch({ icons: 'selected' })
  await selected.press('id:subject')
  expect(changes(selected)).toEqual([true])
})

test('disabled: no press, no drag and no report — and the app survives the attempt', async () => {
  const app = await openSwitch({ disabled: true })
  expect(app.enabled('id:subject')).toBe(false)
  await expect(() => app.press('id:subject')).rejects.toThrow()
  // The engine may refuse a disabled gesture (hence the tolerated throw), but
  // the app must stay alive: once the knob re-enables it, a press toggles.
  try {
    await app.drag('id:subject', { x: 24, y: 0 })
  }
  catch {}
  expect(events(app)).toEqual([])
  await app.press('id:expand')
  await app.waitFor('id:panel')
  await app.press('id:knob-disabled')
  await app.press('id:subject')
  expect(changes(app)).toEqual([true])
})

test('the drag path: a release past the midpoint toggles on and back off', async () => {
  // Headless sampling note (measured): the harness drag moves in 10dp steps
  // (nsh-testing pointer.rs:23 DRAG_STEP), so 6–10dp arrive as the platform tap
  // and 11–20dp engage neither tap nor pan (a harness dead zone, not product
  // behavior); 22dp+ engages the pan responder. Real pointers move per frame,
  // where the 6pt claim precedes the press slop. The 24dp drags below are the
  // stable pan path; the midpoint rule is pinned independently by
  // switchDragTarget.
  const app = await openSwitch()
  await app.drag('id:subject', { x: 24, y: 0 })
  await app.drag('id:subject', { x: -24, y: 0 })
  expect(changes(app)).toEqual([true, false])
})

test('platform branches: android keeps the native ripple, web inks and paints the hover circle; disabled paints none', async () => {
  const android = await openSwitch({}, { platform: 'android' })
  expect(android.shows('id:subject-ink')).toBe(false)
  await android.press('id:subject')
  expect(changes(android)).toEqual([true])

  // A phone renders the non-Android pressed ink over its own clip layer.
  const phone = await openSwitch()
  expect(phone.shows('id:subject-ink')).toBe(true)

  const web = await openSwitch({}, { platform: 'web' })
  expect(web.shows('id:subject-ink')).toBe(true)
  // No whole-track blend: the hover cue is the circle at the handle (the hub
  // accessibility page's "the hover area grows"), and it follows the pointer.
  expect(web.shows('id:subject-state-layer')).toBe(false)
  await web.hover('id:subject')
  expect(web.shows('id:subject-state-layer')).toBe(true)
  await web.hover('id:reload')
  expect(web.shows('id:subject-state-layer')).toBe(false)
  await web.press('id:subject')
  expect(changes(web)).toEqual([true])

  const locked = await openSwitch({ disabled: true }, { platform: 'web' })
  await locked.hover('id:subject')
  expect(locked.shows('id:subject-state-layer')).toBe(false)
})
