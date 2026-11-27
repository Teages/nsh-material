/**
 * Switch — the caller's label, the keyboard's focus circle and the androidx
 * math.
 *
 * Colors and geometry are DECLARED in `./tokens.ts`; their resolution belongs
 * to the token suite and the row addresses to `tests/foundation/
 * token-naming.test.tsx`, so this suite does not replay `comp.switch.* →
 * md.sys.* → #hex`. The prop combinations — the controlled cycle, the disabled
 * gate, the icon configurations, the drag release rule and the platform press
 * branches — are `./switch-playground.test.tsx`'s. What is left here is what a
 * playground cannot hold: the caller's label naming the one control, the
 * keyboard focus circle (the bar takes the first Tab stops), a drag followed by
 * a keyboard activation, the androidx travel math and the focus-indicator
 * mapping.
 */

import type { SwitchTokenContract } from '../../../src/components/switch/tokens'

import type { ComponentTokenTree } from '../../../src/foundation/token/component-tokens'
import { expect, open, test } from 'nsh/test'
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

test('a11y contract: one switch element named by its label; pressing it toggles', async () => {
  const app = await open('../../fixtures/switch.tsx', { clock: {} })
  // The track is the one control (role="switch", named by its label): the
  // handle and the icon layers inside it are decorative, not extra stops.
  expect(app.count('role:switch[plain]')).toBe(1)
  await app.press('role:switch[plain]')
  await app.waitFor('text:plain: on')
})

test('state layer: keyboard focus paints the circle at the handle; moving on drops it', async () => {
  // Keyboard focus needs a desktop platform (the headless driver's Tab). The
  // hover half is `./switch-playground.test.tsx`'s.
  const mac = await open('../../fixtures/switch.tsx', { clock: {}, platform: 'macos' })
  // No whole-track blend: the cue is the circle at the handle (the hub
  // accessibility page's "the hover area grows").
  expect(mac.shows('id:sw-plain-state-layer')).toBe(false)
  await mac.keyboard.press('tab')
  expect(mac.shows('id:sw-plain-state-layer')).toBe(true)
  await mac.keyboard.press('tab')
  expect(mac.shows('id:sw-plain-state-layer')).toBe(false)
})

test('drag then keyboard: a drag does not swallow the next Space activation', async () => {
  // The web headless platform has BOTH a pointer drag and the keyboard focus
  // (the phone has no keyboard focus; the raw touch drag has no macos path).
  const app = await open('../../fixtures/switch.tsx', { clock: {}, platform: 'web' })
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
