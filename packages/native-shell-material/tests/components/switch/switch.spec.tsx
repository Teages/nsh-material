/**
 * Switch — the controlled toggle behavior.
 *
 * Colors and geometry are DECLARED in `./tokens.ts`; their resolution belongs
 * to the token suite and the row addresses to `tests/foundation/
 * token-naming.spec.tsx`, so this suite does not replay `comp.switch.* →
 * md.sys.* → #hex` through fixture probes. What it owns is what the
 * declaration cannot answer: the controlled cycle, disabled gating, the icon
 * configuration, the platform press feedback, the androidx travel math and the
 * focus-indicator mapping.
 */

import type { SwitchTokenContract } from '../../../src/components/switch/tokens'

import type { ComponentTokenTree } from '../../../src/foundation/token/component-tokens'
import { open } from 'nsh/test'
import { expect, test } from 'vitest'
import { createThemeSource, lightSys, materialRef } from '../../../src'
import {
  stateLayerCircle,
  switchDragOffset,
  switchDragTarget,
  switchFocusIndicator,
  switchTargetOutset,
  travel,
} from '../../../src/components/switch'
import { SWITCH_TOKENS } from '../../../src/components/switch/tokens'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

test('toggle cycle: presses report onChange(true) then onChange(false)', async () => {
  const app = await open('./tests/fixtures/switch.tsx', { clock: {} })
  expect(app.texts()).toContain('plain: off')
  await app.press('id:sw-plain')
  await app.waitFor('text:plain: on')
  await app.press('id:sw-plain')
  await app.waitFor('text:plain: off')
  // A switch mounted checked toggles back and forth too.
  await app.press('id:sw-preset')
  await app.waitFor('text:preset: off')
  await app.press('id:sw-preset')
  await app.waitFor('text:preset: on')
})

test('a11y contract: one switch element named by its label; pressing it toggles', async () => {
  const app = await open('./tests/fixtures/switch.tsx', { clock: {} })
  // The track is the one control (role="switch", named by its label): the
  // handle and the icon layers inside it are decorative, not extra stops.
  expect(app.count('role:switch[plain]')).toBe(1)
  await app.press('role:switch[plain]')
  await app.waitFor('text:plain: on')
})

test('icons contract: the icon configuration toggles like the plain one', async () => {
  const app = await open('./tests/fixtures/switch.tsx', { clock: {} })
  await app.press('id:sw-icons')
  await app.waitFor('text:icons: on')
  await app.press('id:sw-icons')
  await app.waitFor('text:icons: off')
  // The glyphs are Canvas (unreadable headlessly): the icon configuration is
  // proven by the toggle itself still reporting; the 16dp sizes are the
  // declaration's, resolved by the token suite.
})

test('disabled: presses rejected and onChange never fires', async () => {
  const app = await open('./tests/fixtures/switch.tsx', { clock: {} })
  await expect(() => app.press('id:sw-locked')).rejects.toThrow()
  expect(app.enabled('id:sw-locked')).toBe(false)
  expect(app.texts()).toContain('locked: on')
})

test('platform branches: android (native ripple) and web (ink) press and hover without error', async () => {
  const android = await open('./tests/fixtures/switch.tsx', { clock: {}, platform: 'android' })
  await android.press('id:sw-plain')
  await android.waitFor('text:plain: on')
  const web = await open('./tests/fixtures/switch.tsx', { clock: {}, platform: 'web' })
  await web.press('id:sw-plain')
  await web.waitFor('text:plain: on')
  // The hover signal path (child handle colors) must not throw.
  await web.hover('id:sw-plain')
})

test('state layer: a decorative circle appears at the handle on hover and focus only', async () => {
  // Hover needs a pointer platform (the headless default is a phone).
  const app = await open('./tests/fixtures/switch.tsx', { clock: {}, platform: 'web' })
  // No whole-track blend: the hover cue is the circle at the handle (the
  // hub accessibility page's "the hover area grows").
  expect(app.shows('id:sw-plain-state-layer')).toBe(false)
  await app.hover('id:sw-plain')
  expect(app.shows('id:sw-plain-state-layer')).toBe(true)
  await app.hover('id:sw-icons')
  expect(app.shows('id:sw-plain-state-layer')).toBe(false)
  // A disabled switch shows no hover circle.
  await app.hover('id:sw-locked')
  expect(app.shows('id:sw-locked-state-layer')).toBe(false)

  // Keyboard focus shows it too; moving on removes it.
  const mac = await open('./tests/fixtures/switch.tsx', { clock: {}, platform: 'macos' })
  await mac.keyboard.press('tab')
  expect(mac.shows('id:sw-plain-state-layer')).toBe(true)
  await mac.keyboard.press('tab')
  expect(mac.shows('id:sw-plain-state-layer')).toBe(false)
})

test('drag: a release past the midpoint toggles on and back off; the disabled switch never drags', async () => {
  const app = await open('./tests/fixtures/switch.tsx', { clock: {} })
  // Headless sampling note (measured): the harness drag moves in 10dp
  // steps (nsh-testing pointer.rs:23 DRAG_STEP), so 6–10dp arrive as the
  // platform tap and 11–20dp engage neither tap nor pan (a harness dead
  // zone, not product behavior); 22dp+ engages the pan responder. Real
  // pointers move per frame, where the 6pt claim precedes the press slop.
  // The 24dp drags below are the stable pan path; the midpoint rule is
  // pinned independently by switchDragTarget.
  // Past the midpoint toggles on; dragging back toggles off.
  await app.drag('id:sw-plain', { x: 24, y: 0 })
  await app.waitFor('text:plain: on')
  await app.drag('id:sw-plain', { x: -24, y: 0 })
  await app.waitFor('text:plain: off')
  // The disabled switch never drags. The engine may refuse a disabled
  // gesture (hence the tolerated throw), but the app must stay alive: a real
  // press after the attempt still toggles.
  try {
    await app.drag('id:sw-locked', { x: 24, y: 0 })
  }
  catch {}
  expect(app.texts()).toContain('locked: on')
  await app.press('id:sw-plain')
  await app.waitFor('text:plain: on')
})

test('drag then keyboard: a drag does not swallow the next Space activation', async () => {
  // The web headless platform has BOTH a pointer drag and the keyboard focus
  // (the phone has no keyboard focus; the raw touch drag has no macos path).
  const app = await open('./tests/fixtures/switch.tsx', { clock: {}, platform: 'web' })
  // The pan grant cancels the gesture's press (no release Press), so a drag
  // leaves no suppression state at all: the next keyboard activation must
  // toggle. Tab lands on the first switch (the fixture's first stop); Space
  // sends PressDown → PressUp → Press with no touch events
  // (nsh-testing/src/headless/keyboard.rs:101-107).
  await app.drag('id:sw-plain', { x: 24, y: 0 })
  await app.waitFor('text:plain: on')
  await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor('text:plain: off')
})

test('ink clip layer: the non-Android pressed ink has its own clip layer; Android keeps the native ripple', async () => {
  const app = await open('./tests/fixtures/switch.tsx', { clock: {} })
  // The root no longer clips (the hover halo extends past the track); the
  // pressed ink keeps its rounded clip through this decorative layer.
  expect(app.shows('id:sw-plain-ink')).toBe(true)
  const android = await open('./tests/fixtures/switch.tsx', { clock: {}, platform: 'android' })
  expect(android.shows('id:sw-plain-ink')).toBe(false)
})

test('icon configuration: selected-only mounts the check layer and no close layer', async () => {
  const app = await open('./tests/fixtures/switch.tsx', { clock: {} })
  // Config 1 (no icons): neither glyph layer exists.
  expect(app.shows('id:sw-plain-icon-on')).toBe(false)
  expect(app.shows('id:sw-plain-icon-off')).toBe(false)
  // Config 3 (both): both layers exist.
  expect(app.shows('id:sw-icons-icon-on')).toBe(true)
  expect(app.shows('id:sw-icons-icon-off')).toBe(true)
  // Config 2 (selected only): the check layer exists on the on handle; the
  // close layer does not exist at all (the off handle stays glyph-free).
  expect(app.shows('id:sw-icons-selected-icon-on')).toBe(true)
  expect(app.shows('id:sw-icons-selected-icon-off')).toBe(false)
  expect(app.shows('id:sw-icons-selected-off-icon-on')).toBe(true)
  expect(app.shows('id:sw-icons-selected-off-icon-off')).toBe(false)
  // The selected-only configuration still toggles.
  await app.press('id:sw-icons-selected-off')
  await app.waitFor('text:icons-selected-off: on')
})

test('state layer geometry: the 40dp circle centers on the 24dp handle box (inset −8, radius 20)', () => {
  expect(stateLayerCircle(40, 24)).toEqual({ size: 40, inset: -8, radius: 20 })
  expect(stateLayerCircle(24, 24)).toEqual({ size: 24, inset: 0, radius: 12 })
})

test('drag math: the offset clamps to the travel and the midpoint decides the release state', () => {
  expect(switchDragOffset(0, 8, 20)).toBe(8)
  expect(switchDragOffset(0, 40, 20)).toBe(20)
  expect(switchDragOffset(20, -40, 20)).toBe(0)
  expect(switchDragOffset(10, 4, 20)).toBe(14)
  expect(switchDragTarget(10, 20)).toBe(false) // exactly the midpoint: off
  expect(switchDragTarget(10.5, 20)).toBe(true)
  expect(switchDragTarget(20, 20)).toBe(true)
  expect(switchDragTarget(0, 20)).toBe(false)
})

test('travel: the handle offset is androidx\'s checked offset minus the box\'s rest inset', () => {
  // The one derived number the component computes (a pure function over the
  // declared 52dp track and the constant 24dp handle box, not a token read):
  // the token values themselves are the declaration's. The box is the
  // selected/with-icon rest size, so the slide is 24 − (32 − 24)/2 = 20 for
  // every configuration; the unselected rest shrinks about the box center.
  expect(travel()).toBe(20)
})

test('focus indicator: the hub\'s 3dp/2dp ring reaches the family\'s rows; an assignment wins, and a null row or a non-positive thickness draws none', () => {
  // specs.md Focused › Focus indicator is 3dp secondary, 2dp outside the
  // track: the family's rows resolve the sys focus indicator, and the color
  // still comes from the token (secondary).
  const defaults = componentTokenTree(SWITCH_TOKENS, BASE, 'switch')
  expect(defaults.focus.indicator.thickness()).toBe(3)
  expect(defaults.focus.indicator.offset()).toBe(2)
  expect(switchFocusIndicator(defaults)).toEqual({
    outlineWidth: 3,
    outlineOffset: 2,
    outlineColor: defaults.focus.indicator.color(),
    outlineStyle: 'solid',
  })
  // A theme assignment at the published rows is CONSUMED (nsh's outline is
  // the native channel for a line outside the border).
  const stub = {
    focus: {
      indicator: {
        thickness: () => 4,
        offset: () => 1,
        color: () => '#6750a4',
      },
    },
  } as ComponentTokenTree<SwitchTokenContract>
  expect(switchFocusIndicator(stub)).toEqual({
    outlineWidth: 4,
    outlineOffset: 1,
    outlineColor: '#6750a4',
    outlineStyle: 'solid',
  })
  // A null row draws no ring (the theme's off switch), and so does a
  // non-positive thickness.
  const hidden = {
    focus: {
      indicator: {
        thickness: () => 0,
        offset: () => 2,
        color: () => '#6750a4',
      },
    },
  } as ComponentTokenTree<SwitchTokenContract>
  expect(switchFocusIndicator(hidden)).toEqual({})
  const unset = (thickness: number | null, offset: number | null) =>
    ({
      focus: {
        indicator: {
          thickness: () => thickness,
          offset: () => offset,
          color: () => '#6750a4',
        },
      },
    }) as ComponentTokenTree<SwitchTokenContract>
  expect(switchFocusIndicator(unset(null, 2))).toEqual({})
  expect(switchFocusIndicator(unset(3, null))).toEqual({})
})

test('target outset: the 32dp track needs 8dp on every side to reach 48dp', () => {
  // The shorter side decides (hitSlopForTarget). 52×32 → 8, so the web border
  // box is 68×48 and the painted track stays 52×32 inside it. A track that
  // already meets 48dp on both sides does not grow.
  expect(switchTargetOutset(52, 32)).toBe(8)
  expect(switchTargetOutset(52, 48)).toBe(0)
  expect(switchTargetOutset(48, 48)).toBe(0)
})
