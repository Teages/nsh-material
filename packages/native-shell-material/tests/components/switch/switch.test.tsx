/**
 * Targeted validation for the token-stack Switch rebuild: the
 * controlled toggle cycle (onChange true/false), disabled gating, the
 * icons contract, the state colors through the exported `switchColors`
 * resolver (fixture probes), theme-switch reactivity, the platform
 * press-feedback branches (android ripple vs ink), the token paths and the
 * geometry.
 *
 * EVIDENCE BOUNDARY: the headless API reads TEXT
 * spans only and the switch renders none (its glyphs are Canvas icons),
 * so every color assertion runs through fixture probes bound to the
 * component's own `switchColors` RESOLVER (playground/tests/fixtures/switch.tsx) — they
 * verify the resolver's values and reactivity, NOT that the real nodes
 * visually update. Probes carry every resolved value as the probe text's
 * COLOR — the headless engine does not populate span
 * backgroundColor. Probes are queried as
 * `id:<probeID> >> text:<probeID>` (a bare top-level Text testID
 * registers no span range — only nested texts do).
 */

import type { SwitchTokenContract } from '../../../src/components/switch/tokens'

import type { ComponentTokenTree } from '../../../src/foundation/token/component-tokens'
import { expect, open, test } from 'nsh/test'
import { createThemeSource, lightSys, materialRef } from '../../../src'
import { switchFocusIndicator, travel } from '../../../src/components/switch'
import { SWITCH_TOKENS } from '../../../src/components/switch/tokens'
import { withAlpha } from '../../../src/foundation/style'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

/**
 * baseline data (src/foundation/theme/tokens/color.json) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine
 * normalizes).
 */
const LIGHT = {
  primary: '#6750a4ff',
  onPrimary: '#ffffffff',
  primaryContainer: '#eaddffff',
  surfaceContainerHighest: '#e6e0e9ff',
  outline: '#79747eff',
  onSurface: '#1d1b20ff',
  onSurfaceVariant: '#49454fff',
  surface: '#fef7ffff',
}
const DARK = {
  primary: '#d0bcffff',
  surfaceContainerHighest: '#36343bff',
  outline: '#938f99ff',
}

/**
 * on-surface / surface-container-highest at the disabled opacities
 * (withAlpha rounds the alpha byte): 0.12 → …1f, 0.38 → …61.
 */
const DISABLED = {
  onSurface: { a12: `${LIGHT.onSurface.slice(0, 7)}1f`, a38: `${LIGHT.onSurface.slice(0, 7)}61` },
  sch: {
    a12: `${LIGHT.surfaceContainerHighest.slice(0, 7)}1f`,
    a38: `${LIGHT.surfaceContainerHighest.slice(0, 7)}61`,
  },
}

function probeStyle(app: { spanStyle: (sel: string) => { color: string } }, id: string) {
  return app.spanStyle(`id:${id} >> text:${id}`).color
}

test('toggle cycle: presses report onChange(true) then onChange(false)', async () => {
  const app = await open('../../../../../playground/tests/fixtures/switch.tsx', { clock: {} })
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

test('icons contract: the icon configuration toggles like the plain one', async () => {
  const app = await open('../../../../../playground/tests/fixtures/switch.tsx', { clock: {} })
  await app.press('id:sw-icons')
  await app.waitFor('text:icons: on')
  await app.press('id:sw-icons')
  await app.waitFor('text:icons: off')
  // The glyph elements are Canvas (unreadable headlessly — no span
  // assertions); the 16dp sizes/colors are pinned through the JSON data
  // below (icon block) per the evidence boundary.
})

test('disabled: presses rejected, onChange never fires, resolver shows the disabled rows', async () => {
  const app = await open('../../../../../playground/tests/fixtures/switch.tsx', { clock: {} })
  await expect(() => app.press('id:sw-locked')).rejects.toThrow()
  expect(app.enabled('id:sw-locked')).toBe(false)
  expect(app.texts()).toContain('locked: on')
})

test('resolver probes: enabled rest colors follow the hub rows (evidence boundary: the RESOLVER, not the nodes)', async () => {
  const app = await open('../../../../../playground/tests/fixtures/switch.tsx', { clock: {} })
  // Selected: track primary, NO outline, handle on-primary, icon primary,
  // state layer primary (the layer = the track color — the set's own
  // no-op; the handle carries the selected feedback).
  expect(probeStyle(app, 'probe-on-track')).toBe(LIGHT.primary)
  expect(probeStyle(app, 'probe-on-handle')).toBe(LIGHT.onPrimary)
  expect(probeStyle(app, 'probe-on-icon')).toBe(LIGHT.primary)
  expect(probeStyle(app, 'probe-on-state-layer')).toBe(LIGHT.primary)
  // Unselected: track surface-container-highest, outline outline, handle
  // outline, icon surface-container-highest, state layer on-surface.
  expect(probeStyle(app, 'probe-off-track')).toBe(LIGHT.surfaceContainerHighest)
  expect(probeStyle(app, 'probe-off-outline')).toBe(LIGHT.outline)
  expect(probeStyle(app, 'probe-off-handle')).toBe(LIGHT.outline)
  expect(probeStyle(app, 'probe-off-icon')).toBe(LIGHT.surfaceContainerHighest)
  expect(probeStyle(app, 'probe-off-state-layer')).toBe(LIGHT.onSurface)
})

test('resolver probes: disabled rows are per selected/unselected (selected handle surface @1, unselected on-surface @0.38)', async () => {
  const app = await open('../../../../../playground/tests/fixtures/switch.tsx', { clock: {} })
  // Selected disabled: track on-surface @0.12, handle
  // surface @1, icon on-surface @0.38 (no outline — pinned in the
  // color data-pins test below; the resolver's null carries no probe).
  expect(probeStyle(app, 'probe-disabled-on-track')).toBe(DISABLED.onSurface.a12)
  expect(probeStyle(app, 'probe-disabled-on-handle')).toBe(LIGHT.surface)
  expect(probeStyle(app, 'probe-disabled-on-icon')).toBe(DISABLED.onSurface.a38)
  // Unselected disabled: track surface-container-highest @0.12, outline
  // on-surface @0.12 (androidx compositing), handle on-surface @0.38,
  // icon surface-container-highest @0.38.
  expect(probeStyle(app, 'probe-disabled-off-track')).toBe(DISABLED.sch.a12)
  expect(probeStyle(app, 'probe-disabled-off-outline')).toBe(DISABLED.onSurface.a12)
  expect(probeStyle(app, 'probe-disabled-off-handle')).toBe(DISABLED.onSurface.a38)
  expect(probeStyle(app, 'probe-disabled-off-icon')).toBe(DISABLED.sch.a38)
})

test('resolver probes: hover/focus/pressed handle colors per state; pressed state layers', async () => {
  const app = await open('../../../../../playground/tests/fixtures/switch.tsx', { clock: {} })
  // Selected interaction states swap the handle to primary-container.
  expect(probeStyle(app, 'probe-hover-on-handle')).toBe(LIGHT.primaryContainer)
  expect(probeStyle(app, 'probe-focus-on-handle')).toBe(LIGHT.primaryContainer)
  expect(probeStyle(app, 'probe-pressed-on-handle')).toBe(LIGHT.primaryContainer)
  // Unselected interaction states swap the handle to on-surface-variant.
  expect(probeStyle(app, 'probe-hover-off-handle')).toBe(LIGHT.onSurfaceVariant)
  expect(probeStyle(app, 'probe-pressed-off-handle')).toBe(LIGHT.onSurfaceVariant)
  // The pressed state layers keep the enabled layer colors (the
  // selected one stays the track-color no-op the set defines).
  expect(probeStyle(app, 'probe-pressed-on-state-layer')).toBe(LIGHT.primary)
  expect(probeStyle(app, 'probe-pressed-off-state-layer')).toBe(LIGHT.onSurface)
})

test('a theme override of a state row reaches the resolver (the provided theme, not just defaults)', async () => {
  const app = await open('../../../../../playground/tests/fixtures/switch.tsx', { clock: {} })
  // Base scope: the unselected hover handle = on-surface-variant.
  expect(probeStyle(app, 'probe-base-hover-handle')).toBe(LIGHT.onSurfaceVariant)
  // Nested provider override of `comp.switch.unselected.hover.handle.color`
  // resolves through the same `useCompTokens` read the component performs.
  expect(probeStyle(app, 'probe-ov-hover-handle')).toBe('#00ff00ff')
})

test('theme switching: the resolver is reactive to the system appearance', async () => {
  const app = await open('../../../../../playground/tests/fixtures/switch.tsx', { clock: {} })
  expect(probeStyle(app, 'probe-on-track')).toBe(LIGHT.primary)
  expect(probeStyle(app, 'probe-off-outline')).toBe(LIGHT.outline)
  await app.setColorScheme('dark')
  await app.waitUntil(() => probeStyle(app, 'probe-on-track') === DARK.primary)
  await app.waitUntil(() => probeStyle(app, 'probe-off-track') === DARK.surfaceContainerHighest)
  await app.waitUntil(() => probeStyle(app, 'probe-off-outline') === DARK.outline)
  await app.setColorScheme('light')
  await app.waitUntil(() => probeStyle(app, 'probe-on-track') === LIGHT.primary)
})

test('platform branches: android (native ripple) and web (ink) press and hover without error', async () => {
  const android = await open('../../../../../playground/tests/fixtures/switch.tsx', { clock: {}, platform: 'android' })
  await android.press('id:sw-plain')
  await android.waitFor('text:plain: on')
  const web = await open('../../../../../playground/tests/fixtures/switch.tsx', { clock: {}, platform: 'web' })
  await web.press('id:sw-plain')
  await web.waitFor('text:plain: on')
  // The hover signal path (child handle colors) must not throw.
  await web.hover('id:sw-plain')
})

test('geometry: track/handle/travel are the androidx values', () => {
  const t = componentTokenTree(SWITCH_TOKENS, BASE, 'switch')
  expect(t.track.width()).toBe(52)
  expect(t.track.height()).toBe(32)
  expect(t.track.outline.width()).toBe(2)
  expect(t.track.shape()).toBe('full')
  expect(t.unselected.handle.width()).toBe(16)
  expect(t.selected.handle.width()).toBe(24)
  expect(t.withIcon.handle.width()).toBe(24)
  expect(t.pressed.handle.width()).toBe(28)
  expect(t.selected.icon.size()).toBe(16)
  expect(t.unselected.icon.size()).toBe(16)
  expect(t.stateLayer.size()).toBe(40)
  // androidx travel: checked offset 24 − the OFF-state rest inset.
  expect(travel(false)).toBe(16)
  expect(travel(true)).toBe(20)
})

test('token definitions: the color sets are component tokens whose paths are the override keys', () => {
  // The definition is pure data — walkable without a mounted app (the
  // component-tokens.test.tsx pattern). The RESOLVED values are probed in
  // the fixture above; here the tree's SHAPE is pinned.
  const paths: string[] = []
  const leafKinds: Record<string, string> = {}
  const kind = (value: unknown): string =>
    typeof value === 'function'
      ? 'reference'
      : value !== null && typeof value === 'object' && 'derive' in value
        ? 'derive'
        : 'literal'
  const walk = (group: Record<string, unknown>, prefix: string[]) => {
    for (const key of Object.keys(group)) {
      const value = group[key]
      if (value !== null && typeof value === 'object' && !('derive' in value)) {
        walk(value as Record<string, unknown>, [...prefix, key])
      }
      else {
        const path = prefix.concat(key).join('.')
        paths.push(path)
        leafKinds[path] = kind(value)
      }
    }
  }
  walk(SWITCH_TOKENS as Record<string, unknown>, ['comp', 'switch'])
  // Shared geometry and shape rows.
  for (const path of [
    'comp.switch.track.height',
    'comp.switch.track.width',
    'comp.switch.track.shape',
    'comp.switch.track.outline.width',
    'comp.switch.stateLayer.size',
    'comp.switch.stateLayer.shape',
    'comp.switch.handle.shape',
    'comp.switch.withIcon.handle.height',
    'comp.switch.withIcon.handle.width',
    'comp.switch.pressed.handle.height',
    'comp.switch.pressed.handle.width',
  ]) expect(paths).toContain(path)
  // Each enabled side: icon (size+color), track (color+outline), the sized
  // handle, and the three per-state rows with all five sub-rows.
  for (const side of ['selected', 'unselected']) {
    for (const path of [
      `comp.switch.${side}.icon.size`,
      `comp.switch.${side}.icon.color`,
      `comp.switch.${side}.track.color`,
      `comp.switch.${side}.track.outline.color`,
      `comp.switch.${side}.handle.height`,
      `comp.switch.${side}.handle.width`,
      `comp.switch.${side}.handle.color`,
    ]) expect(paths).toContain(path)
    for (const state of ['hover', 'focus', 'pressed']) {
      for (const leaf of [
        'icon.color',
        'track.color',
        'track.outline.color',
        'handle.color',
        'stateLayer.color',
        'stateLayer.opacity',
      ]) expect(paths).toContain(`comp.switch.${side}.${state}.${leaf}`)
    }
  }
  // Disabled: the shared track opacity + the per-side split rows.
  expect(paths).toContain('comp.switch.disabled.track.opacity')
  for (const side of ['selected', 'unselected']) {
    for (const leaf of [
      'icon.color',
      'icon.opacity',
      'track.color',
      'track.outline.color',
      'handle.color',
      'handle.opacity',
    ]) expect(paths).toContain(`comp.switch.disabled.${side}.${leaf}`)
  }
  // Focus-indicator rows (the sys-silent numerics resolve null).
  expect(paths).toContain('comp.switch.focus.indicator.color')
  expect(paths).toContain('comp.switch.focus.indicator.thickness')
  expect(paths).toContain('comp.switch.focus.indicator.offset')
  // 11 shared + 2 sides × 25 + 1 + 2 × 6 + 3.
  expect(paths.length).toBe(11 + 2 * 25 + 1 + 2 * 6 + 3)
  // Null outlines stay literals; the disabled rows split color (a live role
  // reference) from opacity (a literal); every sys opacity row is a
  // reference so a theme can override it.
  expect(leafKinds['comp.switch.selected.track.outline.color']).toBe('literal')
  expect(leafKinds['comp.switch.disabled.selected.track.outline.color']).toBe('literal')
  expect(leafKinds['comp.switch.disabled.track.opacity']).toBe('literal')
  expect(leafKinds['comp.switch.disabled.selected.icon.color']).toBe('reference')
  expect(leafKinds['comp.switch.disabled.unselected.handle.opacity']).toBe('literal')
  expect(leafKinds['comp.switch.focus.indicator.thickness']).toBe('literal')
  expect(leafKinds['comp.switch.unselected.track.color']).toBe('reference')
  expect(leafKinds['comp.switch.unselected.handle.color']).toBe('reference')
  expect(leafKinds['comp.switch.selected.hover.stateLayer.opacity']).toBe('reference')
  // The disabled opacities the resolver composes are the spec's 0.12 / 0.38
  // rows, not values duplicated in the JSON.
  expect(withAlpha('#1d1b20', 0.12)).toBe(DISABLED.onSurface.a12)
  expect(withAlpha('#e6e0e9', 0.38)).toBe(DISABLED.sch.a38)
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
