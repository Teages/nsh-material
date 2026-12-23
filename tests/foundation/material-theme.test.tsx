/**
 * The theme core: a theme is PROVIDED, the shipped baseline layers, and the
 * merge tools a subtree uses to change PART of a theme.
 *
 * Pins four things:
 * 1. the provider is required — `useMaterialTheme`, `useMaterialThemeSource`
 *    and `useCompTokens` throw outside one (there is no implicit baseline);
 * 2. the shipped baseline — `materialRef` is the published ladder, `lightSys`
 *    and `darkSys` are the two appearances of one value set (only `color`
 *    differs), and both are complete;
 * 3. the merge tools — `extendRef`/`extendSys`/`extendComponents` merge groups
 *    field by field and replace every other value (scalar, array, `derive`)
 *    whole, without mutating the base;
 * 4. the live chains — a typescale row's `font` follows `md.ref.typeface`, an
 *    elevation row's `boxShadow` follows `md.sys.color.shadow`, and a changed
 *    layer re-resolves every token read under it.
 *
 * Two evidence surfaces: the pure reads (the library's own design data through
 * the same node resolver the renderers call) and the mounted probes, which pin
 * that a PROVIDER's layers are what the subtree renders and that a changed
 * prop re-resolves it in place. EVIDENCE BOUNDARY: `app.spanStyle` reads TEXT
 * spans only, so a Button's color is asserted through its label span (its
 * content color); View fills are covered by the per-family suites.
 */

import type { ComponentOverrideTree, SysDefinition, ThemeSource, TypeRole, TypeSet } from '../../src'

import { computed, signal } from 'nsh'
import { describe, expect, open, test } from 'nsh/test'
import {
  BUTTON_TOKENS,
  cornerRadius,
  cornerRadiusFrom,
  createColorScheme,
  createThemeSource,
  darkHighContrastSys,
  darkMediumContrastSys,
  darkSys,
  derive,
  enterOverlayFrom,
  enterTransientFrom,
  exitOverlayFrom,
  extendComponents,
  extendRef,
  extendSys,
  lightHighContrastSys,
  lightMediumContrastSys,
  lightSys,
  materialRef,
  MaterialThemeProvider,
  ROLE_NAMES,
  schemeTheme,
  themeOf,
  useCompTokens,
  useMaterialTheme,
  useMaterialThemeSource,
} from '../../src'
import { BASELINE_REF } from '../../src/color/baseline'
import { shadowWithColor, withAlpha } from '../../src/foundation/style'
import { BASELINE_COLOR } from '../../src/foundation/theme/baseline'
import { DISABLED_OPACITY } from '../../src/foundation/theme/static'
import { SYS_CORNER } from '../../src/foundation/theme/tokens/sys'
import { componentTokenTree } from '../../src/foundation/token/component-tokens'
import { tokenPath } from '../../src/foundation/token/material-theme'
import { bezierFrom, disabledOpacityFrom, durationFrom, spacingFrom, springConfigFrom, springFrom, stateLayerOpacityFrom, typeStyleFrom } from '../../src/foundation/token/read'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

/** The same reference layer with the baseline DARK system layer. */
const DARK = createThemeSource({ reference: materialRef, system: darkSys })

/** A fixed source with the requested layers laid over the baseline ones. */
function themeSource(patch: {
  ref?: Parameters<typeof extendRef>[1]
  sys?: Parameters<typeof extendSys>[1]
  comp?: ComponentOverrideTree
}): ThemeSource {
  return createThemeSource({
    reference: extendRef(materialRef, patch.ref ?? {}),
    system: extendSys(lightSys, patch.sys ?? {}),
    components: patch.comp ?? null,
  })
}

describe('a theme is provided, never assumed', () => {
  test('every theme read throws outside a provider', () => {
    // The library ships the layers but installs nothing: a read without a
    // provider is a mistake, so it is loud instead of silently baseline.
    for (const read of [
      () => useMaterialTheme(),
      () => useMaterialThemeSource(),
      () => useCompTokens('anything', { label: 'x' }),
    ]) {
      let message = ''
      try {
        read()
      }
      catch (error) {
        message = (error as Error).message
      }
      expect(message).toContain('No Material theme')
      expect(message).toContain('MaterialThemeProvider')
    }
  })

  test('the provider is the one entry, and it ships the layers as props', () => {
    // `MaterialThemeProvider` takes COMPLETE layers (no merge with the
    // provider above) and components as a named `components` prop — `ref=` is
    // rewritten by nsh's JSX compiler, which is why the layer is `reference`.
    expect(typeof MaterialThemeProvider).toBe('function')
    expect(materialRef.palette).toEqual(BASELINE_REF)
  })
})

describe('the shipped baseline layers', () => {
  test('lightSys and darkSys are the two appearances of ONE value set', () => {
    // Only `color` differs: the spec publishes one value set for typescale,
    // measurement, shape, elevation, state and motion.
    const { color: _lightColor, ...lightRest } = lightSys
    const { color: _darkColor, ...darkRest } = darkSys
    expect(lightRest).toEqual(darkRest)
    expect(lightSys.color).toEqual(BASELINE_COLOR.light)
    expect(darkSys.color).toEqual(BASELINE_COLOR.dark)

    // The library never picks between them: each source reads what it was
    // given, and nothing below chooses an appearance on its own.
    expect(themeOf(BASE).sys.color.primary()).toBe(BASELINE_COLOR.light.primary)
    expect(themeOf(DARK).sys.color.primary()).toBe(BASELINE_COLOR.dark.primary)
    expect(themeOf(BASE).sys.measurement.space400()).toBe(32)
    expect(themeOf(DARK).sys.measurement.space400()).toBe(32)
  })

  test('the medium and high contrast layers differ from the default only in color', () => {
    const { color: _default, ...defaultRest } = lightSys
    const layers = [
      [lightMediumContrastSys, BASELINE_COLOR.lightMediumContrast],
      [lightHighContrastSys, BASELINE_COLOR.lightHighContrast],
      [darkMediumContrastSys, BASELINE_COLOR.darkMediumContrast],
      [darkHighContrastSys, BASELINE_COLOR.darkHighContrast],
    ] as const
    for (const [layer, colors] of layers) {
      const { color, ...rest } = layer
      expect(rest).toEqual(defaultRest)
      expect(color).toEqual(colors)
      expect(Object.keys(color)).toEqual([...ROLE_NAMES])
      const md = themeOf(createThemeSource({ reference: materialRef, system: layer }))
      expect(md.sys.color.onSurfaceVariant()).toBe(colors.onSurfaceVariant)
    }
    expect(BASELINE_COLOR.lightHighContrast.primary).not.toBe(BASELINE_COLOR.light.primary)
    expect(BASELINE_COLOR.darkHighContrast.primary).not.toBe(BASELINE_COLOR.dark.primary)
  })

  test('both color maps carry every role', () => {
    expect(Object.keys(lightSys.color)).toEqual([...ROLE_NAMES])
    expect(Object.keys(darkSys.color)).toEqual([...ROLE_NAMES])
    expect(ROLE_NAMES).toHaveLength(35)
  })

  test('materialRef is the published baseline ladder with the host face', () => {
    const md = themeOf(BASE)
    // primary40 IS the baseline primary — the reference layer's own anchor.
    expect(md.ref.palette.primary40()).toBe('#6750a4')
    expect(BASELINE_REF.primary100).toBe('#ffffff')
    expect(md.ref.palette.primary100()).toBe('#ffffff')
    // No family is published by either snapshot: NULL is the host's face.
    expect(md.ref.typeface.brand()).toBeNull()
    expect(md.ref.typeface.plain()).toBeNull()
    expect(tokenPath(md.ref.palette.primary40)).toBe('ref.palette.primary40')
  })

  test('themeOf caches one facade per source, and nodes are identity-stable', () => {
    // Compared with `===`: a theme is an object of token NODES (functions),
    // and `toBe` compares function operands structurally.
    const first = themeOf(BASE)
    const second = themeOf(BASE)
    expect(first === second).toBe(true)
    expect(first === themeOf(DARK)).toBe(false)
    // The per-path node cache: reaching a path twice yields the same node.
    const primary = first.sys.color.primary
    expect(primary === first.sys.color.primary).toBe(true)
    expect(tokenPath(first.sys.color.primary)).toBe('sys.color.primary')
  })
})

describe('the merge tools: groups merge, everything else replaces', () => {
  test('extendSys merges a group FIELD BY FIELD and leaves the base alone', () => {
    const sys = extendSys(lightSys, {
      color: { primary: '#112233' },
      measurement: { space400: 20 },
    })
    // The assigned leaf moves; its siblings keep the baseline value.
    expect(themeOf(createThemeSource({ reference: materialRef, system: sys })).sys.color.primary())
      .toBe('#112233')
    expect(themeOf(createThemeSource({ reference: materialRef, system: sys })).sys.measurement.space400())
      .toBe(20)
    // The base layers are untouched: extendDefinition never mutates.
    expect(lightSys.color).toEqual(BASELINE_COLOR.light)
    expect(themeOf(BASE).sys.measurement.space400()).toBe(32)
  })

  test('an array is ONE value: a patch replaces it whole, never by index', () => {
    const md = themeOf(themeSource({
      sys: {
        motion: {
          easing: {
            standard: {
              base: [0.1, 0.2, 0.3, 0.4],
              decelerate: [0.4, 0.5, 0.6, 0.7],
            },
          },
        },
      },
    }))
    // The patch's own rows, and the sibling row it did not name.
    expect(md.sys.motion.easing.standard()).toEqual({
      base: [0.1, 0.2, 0.3, 0.4],
      decelerate: [0.4, 0.5, 0.6, 0.7],
      accelerate: [0.3, 0, 1, 1],
    })
    expect(bezierFrom(md, 'standard')).toBe('cubic-bezier(0.1, 0.2, 0.3, 0.4)')
    expect(bezierFrom(md, 'standard.decelerate')).toBe('cubic-bezier(0.4, 0.5, 0.6, 0.7)')
    // An unassigned set still reads the design data.
    expect(bezierFrom(md, 'emphasized.decelerate')).toBe('cubic-bezier(0.05, 0.7, 0.1, 1)')
    expect(md.sys.motion.easing.emphasized.base()).toEqual([0.2, 0, 0, 1])
  })

  test('a derive replaces the base value whole, and its own default stays derived', () => {
    const direct = themeOf(themeSource({
      sys: {
        elevation: {
          level3: { boxShadow: 'none' },
        },
      },
    }))
    expect(direct.sys.elevation.level3().boxShadow).toBe('none')
    // Only the patched leaf: the geometry column is untouched.
    expect(direct.sys.elevation.level3().dp).toBe(6)
    expect(direct.sys.elevation.level2().dp).toBe(3)
    // A patch may itself be a derivation, evaluated against the theme read.
    const derived = themeOf(themeSource({
      sys: {
        elevation: {
          level1: {
            boxShadow: derive(md => `0 1px 2px ${md.sys.color.primary()}`),
          },
        },
      },
    }))
    expect(derived.sys.elevation.level1().boxShadow).toBe(
      `0 1px 2px ${BASELINE_COLOR.light.primary}`,
    )
    expect(derived.sys.elevation.level1().dp).toBe(1)
  })

  test('one leaf moves, the siblings and the parent\'s fields keep the baseline', () => {
    const md = themeOf(themeSource({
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
    }))
    expect(md.sys.state.hover.stateLayerOpacity()).toBe(0.2)
    expect(md.sys.state.focus.stateLayerOpacity()).toBe(0.1)
    expect(md.sys.motion.spring.fast.spatial()).toEqual({ stiffness: 900, damping: 0.6 })
    expect(md.sys.motion.spring.fast.effects().stiffness).toBe(3800)
    expect(md.sys.elevation.level1().boxShadow).toBe('none')
    expect(md.sys.elevation.level1().dp).toBe(1)
    expect(stateLayerOpacityFrom(md, 'hover')).toBe(0.2)
    expect(stateLayerOpacityFrom(md, 'focus')).toBe(0.1)
  })

  test('extendRef merges the reference layer field by field', () => {
    const md = themeOf(themeSource({
      ref: {
        typeface: { brand: 'Brand Sans' },
        palette: { primary40: '#123456' },
      },
    }))
    expect(md.ref.typeface.brand()).toBe('Brand Sans')
    // The unnamed slot keeps the baseline (the host face).
    expect(md.ref.typeface.plain()).toBeNull()
    expect(md.ref.palette.primary40()).toBe('#123456')
    // A sibling tone keeps the published ladder.
    expect(md.ref.palette.primary90()).toBe(BASELINE_REF.primary90)
  })

  test('extendComponents merges the component tree by tokens name', () => {
    expect(extendComponents(null, {
      card: {
        filled: { container: '#fff' },
      },
    })).toEqual({
      card: {
        filled: { container: '#fff' },
      },
    })
    expect(extendComponents(
      {
        card: {
          filled: { container: '#fff', label: '#000' },
        },
      },
      {
        card: {
          filled: { label: '#111' },
        },
      },
    )).toEqual({
      card: {
        filled: { container: '#fff', label: '#111' },
      },
    })
    // A different component name is added beside the base, not over it.
    expect(extendComponents(
      {
        card: {
          filled: { container: '#fff' },
        },
      },
      {
        button: {
          text: {
            labelText: { color: '#222' },
          },
        },
      },
    )).toEqual({
      card: {
        filled: { container: '#fff' },
      },
      button: {
        text: {
          labelText: { color: '#222' },
        },
      },
    })
  })
})

describe('live chains: the reference layer reaches the system layer', () => {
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

  test('each typescale row reads its OWN typeface slot, in both sets', () => {
    const md = themeOf(BASE)
    expect(md.sys.typescale.bodyLarge.font()).toBeNull()
    expect(md.sys.typescale.displayLarge.font()).toBeNull()
    expect(typeStyleFrom(md, 'bodyLarge').fontFamily).toBe(undefined)

    // androidx TypeScaleTokens.kt: Display*, Headline* and TitleLarge are
    // TypefaceTokens.Brand; every other role is TypefaceTokens.Plain.
    const scoped = themeOf(themeSource({
      ref: {
        typeface: { brand: 'Brand Sans', plain: 'Plain Sans' },
      },
    }))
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
    // A component token that aggregates a sys style follows the same slot: a
    // button size's labelText is labelLarge (a plain row).
    const button = componentTokenTree(BUTTON_TOKENS, themeSource({
      ref: {
        typeface: { plain: 'Plain Sans' },
      },
    }), 'button')
    expect(button.medium.labelText().fontFamily).toBe('Plain Sans')
  })

  test('a brand-only / plain-only reference layer moves only its own rows', () => {
    const brandOnly = themeOf(themeSource({
      ref: {
        typeface: { brand: 'Only Brand' },
      },
    }))
    expect(typeStyleFrom(brandOnly, 'displayLarge').fontFamily).toBe('Only Brand')
    expect(typeStyleFrom(brandOnly, 'bodyLarge').fontFamily).toBe(undefined)
    const plainOnly = themeOf(themeSource({
      ref: {
        typeface: { plain: 'Only Plain' },
      },
    }))
    expect(typeStyleFrom(plainOnly, 'bodyLarge').fontFamily).toBe('Only Plain')
    expect(typeStyleFrom(plainOnly, 'headlineSmall').fontFamily).toBe(undefined)
  })

  test('a direct sys.typescale.<role>.font wins over the reference chain', () => {
    const direct = themeOf(themeSource({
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
    }))
    expect(typeStyleFrom(direct, 'bodyLarge').fontFamily).toBe('Direct Plain')
    expect(typeStyleFrom(direct, 'displayLarge').fontFamily).toBe('Direct Brand')
    expect(direct.sys.typescale.labelLarge.font()).toBe('Ref Plain')
    expect(direct.sys.typescale.emphasized.headlineLarge.font()).toBe('Direct Emph')
    expect(direct.sys.typescale.emphasized.bodyLarge.font()).toBe('Ref Plain')
  })

  test('a patch leaf may stay a REFERENCE, so the chain survives the merge', () => {
    const md = themeOf(themeSource({
      ref: {
        typeface: { brand: 'Brand Sans' },
      },
      sys: {
        typescale: {
          bodyLarge: {
            font: theme => theme.ref.typeface.brand,
          },
        },
      },
    }))
    // bodyLarge is a PLAIN row by default; the patch re-points it at brand.
    expect(typeStyleFrom(md, 'bodyLarge').fontFamily).toBe('Brand Sans')
    // The untouched plain rows still read the (null) plain slot.
    expect(typeStyleFrom(md, 'bodyMedium').fontFamily).toBe(undefined)
  })

  test('an elevation row\'s boxShadow re-tints with md.sys.color.shadow', () => {
    // The default black is the value the CSS strings bake in: byte-identical.
    const base = themeOf(BASE).sys.elevation.level3()
    expect(base.boxShadow).toBe(
      '0 4px 8px 3px rgba(0,0,0,0.15), 0 1px 3px rgba(0,0,0,0.30)',
    )
    expect(base.dp).toBe(6)
    // A themed Shadow role re-tints every layer of every level; geometry and
    // per-layer alpha stay.
    const scoped = themeOf(themeSource({
      sys: {
        color: { shadow: '#ff0000' },
      },
    }))
    expect(scoped.sys.elevation.level3().boxShadow).toBe(
      '0 4px 8px 3px rgba(255, 0, 0, 0.1500), 0 1px 3px rgba(255, 0, 0, 0.3000)',
    )
    expect(scoped.sys.elevation.level3().dp).toBe(6)
    // level0 has no shadow at all, at any tint.
    expect(scoped.sys.elevation.level0().boxShadow).toBeNull()
    // The static helper is the same substitution.
    expect(shadowWithColor(base.boxShadow, '#ff0000')).toBe(
      scoped.sys.elevation.level3().boxShadow,
    )
  })
})

describe('component overrides ride in `components`', () => {
  test('a component tree reads the provider\'s components tree by token path', () => {
    const tree = componentTokenTree(BUTTON_TOKENS, themeSource({
      comp: {
        button: {
          filled: {
            labelText: { color: '#00ff00' },
          },
        },
      },
    }), 'button')
    expect(tree.filled.labelText.color()).toBe('#00ff00')
    // The sibling leaves keep the component's own defaults.
    expect(tree.filled.container.color()).toBe(BASELINE_COLOR.light.primary)
    expect(tree.filled.labelText.color()).not.toBe(tree.filled.container.color())
  })

  test('a nested override merges field by field over the derive\'d row', () => {
    // `medium.labelText` is a `derive` returning the whole TextStyle; the
    // assignment names ONE field, so the record merges instead of replacing.
    const tree = componentTokenTree(BUTTON_TOKENS, themeSource({
      comp: {
        button: {
          medium: {
            labelText: { fontSize: 20 },
          },
        },
      },
    }), 'button')
    expect(tree.medium.labelText().fontSize).toBe(20)
    expect(tree.medium.labelText().lineHeight).toBe(24)
    expect(tree.medium.labelText().fontWeight).toBe(500)
    // The row's own geometry is untouched by the typography patch.
    expect(tree.medium.container.height()).toBe(56)
  })

  test('extendComponents keeps the enclosing tree and adds the patch', () => {
    const parent = {
      button: {
        filled: {
          labelText: { color: '#00ff00' },
        },
      },
    }
    const components = extendComponents(parent, {
      button: {
        medium: {
          labelText: { fontSize: 20 },
        },
      },
    })
    const tree = componentTokenTree(BUTTON_TOKENS, createThemeSource({
      reference: materialRef,
      system: lightSys,
      components,
    }), 'button')
    expect(tree.filled.labelText.color()).toBe('#00ff00')
    expect(tree.medium.labelText().fontSize).toBe(20)
    // The patch did not mutate the parent tree the caller still holds.
    expect(parent).toEqual({
      button: {
        filled: {
          labelText: { color: '#00ff00' },
        },
      },
    })
  })

  test('md.ref / md.sys ignore the components tree entirely', () => {
    const md = themeOf(themeSource({
      comp: {
        button: {
          filled: {
            labelText: { color: '#00ff00' },
          },
        },
      },
    }))
    expect(md.sys.color.primary()).toBe(BASELINE_COLOR.light.primary)
  })
})

describe('a changed layer re-resolves what is read under it', () => {
  test('a signal-backed system layer re-reads every token, and only then', () => {
    // The provider mirrors its props into signals; this is that mechanism
    // without a renderer: the accessor is what a token read tracks.
    const system = signal<SysDefinition>(lightSys)
    const source = {
      reference: () => materialRef,
      system: () => system(),
      components: () => null,
    }
    const md = themeOf(source)
    const primary = computed(() => md.sys.color.primary())
    const elevation = computed(() => md.sys.elevation.level3().boxShadow)
    expect(primary()).toBe(BASELINE_COLOR.light.primary)
    expect(elevation()).toBe(
      '0 4px 8px 3px rgba(0,0,0,0.15), 0 1px 3px rgba(0,0,0,0.30)',
    )

    system.set(
      extendSys(darkSys, {
        color: { primary: '#b3261e', shadow: '#ff0000' },
      }),
    )
    expect(primary()).toBe('#b3261e')
    // The derived row follows the same layer, because it is evaluated at READ
    // time against the theme being read.
    expect(elevation()).toBe(
      '0 4px 8px 3px rgba(255, 0, 0, 0.1500), 0 1px 3px rgba(255, 0, 0, 0.3000)',
    )
  })

  test('a changed components accessor re-resolves the component tree', () => {
    const components = signal<{ button?: { filled?: { labelText?: { color?: string } } } } | null>(null)
    const source = {
      reference: () => materialRef,
      system: () => lightSys,
      components: () => components(),
    }
    const tree = componentTokenTree(BUTTON_TOKENS, source, 'button')
    const color = computed(() => tree.filled.labelText.color())
    expect(color()).toBe(BASELINE_COLOR.light.onPrimary)
    components.set({
      button: {
        filled: {
          labelText: { color: '#00ff00' },
        },
      },
    })
    expect(color()).toBe('#00ff00')
  })

  test('a changed reference layer reaches the typescale rows', () => {
    const reference = signal(materialRef)
    const source = {
      reference: () => reference(),
      system: () => lightSys,
      components: () => null,
    }
    const md = themeOf(source)
    const font = computed(() => md.sys.typescale.bodyLarge.font())
    expect(font()).toBeNull()
    reference.set(extendRef(materialRef, {
      typeface: { plain: 'Plain Sans' },
    }))
    expect(font()).toBe('Plain Sans')
  })
})

describe('MaterialTheme sys foundations', () => {
  test('elevation/state/motion are addressable nodes over the design data', () => {
    const md = themeOf(BASE)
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
    const md = themeOf(BASE)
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
      fontVariationSettings: null,
    })
    expect(tokenPath(md.sys.typescale.bodyLarge.size)).toBe('sys.typescale.bodyLarge.size')
  })

  test('every typescale tracking value is TypeScaleTokens.kt 41.1.19\'s, both sets', () => {
    // The 30 tracking rows of the pinned androidx token file (the hub snapshot
    // publishes no numeric type table). `typeStyleFrom` is the reader every
    // component's typography goes through, so the contract is pinned there.
    const TRACKING: Readonly<Record<TypeSet, Readonly<Record<TypeRole, number>>>> = {
      baseline: {
        displayLarge: -0.25,
        displayMedium: 0,
        displaySmall: 0,
        headlineLarge: 0,
        headlineMedium: 0,
        headlineSmall: 0,
        titleLarge: 0,
        titleMedium: 0.15,
        titleSmall: 0.1,
        bodyLarge: 0.5,
        bodyMedium: 0.25,
        bodySmall: 0.4,
        labelLarge: 0.1,
        labelMedium: 0.5,
        labelSmall: 0.5,
      },
      emphasized: {
        displayLarge: -0.25,
        displayMedium: 0,
        displaySmall: 0,
        headlineLarge: 0,
        headlineMedium: 0,
        headlineSmall: 0,
        titleLarge: 0,
        titleMedium: 0.15,
        titleSmall: 0.1,
        bodyLarge: 0.5,
        bodyMedium: 0.25,
        bodySmall: 0.4,
        labelLarge: 0.1,
        labelMedium: 0.5,
        labelSmall: 0.5,
      },
    }
    const md = themeOf(BASE)
    for (const set of ['baseline', 'emphasized'] as const) {
      for (const role of Object.keys(TRACKING[set]) as TypeRole[]) {
        const row = set === 'emphasized'
          ? md.sys.typescale.emphasized[role]
          : md.sys.typescale[role]
        expect(row.tracking()).toBe(TRACKING[set][role])
        expect(typeStyleFrom(md, role, set).letterSpacing).toBe(TRACKING[set][role])
      }
    }
    // The two sets disagree on weight, never on tracking: the emphasized
    // display large tracks as tight as the baseline one.
    expect(md.sys.typescale.emphasized.displayLarge.weight()).toBe(500)
    expect(md.sys.typescale.displayLarge.weight()).toBe(400)
  })

  test('a typescale column and the focus-indicator rows are override addresses', () => {
    const md = themeOf(themeSource({
      sys: {
        typescale: {
          labelLarge: { size: 15, font: 'Inter' },
        },
        state: {
          focusIndicator: { thickness: 4, outerOffset: 1, innerOffset: -2 },
        },
      },
    }))
    expect(md.sys.typescale.labelLarge.size()).toBe(15)
    expect(md.sys.typescale.labelLarge.font()).toBe('Inter')
    // Sibling columns keep the data.
    expect(md.sys.typescale.labelLarge.weight()).toBe(500)
    expect(md.sys.state.focusIndicator.thickness()).toBe(4)
    expect(md.sys.state.focusIndicator.outerOffset()).toBe(1)
    expect(md.sys.state.focusIndicator.innerOffset()).toBe(-2)
    // Outside the source the rows carry the hub's keyboard-focus ring (3dp
    // thick, 2dp outside, 3dp inset); a theme nulls one to draw no ring.
    const base = themeOf(BASE).sys.state.focusIndicator
    expect(base.thickness()).toBe(3)
    expect(base.outerOffset()).toBe(2)
    expect(base.innerOffset()).toBe(-3)
    expect(themeOf(themeSource({
      sys: {
        state: {
          focusIndicator: { thickness: null },
        },
      },
    })).sys.state.focusIndicator.thickness()).toBeNull()
  })

  test('typeStyleFrom aggregates the canonical sys.typescale columns (one source)', () => {
    // The aggregate reads the SAME row the nodes expose: no second copy of the
    // numbers, so a column override reaches both in the reading theme.
    const md = themeOf(BASE)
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
    const scoped = themeOf(themeSource({
      sys: {
        typescale: {
          bodyLarge: { size: 17, font: 'Inter' },
        },
      },
    }))
    expect(typeStyleFrom(scoped, 'bodyLarge').fontSize).toBe(17)
    expect(typeStyleFrom(scoped, 'bodyLarge').fontFamily).toBe('Inter')
    // Sibling columns still read the data.
    expect(typeStyleFrom(scoped, 'bodyLarge').fontWeight).toBe(400)
    expect(scoped.sys.typescale.bodyLarge.size()).toBe(17)
    expect(scoped.sys.typescale.bodyLarge.weight()).toBe(400)
  })

  test('fontVariationSettings is a typescale channel, null by default, overridable per set', () => {
    const md = themeOf(BASE)
    expect(md.sys.typescale.bodyLarge.fontVariationSettings()).toBeNull()
    expect(md.sys.typescale.emphasized.bodyLarge.fontVariationSettings()).toBeNull()
    expect(md.sys.typescale.bodyLarge().fontVariationSettings).toBeNull()
    expect(typeStyleFrom(md, 'bodyLarge').fontVariationSettings).toBe(undefined)

    const scoped = themeOf(themeSource({
      sys: {
        typescale: {
          bodyLarge: { fontVariationSettings: '\'GRAD\' 0, \'opsz\' 16, \'ROND\' 100' },
          emphasized: {
            bodyLarge: { fontVariationSettings: '\'GRAD\' 200, \'opsz\' 24, \'ROND\' 100' },
          },
        },
      },
    }))
    expect(scoped.sys.typescale.bodyLarge.fontVariationSettings()).toBe(
      '\'GRAD\' 0, \'opsz\' 16, \'ROND\' 100',
    )
    expect(typeStyleFrom(scoped, 'bodyLarge').fontVariationSettings).toBe(
      '\'GRAD\' 0, \'opsz\' 16, \'ROND\' 100',
    )
    expect(typeStyleFrom(scoped, 'bodyLarge', 'emphasized').fontVariationSettings).toBe(
      '\'GRAD\' 200, \'opsz\' 24, \'ROND\' 100',
    )
    // A row whose override omits the channel still resolves to null.
    expect(typeStyleFrom(scoped, 'titleLarge').fontVariationSettings).toBe(undefined)
  })

  test('the emphasized typescale set is a real, overridable token branch', () => {
    const md = themeOf(BASE)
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
    const scoped = themeOf(themeSource({
      sys: {
        typescale: {
          emphasized: {
            labelLarge: { size: 17, font: 'Inter' },
          },
        },
      },
    }))
    const emphasized = typeStyleFrom(scoped, 'labelLarge', 'emphasized')
    expect(emphasized.fontSize).toBe(17)
    expect(emphasized.fontFamily).toBe('Inter')
    // The baseline row keeps the data.
    expect(typeStyleFrom(scoped, 'labelLarge').fontSize).toBe(14)
  })

  test('md.sys.color.shadow is a real role and an override address', () => {
    // The hub names Shadow among the color roles; the vendored MCU resolves it
    // as neutral tone 0 (#000000, the value the elevation strings bake in).
    expect(themeOf(BASE).sys.color.shadow()).toBe('#000000')
    const darkScheme = createColorScheme('#0000ff')
    expect(darkScheme.light.shadow).toBe('#000000')
    expect(darkScheme.dark.shadow).toBe('#000000')
    const scoped = themeOf(themeSource({
      sys: {
        color: { shadow: '#334455' },
      },
    }))
    expect(scoped.sys.color.shadow()).toBe('#334455')
    expect(themeOf(BASE).sys.color.scrim()).toBe('#000000')
  })

  test('springs use the canonical hub path and stay addressable', () => {
    const md = themeOf(BASE)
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
    const scoped = themeOf(themeSource({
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
          duration: { short2: 111 },
        },
      },
    }))
    expect(scoped.sys.motion.spring.fast.spatial()).toEqual({ stiffness: 900, damping: 0.6 })
    expect(springFrom(scoped, 'fastSpatial').stiffness).toBe(900)
    expect(springConfigFrom(scoped, 'fastSpatial').stiffness).toBe(900)
    expect(springConfigFrom(scoped, 'fastSpatial').damping).toBe(0.6 * 2 * 30)
    expect(springFrom(scoped, 'fastSpatial', 'standard').stiffness).toBe(2000)
    // The expressive row was not disturbed by the standard override.
    expect(springFrom(scoped, 'defaultSpatial', 'standard').stiffness).toBe(700)
    expect(durationFrom(scoped, 'short2')).toBe(111)
  })

  test('state-layer opacities read the theme, not the static table', () => {
    const md = themeOf(BASE)
    expect(stateLayerOpacityFrom(md, 'hover')).toBe(0.08)
    expect(stateLayerOpacityFrom(md, 'focus')).toBe(0.1)
    expect(stateLayerOpacityFrom(md, 'pressed')).toBe(0.1)
    const scoped = themeOf(themeSource({
      sys: {
        state: {
          hover: { stateLayerOpacity: 0.12 },
        },
      },
    }))
    expect(stateLayerOpacityFrom(scoped, 'hover')).toBe(0.12)
    // Sibling states keep the data.
    expect(stateLayerOpacityFrom(scoped, 'focus')).toBe(0.1)
  })

  test('the shared disabled opacity is a state row, overridable on its own', () => {
    // `StateLayerTokens.kt`'s DisabledOpacity: one value for every disabled
    // layer, published as its own leaf next to the interaction opacities.
    const md = themeOf(BASE)
    expect(md.sys.state.disabled.opacity()).toBe(0.38)
    expect(disabledOpacityFrom(md)).toBe(0.38)
    expect(DISABLED_OPACITY).toBe(0.38)
    expect(tokenPath(md.sys.state.disabled.opacity)).toBe('sys.state.disabled.opacity')

    const scoped = themeOf(themeSource({
      sys: {
        state: {
          disabled: { opacity: 0.5 },
          hover: { stateLayerOpacity: 0.12 },
        },
      },
    }))
    expect(disabledOpacityFrom(scoped)).toBe(0.5)
    // The interaction opacities beside it keep their own rows: the hover
    // override applied, the untouched pressed one kept the data.
    expect(stateLayerOpacityFrom(scoped, 'hover')).toBe(0.12)
    expect(stateLayerOpacityFrom(scoped, 'pressed')).toBe(0.1)
    // The four contrast layers share the row (one value set outside color).
    expect(disabledOpacityFrom(themeOf(createThemeSource({
      reference: materialRef,
      system: darkHighContrastSys,
    })))).toBe(0.38)
  })
})

describe('measurement', () => {
  test('md.sys.measurement.* is addressable, overridable, and shares spacing.json\'s values', () => {
    const md = themeOf(BASE)
    expect(md.sys.measurement.space0()).toBe(0)
    expect(md.sys.measurement.space100()).toBe(8)
    expect(md.sys.measurement.space400()).toBe(32)
    expect(md.sys.measurement.space900()).toBe(72)
    // The helper is the same baseline (one source: spacing.json).
    expect(spacingFrom(md, 'space400')).toBe(32)

    const scoped = themeOf(themeSource({
      sys: {
        measurement: { space400: 20, space100: 12 },
      },
    }))
    expect(scoped.sys.measurement.space400()).toBe(20)
    expect(spacingFrom(scoped, 'space100')).toBe(12)
    // A sibling row keeps the data.
    expect(scoped.sys.measurement.space200()).toBe(16)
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

describe('schemeTheme: a generated scheme as provider layers', () => {
  const scheme = createColorScheme('#6750a4')

  test('picks the appearance\'s 35 roles and the scheme\'s ladder', () => {
    for (const appearance of ['light', 'dark'] as const) {
      const layers = schemeTheme(scheme, appearance)
      // The whole role map is the scheme's own map for that appearance.
      expect(layers.system.color).toEqual(scheme[appearance])
      // The reference layer is the baseline with the scheme's ladder.
      expect(layers.reference.palette).toEqual(scheme.ref)
      expect(layers.reference.typeface).toEqual(materialRef.typeface)
      const md = themeOf(createThemeSource(layers))
      expect(md.sys.color.primary()).toBe(scheme[appearance].primary)
      expect(md.ref.palette.primary40()).toBe(scheme.ref.primary40)
      // Everything the spec keeps appearance-independent stays the baseline.
      expect(md.sys.typescale.bodyLarge.size()).toBe(16)
      expect(md.sys.measurement.space400()).toBe(32)
    }
    // The two appearances really differ; the appearance is the caller's pick.
    expect(schemeTheme(scheme, 'light').system.color).not.toEqual(
      schemeTheme(scheme, 'dark').system.color,
    )
  })

  test('the non-color layers are the baseline rows, and the shadow role still governs', () => {
    const md = themeOf(createThemeSource(schemeTheme(scheme, 'dark')))
    // The spec keeps elevation (and every other non-color layer) appearance-
    // independent: only the roles move.
    expect(md.sys.elevation.level3()).toEqual(themeOf(DARK).sys.elevation.level3())
    // The scheme's Shadow role is the MCU's neutral tone 0, i.e. the black the
    // CSS strings already bake in — a scheme theme needs no re-tint.
    expect(md.sys.color.shadow()).toBe('#000000')
    expect(md.sys.elevation.level3().boxShadow).toBe(
      '0 4px 8px 3px rgba(0,0,0,0.15), 0 1px 3px rgba(0,0,0,0.30)',
    )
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

test('withAlpha: the derived disabled layer form', () => {
  // A derive() default in the component layer composes this: onSurface at 38%.
  expect(withAlpha('#1d1b20', 0.38)).toBe('#1d1b2061')
  expect(withAlpha('#1d1b20', 0.1)).toBe('#1d1b201a')
})

/* ───────────────────────── mounted: the layers reach the tree ───────────── */

/**
 * EVIDENCE BOUNDARY: `app.spanStyle` reports TEXT span styles only, so a
 * Button's color is asserted through its label span (its content color) and a
 * View's fill is not asserted at all. The probes are the fixtures' own Texts,
 * whose `md.sys.color.*` reads sit in JSX expressions — the only place nsh
 * re-evaluates.
 */

const FACADE_FIXTURE = '../fixtures/material-theme.tsx'
const OVERRIDES_FIXTURE = '../fixtures/material-theme-overrides.tsx'
const TYPEFACE_FIXTURE = '../fixtures/material-theme-typeface.tsx'
const TYPESCALE_FIXTURE = '../fixtures/typescale-consumer.tsx'
const EASING_FIXTURE = '../fixtures/easing-override.tsx'

const OUTER = createColorScheme('#6750a4')
const NEXT = createColorScheme('#00ff00')
const INNER = createColorScheme('#ff0000')

/** A role of a scheme for one appearance, as spanStyle reports it. */
function schemeColor(scheme: typeof OUTER, name: keyof typeof OUTER.light, dark = false): string {
  return `${scheme[dark ? 'dark' : 'light'][name]}ff`
}

/**
 * The baseline value of a role (the library's own color data), as spanStyle
 * reports it.
 */
function base(name: keyof typeof BASELINE_COLOR.light, dark = false): string {
  return `${(dark ? BASELINE_COLOR.dark : BASELINE_COLOR.light)[name].toLowerCase()}ff`
}

describe('a mounted tree reads the layers provided above it', () => {
  test('the baseline provider is the host appearance, not a library pick', async () => {
    const app = await open(FACADE_FIXTURE, { clock: {} })
    expect(app.spanStyle('id:fx-base-text >> text:base primary').color).toBe(base('primary'))
    // A Button under no scheme provider keeps the baseline role colors.
    expect(app.spanStyle('id:fx-base-button >> text:base button').color).toBe(
      base('onPrimary'),
    )
    await app.setColorScheme('dark')
    await app.waitUntil(
      () => app.spanStyle('id:fx-base-text >> text:base primary').color === base('primary', true),
    )
    expect(app.spanStyle('id:fx-base-button >> text:base button').color).toBe(
      base('onPrimary', true),
    )
  })

  test('a provider\'s scheme is the roles\' source for the subtree', async () => {
    const app = await open(FACADE_FIXTURE, { clock: {} })
    expect(app.spanStyle('id:fx-outer-text >> text:outer primary').color).toBe(
      schemeColor(OUTER, 'primary'),
    )
    // Button reads md.sys.color: content = onPrimary of the provided scheme.
    expect(app.spanStyle('id:fx-outer-button >> text:outer button').color).toBe(
      schemeColor(OUTER, 'onPrimary'),
    )
  })

  test('a provider never merges: a nested one is independent, a re-provided one inherits', async () => {
    const app = await open(FACADE_FIXTURE, { clock: {} })
    // The nested scheme provider answers with its own layers.
    expect(app.spanStyle('id:fx-inner-text >> text:inner primary').color).toBe(
      schemeColor(INNER, 'primary'),
    )
    // A provider that passes the BASELINE layers INSIDE a scheme provider
    // reads the baseline: nothing is inherited, the layers are the layers.
    expect(app.spanStyle('id:fx-null-text >> text:null primary').color).toBe(base('primary'))
    // The schemeTheme provider follows its source signal, like the outer one.
    expect(app.spanStyle('id:fx-seed-text >> text:seed primary').color).toBe(
      schemeColor(OUTER, 'primary'),
    )
  })

  test('extending the parent\'s layers is how a subtree changes PART of it', async () => {
    const app = await open(OVERRIDES_FIXTURE, { clock: {} })
    // The assignment is a `sys.color.primary` patch on the parent's system.
    expect(app.spanStyle('id:fx-ov >> text:ov #b00020').color).toBe('#b00020ff')
    // A provider that re-provides the parent's layers keeps it.
    expect(app.spanStyle('id:fx-ovinherit >> text:ovinherit #b00020').color).toBe('#b00020ff')
    // A nearer provider answers with ITS layers, not the enclosing patch.
    expect(app.spanStyle(`id:fx-ovinner >> text:ovinner ${INNER.light.primary}`).color).toBe(
      schemeColor(INNER, 'primary'),
    )
    // The enclosing scheme still answers where nothing is patched.
    expect(app.spanStyle(`id:fx-scheme >> text:scheme ${OUTER.light.primary}`).color).toBe(
      schemeColor(OUTER, 'primary'),
    )
  })

  test('a near scope\'s override appears and is removed at runtime', async () => {
    const app = await open(OVERRIDES_FIXTURE, { clock: {} })
    // Before the toggle the near scope resolves the enclosing scheme.
    expect(app.texts()).toContain(`near ${OUTER.light.primary}`)

    await app.press('id:fx-near-toggle')
    await app.waitFor('text:near #00ff00')

    // Removing the assignment inherits the enclosing scheme again.
    await app.press('id:fx-near-toggle')
    await app.waitFor(`text:near ${OUTER.light.primary}`)
  })

  test('the reference layer is addressable and a leaf patch keeps its siblings', async () => {
    const app = await open(OVERRIDES_FIXTURE, { clock: {} })
    // primary40 IS the baseline primary — the reference layer's own anchor.
    expect(app.texts()).toContain('base ref #6750a4')
    expect(app.spanStyle('id:fx-base-ref >> text:base ref #6750a4').color).toBe('#6750a4ff')
    // Every leaf carries its final long path.
    expect(app.texts()).toContain('base path sys.color.primary')
    // `sys.shape.corner.large` is patched; `medium` still comes from the data.
    expect(app.texts()).toContain('deep corners 3/12')
  })

  test('the appearance is the caller\'s pick: one system prop, not a { light, dark } pair', async () => {
    const app = await open(FACADE_FIXTURE, { clock: {} })
    // The fixture's system prop reads `colorScheme()` in JSX, so an
    // appearance switch re-evaluates the SAME mounted provider.
    expect(app.texts()).toContain('pair #112233')
    expect(app.spanStyle('id:fx-pair-text >> text:pair #112233').color).toBe('#112233ff')
    await app.setColorScheme('dark')
    await app.waitUntil(() => app.texts().includes('pair #445566'))
    expect(app.spanStyle('id:fx-pair-text >> text:pair #445566').color).toBe('#445566ff')
    // A sys.typescale column reaches the aggregate row it defines.
    expect(app.texts()).toContain('type field 700/16')
  })

  test('the typescale and the corner radii come from the token data', async () => {
    const app = await open(FACADE_FIXTURE, { clock: {} })
    expect(app.texts()).toContain('type 16')
    expect(app.texts()).toContain('shape 16')
    expect(app.spanStyle('id:fx-type-text >> text:type 16').fontSize).toBe(16)
    expect(app.spanStyle('id:fx-type-text >> text:type 16').fontWeight).toBe(400)
  })

  test('a changed system prop re-resolves the consumers in place', async () => {
    const app = await open(FACADE_FIXTURE, { clock: {} })
    expect(app.texts()).not.toContain('Source #00ff00')
    await app.press('id:fx-set-source')
    await app.waitFor('text:Source #00ff00')
    expect(app.spanStyle('id:fx-outer-text >> text:outer primary').color).toBe(
      schemeColor(NEXT, 'primary'),
    )
    expect(app.spanStyle('id:fx-outer-button >> text:outer button').color).toBe(
      schemeColor(NEXT, 'onPrimary'),
    )
    // The schemeTheme provider follows its own source signal.
    expect(app.spanStyle('id:fx-seed-text >> text:seed primary').color).toBe(
      schemeColor(NEXT, 'primary'),
    )
    // A nested provider is independent of its parent's change.
    expect(app.spanStyle('id:fx-inner-text >> text:inner primary').color).toBe(
      schemeColor(INNER, 'primary'),
    )
    // Sibling trees outside the provider are untouched.
    expect(app.spanStyle('id:fx-base-text >> text:base primary').color).toBe(base('primary'))
  })

  test('dark appearance reads the dark layers of every provider', async () => {
    const app = await open(FACADE_FIXTURE, {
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
    const app = await open(FACADE_FIXTURE, { clock: {} })
    const frozen = `text:frozen ${INNER.light.primary}`
    // The frozen probe was read in the body under the inner (red) provider.
    expect(app.spanStyle(`id:fx-frozen-text >> ${frozen}`).color).toBe(schemeColor(INNER, 'primary'))
    await app.press('id:fx-set-source')
    await app.waitFor('text:Source #00ff00')
    // It did NOT follow the sibling provider change: that is why tokens are
    // accessors, not values — a style needs the accessor CALL to react.
    expect(app.spanStyle(`id:fx-frozen-text >> ${frozen}`).color).toBe(schemeColor(INNER, 'primary'))
  })
})

describe('a mounted typescale patch reaches the rendered label', () => {
  test('a sys.typescale override reaches the Button label and the probe', async () => {
    const app = await open(TYPESCALE_FIXTURE, { clock: {} })
    // The design-data labelLarge row, then the extended system layer read by
    // typeStyleFrom (the component-token aggregate) and by the probe.
    expect(app.spanStyle('id:ts-base >> text:base').fontSize).toBe(14)
    expect(app.spanStyle('id:ts-ov >> text:override').fontSize).toBe(19)
    expect(app.spanStyle('id:ts-ov >> text:override').fontWeight).toBe(700)
    expect(app.texts()).toContain('probe 19/19')
  })
})

describe('a mounted typeface patch re-resolves the same instance', () => {
  test('the reference slots move their own rows only, and clear back to the host face', async () => {
    const app = await open(TYPEFACE_FIXTURE, { clock: {} })
    // Both slots are the host face above the provider and inside it until set.
    expect(app.texts()).toContain('base display host')
    expect(app.texts()).toContain('ov display host')
    expect(app.texts()).toContain('ov body host')

    // Same mounted instance: the reference layer is read in JSX, so the brand
    // rows move and the plain rows do not.
    await app.press('id:fx-tf-set-brand')
    await app.waitFor('text:ov display Brand Sans')
    expect(app.texts()).toContain('ov body host')
    expect(app.texts()).toContain('ov title Brand Sans/host')
    expect(app.texts()).toContain('ov emph Brand Sans/host')

    // The plain slot moves only its own rows (the emphasized set agrees).
    await app.press('id:fx-tf-set-plain')
    await app.waitFor('text:ov body Plain Sans')
    expect(app.texts()).toContain('ov display Brand Sans')
    expect(app.texts()).toContain('ov title Brand Sans/Plain Sans')
    expect(app.texts()).toContain('ov emph Brand Sans/Plain Sans')

    // The inner provider extends the BASELINE reference (a sibling of the
    // outer provider, not a child of its layers): its brand slot is its own,
    // and the outer provider's Plain Sans does NOT reach into it — a provider
    // never merges with the one above it.
    expect(app.texts()).toContain('inner display Inner Brand')
    expect(app.texts()).toContain('inner title Inner Brand/host')
    expect(app.texts()).toContain('inner body host')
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

describe('a mounted easing patch drives a real transition', () => {
  test('the same mount re-reads the curve at animation setup', async () => {
    const app = await open(EASING_FIXTURE, { clock: {} })
    // The baseline curve the top-app-bar transition projects.
    expect(app.texts()).toContain('bezier cubic-bezier(0, 0, 0, 1)')

    // Run the REAL native timing transition with the provided curve.
    await app.press('id:fx-ease-run')
    await app.clock!.runFor(320)
    await app.waitUntil(() => !app.texts().includes('sample running'))
    const fast = app.texts().find(text => text.startsWith('sample '))!

    // Change the patch on the SAME mounted provider, then run again: the
    // helper is read at animation setup, so the second run uses the new curve.
    await app.press('id:fx-ease-slow')
    await app.waitUntil(() =>
      app.texts().includes('bezier cubic-bezier(0.3, 0, 1, 1)'),
    )
    await app.press('id:fx-ease-run')
    await app.clock!.runFor(320)
    await app.waitUntil(() => !app.texts().includes('sample running'))
    const slow = app.texts().find(text => text.startsWith('sample '))!

    expect(slow).not.toBe(fast)
    // cubic-bezier(0,0,0,1) is ahead of cubic-bezier(0.3,0,1,1) at 25%.
    expect(Number(fast.split(' ')[1])).toBeGreaterThan(Number(slow.split(' ')[1]))
  })
})

test('readers follow the provided theme: corners and overlay timing', () => {
  const md = themeOf(createThemeSource({
    reference: materialRef,
    system: extendSys(lightSys, {
      shape: {
        corner: { medium: 15 },
      },
      motion: {
        duration: { medium4: 640, short4: 120 },
      },
    }),
  }))
  const base = themeOf(BASE)
  expect(cornerRadiusFrom(base, 'medium', 40)).toBe(12)
  expect(cornerRadiusFrom(md, 'medium', 40)).toBe(15)
  expect(cornerRadiusFrom(md, 'full', 40)).toBe(20)
  expect(enterOverlayFrom(base)).toEqual({
    duration: 400,
    easing: [0.05, 0.7, 0.1, 1],
  })
  expect(enterOverlayFrom(md).duration).toBe(640)
  expect(exitOverlayFrom(md)).toEqual({
    duration: 120,
    easing: [0.3, 0, 0.8, 0.15],
  })
  expect(enterTransientFrom(md).duration).toBe(150)
})

test('readers follow the provided theme: `full` and `none` are corner rows a theme can pin', () => {
  // `Shapes.kt` takes `full` and `none` as theme arguments next to the seven
  // sized corners. `none` is the 0dp corner among the nine numeric rows;
  // `full` has no number in the baseline (`null` = container-relative).
  const base = themeOf(BASE)
  expect(base.sys.shape.corner.full()).toBeNull()
  expect(base.sys.shape.corner.none()).toBe(0)
  expect(cornerRadiusFrom(base, 'full', 40)).toBe(20)
  expect(cornerRadiusFrom(base, 'none', 40)).toBe(0)

  const pinned = themeOf(createThemeSource({
    reference: materialRef,
    system: extendSys(lightSys, {
      shape: {
        corner: { full: 999, none: 6 },
      },
    }),
  }))
  // A pinned `full` is the radius for EVERY full corner, whatever the
  // container: the container side no longer takes part.
  expect(pinned.sys.shape.corner.full()).toBe(999)
  expect(cornerRadiusFrom(pinned, 'full', 40)).toBe(999)
  expect(cornerRadiusFrom(pinned, 'full', 1000)).toBe(999)
  expect(cornerRadiusFrom(pinned, 'none', 40)).toBe(6)
  expect(tokenPath(pinned.sys.shape.corner.full)).toBe('sys.shape.corner.full')
  // The nine numeric rows are untouched by the two pins.
  expect(cornerRadiusFrom(pinned, 'medium', 40)).toBe(12)
  expect(cornerRadiusFrom(pinned, 'extraExtraLarge', 40)).toBe(48)
  // The static data read answers the SHIPPED baseline only: `full` stays
  // container-relative there whatever a theme pins.
  expect(cornerRadius('full', 40)).toBe(20)
})

test('the baseline corner group carries the nine numeric corners and `full`', () => {
  const corners = themeOf(BASE).sys.shape.corner()
  expect(Object.keys(corners)).toEqual([
    ...Object.keys(SYS_CORNER),
    'full',
  ])
  expect(corners).toEqual({ ...SYS_CORNER, full: null })
})
