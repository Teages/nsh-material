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
import { switchFocusIndicator, travel } from '../../../src/components/switch'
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

test('travel: the handle offset is androidx\'s checked offset minus the box\'s rest inset', () => {
  // The one derived number the component computes (a pure function over the
  // declared 52dp track and the constant 24dp handle box, not a token read):
  // the token values themselves are the declaration's. The box is the
  // selected/with-icon rest size, so the slide is 24 − (32 − 24)/2 = 20 for
  // every configuration; the unselected rest shrinks about the box center.
  expect(travel()).toBe(20)
})

test('focus indicator: the unpublished sys values draw no ring; assigned thickness/offset wire the nsh outline channel', () => {
  // Defaults are the hub's sys references, whose numeric values are absent
  // from both pinned snapshots (sys.json focusIndicator note): the resolver
  // returns no outline and the focus state layer stays the cue.
  const defaults = componentTokenTree(SWITCH_TOKENS, BASE, 'switch')
  expect(switchFocusIndicator(defaults)).toEqual({})
  // A theme assignment at the published rows is CONSUMED (nsh's outline is
  // the native channel for a line outside the border).
  const stub = {
    focus: {
      indicator: {
        thickness: () => 3,
        offset: () => 2,
        color: () => '#6750a4',
      },
    },
  } as ComponentTokenTree<SwitchTokenContract>
  expect(switchFocusIndicator(stub)).toEqual({
    outlineWidth: 3,
    outlineOffset: 2,
    outlineColor: '#6750a4',
    outlineStyle: 'solid',
  })
})
