/**
 * MaterialTheme facade (`md.sys.*`): values, inheritance, reactivity.
 *
 * Pins three things:
 * 1. The accessor tree resolves to the SAME values as the pre-existing
 *    resolver — the uncscoped baseline is byte-identical to src/foundation/tokens/color.json, and
 *    a scoped one is the scheme's role for the CURRENT appearance.
 * 2. Scopes inherit/override like any nsh context (nested independent,
 *    `null` restores the static tokens, a changed scheme prop reaches the
 *    consumers) and the seed form is memoized by ./color-scheme.
 * 3. Buttons read the tree (`md.sys.color`) instead of `schemeColor()` with the same
 *    result — the refactor is value-preserving.
 *
 * EVIDENCE BOUNDARY: `app.spanStyle` reports TEXT span styles only, so a
 * Button's color is asserted through its label span (its content color) — the
 * same mechanism `tests/components/button/button.test.tsx` uses. Container fills are covered by
 * the existing per-component tests and the visual matrix, not here.
 */

import type { ThemeOverrides, ThemeScopeNode } from '../../src/foundation/theme-scope'

import { describe, expect, open, test } from 'nsh/test'
import { createColorScheme } from '../../src/foundation/color-scheme'
import { componentTokenTree } from '../../src/foundation/component-tokens'
import { baseThemeFor, tokenPath } from '../../src/foundation/material-theme'
import { spacingFrom } from '../../src/foundation/spacing'
import {
  BASELINE_COLOR,
  bezierFrom,
  durationFrom,
  shadowWithColor,
  springConfigFrom,
  springFrom,
  stateLayerOpacityFrom,
  typeStyleFrom,
} from '../../src/foundation/theme'
import { BUTTON_TOKENS } from '../../src/index'

const OVERRIDES_FIXTURE = '../../playground/fixtures/material-theme-overrides.tsx'
const OUTER = createColorScheme('#6750a4')
const NEXT = createColorScheme('#00ff00')
const INNER = createColorScheme('#ff0000')

/** A role of a scheme for one appearance, as spanStyle reports it. */
function schemeColor(scheme: typeof OUTER, name: keyof typeof OUTER.light, dark = false): string {
  return `${scheme[dark ? 'dark' : 'light'][name]}ff`
}

/**
 * The static baseline value of a role (the library's own color data), as
 * spanStyle reports it.
 */
function base(name: keyof typeof BASELINE_COLOR.light, dark = false): string {
  return `${(dark ? BASELINE_COLOR.dark : BASELINE_COLOR.light)[name].toLowerCase()}ff`
}

describe('MaterialTheme values', () => {
  test('outside any scope the tree is the static baseline scheme', async () => {
    const app = await open('../../playground/fixtures/material-theme.tsx', { clock: {} })
    expect(app.spanStyle('id:fx-base-text >> text:base primary').color).toBe(base('primary'))
    // A Button under no provider keeps its pre-refactor colors.
    expect(app.spanStyle('id:fx-base-button >> text:base button').color).toBe(
      base('onPrimary'),
    )
  })

  test('a provider\'s scheme is the roles\' source for the subtree', async () => {
    const app = await open('../../playground/fixtures/material-theme.tsx', { clock: {} })
    expect(app.spanStyle('id:fx-outer-text >> text:outer primary').color).toBe(
      schemeColor(OUTER, 'primary'),
    )
    // Button reads md.sys.color: content = onPrimary of the provided scheme.
    expect(app.spanStyle('id:fx-outer-button >> text:outer button').color).toBe(
      schemeColor(OUTER, 'onPrimary'),
    )
  })

  test('nested providers stay independent and null restores the static tokens', async () => {
    const app = await open('../../playground/fixtures/material-theme.tsx', { clock: {} })
    expect(app.spanStyle('id:fx-inner-text >> text:inner primary').color).toBe(
      schemeColor(INNER, 'primary'),
    )
    expect(app.spanStyle('id:fx-null-text >> text:null primary').color).toBe(base('primary'))
  })

  test('the seed form resolves the same scheme as createColorScheme', async () => {
    const app = await open('../../playground/fixtures/material-theme.tsx', { clock: {} })
    expect(app.spanStyle('id:fx-seed-text >> text:seed primary').color).toBe(
      schemeColor(OUTER, 'primary'),
    )
  })

  test('outside every scope md.ref is the published baseline ladder', async () => {
    const app = await open(OVERRIDES_FIXTURE, { clock: {} })
    // primary40 IS the baseline primary — the reference layer's own anchor.
    expect(app.texts()).toContain('base ref #6750a4')
    expect(app.spanStyle('id:fx-base-ref >> text:base ref #6750a4').color).toBe('#6750a4ff')
  })

  test('every leaf carries its final long path (references, next slice)', async () => {
    const app = await open(OVERRIDES_FIXTURE, { clock: {} })
    expect(app.texts()).toContain('base path sys.color.primary')
  })

  test('a per-token sys.color assignment beats the enclosing scheme', async () => {
    const app = await open(OVERRIDES_FIXTURE, { clock: {} })
    // Inside the outer scheme (#6750a4 → primary #65558f) the provider assigns
    // sys.color.primary, which is more specific than the scheme.
    expect(app.spanStyle('id:fx-ov >> text:ov #b00020').color).toBe('#b00020ff')
    // A provider with no scheme at all INHERITS the assignment above it.
    expect(app.spanStyle('id:fx-ovinherit >> text:ovinherit #b00020').color).toBe('#b00020ff')
    // A nearer scheme answers before the farther explicit assignment.
    expect(app.spanStyle(`id:fx-ovinner >> text:ovinner ${INNER.light.primary}`).color).toBe(
      schemeColor(INNER, 'primary'),
    )
    // The enclosing scheme still answers where nothing is assigned.
    expect(app.spanStyle(`id:fx-scheme >> text:scheme ${OUTER.light.primary}`).color).toBe(
      schemeColor(OUTER, 'primary'),
    )
  })

  test('an assignment replaces ONE leaf, siblings keep inheriting', async () => {
    const app = await open(OVERRIDES_FIXTURE, { clock: {} })
    // `sys.shape.corner.large` is overridden; `medium` still comes from the data.
    expect(app.texts()).toContain('deep corners 3/12')
  })

  test('a { light, dark } assignment follows the appearance', async () => {
    const app = await open('../../playground/fixtures/material-theme.tsx', {
      clock: {},
      colorScheme: 'dark',
    })
    // The pair is ONE assignment read through the current appearance.
    expect(app.texts()).toContain('pair #445566')
    expect(app.spanStyle('id:fx-pair-text >> text:pair #445566').color).toBe('#445566ff')
    await app.setColorScheme('light')
    await app.waitUntil(() => app.texts().includes('pair #112233'))
    expect(app.spanStyle('id:fx-pair-text >> text:pair #112233').color).toBe('#112233ff')
  })

  test('a sys.typescale column reaches the aggregate row', async () => {
    const app = await open('../../playground/fixtures/material-theme.tsx', { clock: {} })
    // bodyLarge.weight is overridden; size still comes from the canonical row
    // (that is the object rule: absent columns keep inheriting).
    expect(app.texts()).toContain('type field 700/16')
  })

  test('the typescale and the corner radii come from the token data', async () => {
    const app = await open('../../playground/fixtures/material-theme.tsx', { clock: {} })
    expect(app.texts()).toContain('type 16')
    expect(app.texts()).toContain('shape 16')
    expect(app.spanStyle('id:fx-type-text >> text:type 16').fontSize).toBe(16)
    expect(app.spanStyle('id:fx-type-text >> text:type 16').fontWeight).toBe(400)
  })
})

describe('MaterialTheme reactivity', () => {
  test('a changed scheme prop re-resolves the consumers in place', async () => {
    const app = await open('../../playground/fixtures/material-theme.tsx', { clock: {} })
    expect(app.texts()).not.toContain('Source #00ff00')
    await app.press('id:fx-set-source')
    await app.waitFor('text:Source #00ff00')
    expect(app.spanStyle('id:fx-outer-text >> text:outer primary').color).toBe(
      schemeColor(NEXT, 'primary'),
    )
    expect(app.spanStyle('id:fx-outer-button >> text:outer button').color).toBe(
      schemeColor(NEXT, 'onPrimary'),
    )
    // The seed provider follows its own seed, the nested one does not move.
    expect(app.spanStyle('id:fx-seed-text >> text:seed primary').color).toBe(
      schemeColor(NEXT, 'primary'),
    )
    expect(app.spanStyle('id:fx-inner-text >> text:inner primary').color).toBe(
      schemeColor(INNER, 'primary'),
    )
    // Sibling scopes outside the tree are untouched.
    expect(app.spanStyle('id:fx-base-text >> text:base primary').color).toBe(base('primary'))
  })

  test('dark appearance reads the scheme\'s dark map', async () => {
    const app = await open('../../playground/fixtures/material-theme.tsx', {
      clock: {},
      colorScheme: 'dark',
    })
    expect(app.spanStyle('id:fx-outer-text >> text:outer primary').color).toBe(
      schemeColor(OUTER, 'primary', true),
    )
    expect(app.spanStyle('id:fx-base-text >> text:base primary').color).toBe(
      base('primary', true),
    )
    await app.setColorScheme('light')
    await app.waitUntil(
      () =>
        app.spanStyle('id:fx-outer-text >> text:outer primary').color === schemeColor(OUTER, 'primary'),
    )
  })

  test('a body-read accessor is read once (the documented boundary)', async () => {
    const app = await open('../../playground/fixtures/material-theme.tsx', { clock: {} })
    const frozen = `text:frozen ${INNER.light.primary}`
    // The frozen probe was read in the body under the inner (red) scope.
    expect(app.spanStyle(`id:fx-frozen-text >> ${frozen}`).color).toBe(schemeColor(INNER, 'primary'))
    await app.press('id:fx-set-source')
    await app.waitFor('text:Source #00ff00')
    // It did NOT follow the inner scope's sibling change: that is why tokens
    // are accessors, not values — a style needs the accessor CALL to react.
    expect(app.spanStyle(`id:fx-frozen-text >> ${frozen}`).color).toBe(schemeColor(INNER, 'primary'))
  })
})

/**
 * A scope node that only assigns `overrides` (the resolver needs nothing
 * else for a non-color read).
 */
function overrideScope(overrides: ThemeOverrides): ThemeScopeNode {
  return {
    scheme: () => null,
    overrides: () => overrides,
    reset: () => false,
    parent: null,
  }
}

describe('MaterialTheme sys foundations', () => {
  test('elevation/state/motion are addressable nodes over the design data', () => {
    const md = baseThemeFor(null)
    expect(md.sys.elevation.level1().dp).toBe(1)
    expect(md.sys.elevation.level1().boxShadow).toContain('0 1px 2px')
    expect(md.sys.elevation.level0().boxShadow).toBeNull()
    expect(md.sys.state.hover.stateLayerOpacity()).toBe(0.08)
    expect(md.sys.state.focus.stateLayerOpacity()).toBe(0.1)
    expect(md.sys.state.pressed.stateLayerOpacity()).toBe(0.1)
    expect(md.sys.state.dragged.stateLayerOpacity()).toBe(0.16)
    expect(md.sys.motion.spring.fast.spatial().stiffness).toBe(800)
    expect(md.sys.motion.spring.fast.spatial().damping).toBe(0.6)
    expect(md.sys.motion.spring.standard.fast.spatial().stiffness).toBe(1400)
    // The set is a GROUP: the LOCAL `base` value channel maps the hub's base
    // curve, and the two direction rows are its hub siblings.
    expect(md.sys.motion.easing.standard.base()).toEqual([0.2, 0, 0, 1])
    expect(md.sys.motion.easing.standard.decelerate()).toEqual([0, 0, 0, 1])
    expect(md.sys.motion.easing.emphasized.decelerate()).toEqual([0.05, 0.7, 0.1, 1])
    expect(md.sys.motion.easing.emphasized.accelerate()).toEqual([0.3, 0, 0.8, 0.15])
    // The emphasized base is the documented standard fallback (the hub's
    // emphasized easing is a two-segment path, not one CSS bezier).
    expect(md.sys.motion.easing.emphasized.base()).toEqual(
      md.sys.motion.easing.standard.base(),
    )
    expect(md.sys.motion.duration.short1()).toBe(50)
    expect(md.sys.motion.duration.extraLong4()).toBe(1000)
    // The paths are the override addresses, not display names.
    expect(tokenPath(md.sys.state.pressed.stateLayerOpacity)).toBe(
      'sys.state.pressed.stateLayerOpacity',
    )
    expect(tokenPath(md.sys.elevation.level3)).toBe('sys.elevation.level3')
    expect(tokenPath(md.sys.motion.spring.fast.spatial.stiffness)).toBe(
      'sys.motion.spring.fast.spatial.stiffness',
    )
  })

  test('the hub typescale columns are addressable under sys.typescale', () => {
    const md = baseThemeFor(null)
    // The five spec columns, not the Text-style fragment's field spellings.
    expect(md.sys.typescale.labelLarge.size()).toBe(14)
    expect(md.sys.typescale.labelLarge.lineHeight()).toBe(20)
    expect(md.sys.typescale.labelLarge.tracking()).toBe(0.1)
    expect(md.sys.typescale.labelLarge.weight()).toBe(500)
    // No family is published by either snapshot: the row is addressable but null.
    expect(md.sys.typescale.labelLarge.font()).toBeNull()
    expect(md.sys.typescale.labelLarge()).toEqual({
      font: null,
      size: 14,
      lineHeight: 20,
      tracking: 0.1,
      weight: 500,
    })
    expect(tokenPath(md.sys.typescale.bodyLarge.size)).toBe('sys.typescale.bodyLarge.size')
  })

  test('a typescale column and the focus-indicator rows are override addresses', () => {
    const md = baseThemeFor(
      overrideScope({
        sys: {
          typescale: {
            labelLarge: { size: 15, font: 'Inter' },
          },
          state: {
            focusIndicator: { thickness: 3, outerOffset: 2 },
          },
        },
      }),
    )
    expect(md.sys.typescale.labelLarge.size()).toBe(15)
    expect(md.sys.typescale.labelLarge.font()).toBe('Inter')
    // Sibling columns keep inheriting from the data.
    expect(md.sys.typescale.labelLarge.weight()).toBe(500)
    expect(md.sys.state.focusIndicator.thickness()).toBe(3)
    expect(md.sys.state.focusIndicator.outerOffset()).toBe(2)
    // The null defaults stay null outside the scope: no fabricated ring.
    expect(baseThemeFor(null).sys.state.focusIndicator.thickness()).toBeNull()
    expect(baseThemeFor(null).sys.state.focusIndicator.outerOffset()).toBeNull()
  })

  test('typeStyleFrom aggregates the canonical sys.typescale columns (one source)', () => {
    // The aggregate reads the SAME row the nodes expose: no second copy of the
    // numbers, so a column override reaches both in the reading scope.
    const md = baseThemeFor(null)
    expect(typeStyleFrom(md, 'bodyLarge').fontSize).toBe(md.sys.typescale.bodyLarge.size())
    expect(typeStyleFrom(md, 'bodyLarge').fontWeight).toBe(md.sys.typescale.bodyLarge.weight())
    expect(typeStyleFrom(md, 'bodyLarge').letterSpacing).toBe(
      md.sys.typescale.bodyLarge.tracking(),
    )
    expect(typeStyleFrom(md, 'bodyLarge').lineHeight).toBe(
      md.sys.typescale.bodyLarge.lineHeight(),
    )
    // No published family: the aggregate stays partial, not fontFamily: null.
    expect(typeStyleFrom(md, 'bodyLarge').fontFamily).toBe(undefined)
    const scoped = baseThemeFor(
      overrideScope({
        sys: {
          typescale: {
            bodyLarge: { size: 17, font: 'Inter' },
          },
        },
      }),
    )
    expect(typeStyleFrom(scoped, 'bodyLarge').fontSize).toBe(17)
    expect(typeStyleFrom(scoped, 'bodyLarge').fontFamily).toBe('Inter')
    // Sibling columns still inherit the data.
    expect(typeStyleFrom(scoped, 'bodyLarge').fontWeight).toBe(400)
    expect(scoped.sys.typescale.bodyLarge.size()).toBe(17)
    expect(scoped.sys.typescale.bodyLarge.weight()).toBe(400)
  })

  test('a sys.typescale override reaches the rendered Button label', async () => {
    const app = await open('../../playground/fixtures/typescale-consumer.tsx', { clock: {} })
    // The design-data labelLarge row, then the scoped override read by
    // typeStyleFrom (the component-token aggregate) and by the probe.
    expect(app.spanStyle('id:ts-base >> text:base').fontSize).toBe(14)
    expect(app.spanStyle('id:ts-ov >> text:override').fontSize).toBe(19)
    expect(app.spanStyle('id:ts-ov >> text:override').fontWeight).toBe(700)
    expect(app.texts()).toContain('probe 19/19')
  })

  test('an elevation row follows the reading scope\'s shadow color', () => {
    // The default black is the value the CSS strings bake in: byte-identical.
    const base = baseThemeFor(null).sys.elevation.level3()
    expect(base.boxShadow).toBe(
      '0 4px 8px 3px rgba(0,0,0,0.15), 0 1px 3px rgba(0,0,0,0.30)',
    )
    // A themed Shadow role re-tints every layer of every level; geometry and
    // per-layer alpha stay.
    const scoped = baseThemeFor(
      overrideScope({
        sys: {
          color: { shadow: '#ff0000' },
        },
      }),
    )
    expect(scoped.sys.elevation.level3().boxShadow).toBe(
      '0 4px 8px 3px rgba(255, 0, 0, 0.1500), 0 1px 3px rgba(255, 0, 0, 0.3000)',
    )
    expect(scoped.sys.elevation.level3().dp).toBe(6)
    // A direct boxShadow assignment still wins over the derived row.
    const direct = baseThemeFor(
      overrideScope({
        sys: {
          elevation: {
            level3: { boxShadow: 'none' },
          },
        },
      }),
    )
    expect(direct.sys.elevation.level3().boxShadow).toBe('none')
    expect(direct.sys.elevation.level3().dp).toBe(6)
  })

  test('the emphasized typescale set is a real, scoped token branch', () => {
    const md = baseThemeFor(null)
    // md.sys.typescale.emphasized.<role>.<column> — the hub's path.
    expect(md.sys.typescale.emphasized.labelLarge().weight).toBe(700)
    expect(md.sys.typescale.emphasized.labelLarge().size).toBe(14)
    expect(md.sys.typescale.emphasized.labelLarge().font).toBeNull()
    expect(tokenPath(md.sys.typescale.emphasized.labelLarge.size)).toBe(
      'sys.typescale.emphasized.labelLarge.size',
    )
    // typeStyleFrom reads whichever canonical set the caller asks for.
    expect(typeStyleFrom(md, 'labelLarge').fontWeight).toBe(500)
    expect(typeStyleFrom(md, 'labelLarge', 'emphasized').fontWeight).toBe(700)
    const scoped = baseThemeFor(
      overrideScope({
        sys: {
          typescale: {
            emphasized: {
              labelLarge: { size: 17, font: 'Inter' },
            },
          },
        },
      }),
    )
    const emphasized = typeStyleFrom(scoped, 'labelLarge', 'emphasized')
    expect(emphasized.fontSize).toBe(17)
    expect(emphasized.fontFamily).toBe('Inter')
    // The baseline row keeps inheriting the data.
    expect(typeStyleFrom(scoped, 'labelLarge').fontSize).toBe(14)
  })

  test('md.sys.color.shadow is a real role and a scope address', () => {
    // The hub names Shadow among the color roles; the vendored MCU resolves it
    // as neutral tone 0 (#000000, the value the elevation strings bake in).
    expect(baseThemeFor(null).sys.color.shadow()).toBe('#000000')
    const darkScheme = createColorScheme('#0000ff')
    expect(darkScheme.light.shadow).toBe('#000000')
    expect(darkScheme.dark.shadow).toBe('#000000')
    const scoped = baseThemeFor(
      overrideScope({
        sys: {
          color: { shadow: '#334455' },
        },
      }),
    )
    expect(scoped.sys.color.shadow()).toBe('#334455')
    expect(baseThemeFor(null).sys.color.scrim()).toBe('#000000')
  })

  test('springs use the canonical hub path and stay scope-aware', () => {
    const md = baseThemeFor(null)
    // The hub's path shape: the expressive/GM3-default scheme is implicit,
    // the alternate scheme is the library's `standard` branch.
    expect(Object.keys(md.sys.motion.spring()).sort()).toEqual([
      'default',
      'fast',
      'slow',
      'standard',
    ])
    expect(springFrom(md, 'fastSpatial')).toEqual({ stiffness: 800, damping: 0.6 })
    expect(springFrom(md, 'fastSpatial', 'standard')).toEqual({ stiffness: 1400, damping: 0.9 })
    // A canonical-path override reaches the helper and the config conversion.
    const scoped = baseThemeFor(
      overrideScope({
        sys: {
          motion: {
            spring: {
              fast: {
                spatial: { stiffness: 900 },
              },
              standard: {
                fast: {
                  spatial: { stiffness: 2000 },
                },
              },
            },
            // LOCAL base channel + the hub's decelerate sibling: a partial
            // set leaves the unassigned accelerate row inheriting.
            easing: {
              standard: {
                base: [0.1, 0.2, 0.3, 0.4],
                decelerate: [0.4, 0.5, 0.6, 0.7],
              },
            },
            duration: { short2: 111 },
          },
        },
      }),
    )
    expect(scoped.sys.motion.spring.fast.spatial()).toEqual({ stiffness: 900, damping: 0.6 })
    expect(springFrom(scoped, 'fastSpatial').stiffness).toBe(900)
    expect(springConfigFrom(scoped, 'fastSpatial').stiffness).toBe(900)
    expect(springConfigFrom(scoped, 'fastSpatial').damping).toBe(0.6 * 2 * 30)
    expect(springFrom(scoped, 'fastSpatial', 'standard').stiffness).toBe(2000)
    // The expressive row was not disturbed by the standard override.
    expect(springFrom(scoped, 'defaultSpatial', 'standard').stiffness).toBe(700)
    expect(durationFrom(scoped, 'short2')).toBe(111)
    expect(bezierFrom(scoped, 'standard')).toBe('cubic-bezier(0.1, 0.2, 0.3, 0.4)')
    expect(bezierFrom(scoped, 'standard.decelerate')).toBe('cubic-bezier(0.4, 0.5, 0.6, 0.7)')
    // Sibling inheritance: assigning base+decelerate did not wipe accelerate.
    expect(bezierFrom(scoped, 'standard.accelerate')).toBe('cubic-bezier(0.3, 0, 1, 1)')
    expect(scoped.sys.motion.easing.standard()).toEqual({
      base: [0.1, 0.2, 0.3, 0.4],
      decelerate: [0.4, 0.5, 0.6, 0.7],
      accelerate: [0.3, 0, 1, 1],
    })
    // The unassigned set still reads the design data.
    expect(bezierFrom(scoped, 'emphasized.decelerate')).toBe(
      'cubic-bezier(0.05, 0.7, 0.1, 1)',
    )
    // A partial set with ONLY a sibling row keeps the base inheriting.
    const siblingOnly = baseThemeFor(
      overrideScope({
        sys: {
          motion: {
            easing: {
              standard: {
                accelerate: [0, 1, 0, 1],
              },
            },
          },
        },
      }),
    )
    expect(bezierFrom(siblingOnly, 'standard')).toBe('cubic-bezier(0.2, 0, 0, 1)')
    expect(bezierFrom(siblingOnly, 'standard.accelerate')).toBe('cubic-bezier(0, 1, 0, 1)')
    expect(bezierFrom(siblingOnly, 'standard.decelerate')).toBe('cubic-bezier(0, 0, 0, 1)')
  })

  test('a scoped easing override drives a real transition on the same mount', async () => {
    const app = await open('../../playground/fixtures/easing-override.tsx', { clock: {} })
    // The base state is the design data's standard decelerate curve.
    expect(app.texts()).toContain('bezier cubic-bezier(0, 0, 0, 1)')

    // Run the REAL native timing transition with the scoped curve.
    await app.press('text:run')
    await app.clock.runFor(320)
    await app.waitUntil(() => !app.texts().includes('sample running'))
    const fast = app.texts().find(text => text.startsWith('sample '))!

    // Change the override on the SAME mounted provider, then run again: the
    // helper is read at animation setup, so the second run must use the new
    // curve. (A value frozen at mount would sample the same point.)
    await app.press('text:slow curve')
    await app.waitUntil(() =>
      app.texts().includes('bezier cubic-bezier(0.3, 0, 1, 1)'),
    )
    await app.press('text:run')
    await app.clock.runFor(320)
    await app.waitUntil(() => !app.texts().includes('sample running'))
    const slow = app.texts().find(text => text.startsWith('sample '))!

    expect(slow).not.toBe(fast)
    // cubic-bezier(0,0,0,1) is ahead of cubic-bezier(0.3,0,1,1) at 25%.
    expect(Number(fast.split(' ')[1])).toBeGreaterThan(Number(slow.split(' ')[1]))
  })

  test('state-layer opacities read the scope, not the static table', () => {
    const md = baseThemeFor(null)
    expect(stateLayerOpacityFrom(md, 'hover')).toBe(0.08)
    expect(stateLayerOpacityFrom(md, 'focus')).toBe(0.1)
    expect(stateLayerOpacityFrom(md, 'pressed')).toBe(0.1)
    const scoped = baseThemeFor(
      overrideScope({
        sys: {
          state: {
            hover: { stateLayerOpacity: 0.12 },
          },
        },
      }),
    )
    expect(stateLayerOpacityFrom(scoped, 'hover')).toBe(0.12)
    // Sibling states keep the data.
    expect(stateLayerOpacityFrom(scoped, 'focus')).toBe(0.1)
  })

  test('a scope overrides ONE leaf; siblings and fields keep inheriting', () => {
    const md = baseThemeFor(
      overrideScope({
        sys: {
          state: {
            hover: { stateLayerOpacity: 0.2 },
          },
          motion: {
            spring: {
              fast: {
                spatial: { stiffness: 900 },
              },
            },
          },
          elevation: {
            level1: { boxShadow: 'none' },
          },
        },
      }),
    )
    expect(md.sys.state.hover.stateLayerOpacity()).toBe(0.2)
    expect(md.sys.state.focus.stateLayerOpacity()).toBe(0.1)
    expect(md.sys.motion.spring.fast.spatial()).toEqual({
      stiffness: 900,
      damping: 0.6,
    })
    expect(md.sys.motion.spring.fast.effects().stiffness).toBe(3800)
    expect(md.sys.elevation.level1().boxShadow).toBe('none')
    expect(md.sys.elevation.level1().dp).toBe(1)
    expect(md.sys.elevation.level2().dp).toBe(3)
  })
})

describe('createColorScheme', () => {
  test('is memoized by argb|variant|contrast (stable identity)', () => {
    expect(createColorScheme('#6750a4')).toBe(createColorScheme('#6750a4'))
    // The hex forms normalize to one key.
    expect(createColorScheme('#fff')).toBe(createColorScheme('#ffffff'))
    expect(createColorScheme('#6750a4', { variant: 'vibrant' })).not.toBe(
      createColorScheme('#6750a4'),
    )
  })

  test('carries the full reference ladders (md.ref.palette.*)', () => {
    const scheme = createColorScheme('#6750a4')
    // 6 palettes × the 13 published tones, flat-keyed like the MD3 tokens.
    expect(Object.keys(scheme.ref)).toHaveLength(78)
    // The ladder's extremities are the palette-independent anchors.
    expect(scheme.ref.primary100).toBe('#ffffff')
    expect(scheme.ref.neutral0).toBe('#000000')
    for (const name of [
      'primary',
      'secondary',
      'tertiary',
      'neutral',
      'error',
    ] as const) {
      expect(scheme.ref[`${name}40`]).toMatch(/^#[0-9a-f]{6}$/)
    }
    // The ladders are appearance-independent: both maps resolve from them.
    expect(scheme.ref.primary40).not.toBe('')
  })
})

test('shadowWithColor: the elevation shadow is re-tinted while every layer\'s geometry and alpha stay', () => {
  // md.comp.*.container.shadow-color consumes the color channel of an
  // elevation row; the pinned sys CSS bars bake black (md.sys.color.shadow),
  // so substitution is what makes the component token live.
  expect(
    shadowWithColor(
      '0 4px 8px 3px rgba(0,0,0,0.15), 0 1px 3px rgba(0,0,0,0.30)',
      '#ff0000',
    ),
  ).toBe('0 4px 8px 3px rgba(255, 0, 0, 0.1500), 0 1px 3px rgba(255, 0, 0, 0.3000)')
  // An 8-digit shadow color's own alpha multiplies the layer's alpha.
  expect(shadowWithColor('0 1px 2px rgba(0,0,0,0.5)', '#00ff0080')).toBe(
    '0 1px 2px rgba(0, 255, 0, 0.2510)',
  )
  // level0 has no shadow; a non-hex token color passes the string through.
  expect(shadowWithColor(null, '#000000')).toBe(null)
  expect(shadowWithColor('0 1px 2px rgba(0,0,0,0.5)', 'currentColor')).toBe(
    '0 1px 2px rgba(0,0,0,0.5)',
  )
})

describe('measurement and typeface chains', () => {
  test('md.sys.measurement.* is addressable, scoped, and shares spacing.json\'s values', () => {
    const md = baseThemeFor(null)
    expect(md.sys.measurement.space0()).toBe(0)
    expect(md.sys.measurement.space100()).toBe(8)
    expect(md.sys.measurement.space400()).toBe(32)
    expect(md.sys.measurement.space900()).toBe(72)
    // The static helper is the same baseline (one source: spacing.json).
    expect(spacingFrom(md, 'space400')).toBe(32)

    const scoped = baseThemeFor(
      overrideScope({
        sys: {
          measurement: { space400: 20, space100: 12 },
        },
      }),
    )
    expect(scoped.sys.measurement.space400()).toBe(20)
    expect(spacingFrom(scoped, 'space100')).toBe(12)
    // A sibling row keeps the data.
    expect(scoped.sys.measurement.space200()).toBe(16)
  })

  test('each typescale row reads its OWN typeface slot, in both sets and the aggregates', () => {
    const md = baseThemeFor(null)
    // No published family in either snapshot: null is the host's face.
    expect(md.ref.typeface.brand()).toBe(null)
    expect(md.ref.typeface.plain()).toBe(null)
    expect(md.sys.typescale.bodyLarge.font()).toBe(null)
    expect(md.sys.typescale.displayLarge.font()).toBe(null)
    expect(typeStyleFrom(md, 'bodyLarge').fontFamily).toBe(undefined)

    // androidx TypeScaleTokens.kt: Display*, Headline* and TitleLarge are
    // TypefaceTokens.Brand; every other role (TitleMedium/Small, Body*, Label*)
    // is TypefaceTokens.Plain. The baseline and emphasized sets agree.
    const BRAND_ROLES = [
      'displayLarge',
      'displayMedium',
      'displaySmall',
      'headlineLarge',
      'headlineMedium',
      'headlineSmall',
      'titleLarge',
    ] as const
    const PLAIN_ROLES = [
      'titleMedium',
      'titleSmall',
      'bodyLarge',
      'bodyMedium',
      'bodySmall',
      'labelLarge',
      'labelMedium',
      'labelSmall',
    ] as const

    const scopedNode = overrideScope({
      ref: {
        typeface: { brand: 'Brand Sans', plain: 'Plain Sans' },
      },
    })
    const scoped = baseThemeFor(scopedNode)
    for (const role of BRAND_ROLES) {
      expect(scoped.sys.typescale[role].font()).toBe('Brand Sans')
      expect(scoped.sys.typescale.emphasized[role].font()).toBe('Brand Sans')
      expect(typeStyleFrom(scoped, role).fontFamily).toBe('Brand Sans')
    }
    for (const role of PLAIN_ROLES) {
      expect(scoped.sys.typescale[role].font()).toBe('Plain Sans')
      expect(scoped.sys.typescale.emphasized[role].font()).toBe('Plain Sans')
      expect(typeStyleFrom(scoped, role).fontFamily).toBe('Plain Sans')
    }

    // A component token that aggregates a sys style follows the same slot:
    // every button size's labelText is labelLarge (a plain row).
    const button = componentTokenTree(BUTTON_TOKENS, scopedNode, 'button')
    expect(button.medium.labelText().fontFamily).toBe('Plain Sans')
    // Brand-only and plain-only scopes stay on their own rows.
    const brandOnly = baseThemeFor(
      overrideScope({
        ref: {
          typeface: { brand: 'Only Brand' },
        },
      }),
    )
    expect(typeStyleFrom(brandOnly, 'displayLarge').fontFamily).toBe('Only Brand')
    expect(typeStyleFrom(brandOnly, 'bodyLarge').fontFamily).toBe(undefined)
    const plainOnly = baseThemeFor(
      overrideScope({
        ref: {
          typeface: { plain: 'Only Plain' },
        },
      }),
    )
    expect(typeStyleFrom(plainOnly, 'bodyLarge').fontFamily).toBe('Only Plain')
    expect(typeStyleFrom(plainOnly, 'headlineSmall').fontFamily).toBe(undefined)

    // A direct sys.typescale.<role>.font assignment is more specific than the
    // reference chain and still wins — on a brand row and a plain row, in both
    // the emphasized set and the legacy aggregate.
    const direct = baseThemeFor(
      overrideScope({
        ref: {
          typeface: { plain: 'Ref Plain', brand: 'Ref Brand' },
        },
        sys: {
          typescale: {
            bodyLarge: { font: 'Direct Plain' },
            displayLarge: { font: 'Direct Brand' },
            emphasized: {
              headlineLarge: { font: 'Direct Emph' },
            },
          },
        },
      }),
    )
    expect(typeStyleFrom(direct, 'bodyLarge').fontFamily).toBe('Direct Plain')
    expect(typeStyleFrom(direct, 'displayLarge').fontFamily).toBe('Direct Brand')
    expect(direct.sys.typescale.labelLarge.font()).toBe('Ref Plain')
    expect(direct.sys.typescale.emphasized.headlineLarge.font()).toBe('Direct Emph')
    expect(direct.sys.typescale.emphasized.bodyLarge.font()).toBe('Ref Plain')
  })

  test('a mounted tree re-resolves the typeface slots in place, per scope', async () => {
    const app = await open('../../playground/fixtures/material-theme-typeface.tsx', { clock: {} })
    // Both slots are the host face above the provider and inside it until set.
    expect(app.texts()).toContain('base display host')
    expect(app.texts()).toContain('ov display host')
    expect(app.texts()).toContain('ov body host')

    // Same mounted instance: the override object is read in JSX, so the
    // brand row moves and the plain row does not.
    await app.press('id:fx-tf-set-brand')
    await app.waitFor('text:ov display Brand Sans')
    expect(app.texts()).toContain('ov display Brand Sans')
    expect(app.texts()).toContain('ov body host')
    expect(app.texts()).toContain('ov title Brand Sans/host')
    expect(app.texts()).toContain('ov emph Brand Sans/host')

    // The plain slot moves only its own rows (and the emphasized set agrees).
    await app.press('id:fx-tf-set-plain')
    await app.waitFor('text:ov body Plain Sans')
    expect(app.texts()).toContain('ov display Brand Sans')
    expect(app.texts()).toContain('ov title Brand Sans/Plain Sans')
    expect(app.texts()).toContain('ov emph Brand Sans/Plain Sans')

    // The nearer scope's brand assignment isolates the outer one; the outer
    // scope's plain assignment still inherits into it.
    expect(app.texts()).toContain('inner display Inner Brand')
    expect(app.texts()).toContain('inner body Plain Sans')
    // Nothing leaks above the provider.
    expect(app.texts()).toContain('base display host')
    expect(app.texts()).toContain('base body host')

    // A null slot restores the host face for the same mounted consumers.
    await app.press('id:fx-tf-clear')
    await app.waitFor('text:ov display host')
    expect(app.texts()).toContain('ov body host')
    expect(app.texts()).toContain('inner display Inner Brand')
  })
})
