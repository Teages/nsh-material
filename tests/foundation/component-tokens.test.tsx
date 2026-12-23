/**
 * Component tokens (md.comp.*) end to end on Button.
 *
 * The chain under test: a component DEFINES its tokens (defaults in the three
 * forms — literal, reference, derivation), an app REGISTERS it to get
 * `md.comp.button.*` in its type, a theme OVERRIDES one leaf, and the component
 * paints exactly what the app reads.
 *
 * EVIDENCE BOUNDARY: `app.spanStyle` reads TEXT spans, so a Button's color is
 * asserted through its label span (its content color). Container fills are
 * asserted through the token API's own reads — the same resolver the renderer
 * runs — and the pixel check stays with the visual matrix.
 *
 * NOTE: the token values are only resolvable inside a mounted app (no scope
 * answers at module scope), so every value assertion goes through the fixture,
 * and the expected values come from src/foundation/theme/tokens/color.ts.
 */

import type { TextStyle } from 'nsh'
import type {
  ButtonTokenContract,
  CardVariantTokenContract,
  ComponentDefaults,
} from '../../src'

import { describe, expect, open, test } from 'nsh/test'

import { BUTTON_TOKENS, CARD_TOKENS, createColorScheme, createThemeSource, defineMaterialTheme, lightSys, materialRef } from '../../src'
import { withAlpha } from '../../src/foundation/style'
import { BASELINE_COLOR } from '../../src/foundation/theme/baseline'
import { componentTokenTree, textStyleFromColumns } from '../../src/foundation/token/component-tokens'
import { tokenPath } from '../../src/foundation/token/material-theme'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

const FIXTURE = '../fixtures/component-tokens.tsx'
const CARD_FIXTURE = '../fixtures/component-tokens-card.tsx'

/**
 * The same registration the card fixture uses, for the TYPE-level assertion
 * below (defineMaterialTheme is pure configuration — no rendering involved).
 */
// eslint-disable-next-line unused-imports/no-unused-vars -- used only in the type-level assertion below
const app = defineMaterialTheme<{
  button: ButtonTokenContract
  filledCard: CardVariantTokenContract
  elevatedCard: CardVariantTokenContract
  outlinedCard: CardVariantTokenContract
}>({
  comp: {
    button: BUTTON_TOKENS,
    filledCard: CARD_TOKENS.filled as ComponentDefaults<CardVariantTokenContract>,
    elevatedCard: CARD_TOKENS.elevated as ComponentDefaults<CardVariantTokenContract>,
    outlinedCard: CARD_TOKENS.outlined as ComponentDefaults<CardVariantTokenContract>,
  },
})
const INNER = createColorScheme('#ff0000')
const OUTER = createColorScheme('#6750a4')

/** A baseline-scheme role as spanStyle reports it. */
function raw(name: keyof typeof BASELINE_COLOR.light): string {
  return BASELINE_COLOR.light[name].toLowerCase()
}
const base = (name: keyof typeof BASELINE_COLOR.light): string => `${raw(name)}ff`

describe('component tokens: definitions', () => {
  test('every leaf carries its final long path (it is the override key)', () => {
    // Paths are data, so they are readable without a mounted app.
    const paths: string[] = []
    const walk = (group: Record<string, unknown>, prefix: string[]) => {
      for (const key of Object.keys(group)) {
        const value = group[key]
        if (value !== null && typeof value === 'object' && !('derive' in value)) {
          walk(value as Record<string, unknown>, [...prefix, key])
        }
        else {
          paths.push(prefix.concat(key).join('.'))
        }
      }
    }
    walk(BUTTON_TOKENS as Record<string, unknown>, ['comp', 'button'])
    expect(paths).toContain('comp.button.filled.container.color')
    expect(paths).toContain('comp.button.filled.hovered.stateLayer.opacity')
    expect(paths).toContain('comp.button.outlined.selected.outline.color')
    expect(paths).toContain('comp.button.filled.focus.indicator.outline.offset')
    expect(paths).toContain('comp.button.medium.container.height')
    // 5 variants × (base 5 + 3 interactions × 5 + disabled 8 + 2 toggle sets
    // × 28 + the toggle switch + the focus ring's 3) + 5 size rows × 14 — the
    // spec row shape the resolver and the type both rely on.
    expect(paths.length).toBe(5 * (5 + 15 + 8 + 28 + 28 + 1 + 3) + 5 * 14)
  })

  test('a definition is a tree of accessors, not of values', () => {
    const tree = componentTokenTree(BUTTON_TOKENS, BASE, 'button')
    expect(typeof tree.filled.container).toBe('function')
    expect(tokenPath(tree.filled.container)).toBe('comp.button.filled.container')
  })
})

describe('component tokens: multi-component registration', () => {
  test('each registered component reads its own namespace', async () => {
    const app = await open(CARD_FIXTURE, { clock: {} })
    // filledCard.container.color = sys.color.surfaceContainerHighest, read
    // through the app's md.comp.filledCard.* — the same resolver the card
    // paints with.
    expect(app.texts()).toContain(`base token ${OUTER.light.surfaceContainerHighest}`)
    expect(app.texts()).toContain(`base container ${OUTER.light.surfaceContainerHighest}`)
  })

  test('a native node outline override reaches the Card by identity', async () => {
    const app = await open(CARD_FIXTURE, { clock: {} })
    // The ENABLED outline is the card's animated leaf: the default is a
    // system reference, the app override is the node itself.
    expect(app.texts()).toContain('base native false/false')
    expect(app.texts()).toContain('ov native true/true')
  })

  test('an override stays inside the component it names', async () => {
    const app = await open(CARD_FIXTURE, { clock: {} })
    const tokens = app.texts().filter(t => t.includes(' token '))
    expect(tokens).toEqual([
      `base token ${OUTER.light.surfaceContainerHighest}`,
      'ov token #00ff00',
    ])
    // The button's own leaves did not move with the card override.
    expect(app.spanStyle('id:fx-button >> text:button').color).toBe(
      `${OUTER.light.onPrimary}ff`,
    )
  })

  test('only the registered components exist in the theme\'s TYPE', () => {
    // Compile-time only (never executed): the annotation is checked by
    // `nsh check`, and an unregistered namespace must not typecheck. If the
    // expect-error ever stops erroring, `nsh check` reports an unused
    // directive — a real signal, not a silent pass.
    type Theme = ReturnType<typeof app.useTheme>
    const typeOnly = (theme: Theme) => {
      theme.comp.filledCard.container.color()
      // @ts-expect-error slider is not registered in this app's theme
      // eslint-disable-next-line ts/no-unused-expressions -- type-level assertion
      theme.comp.slider.item.active.icon
    }
    expect(typeof typeOnly).toBe('function')
  })
})

describe('component tokens: the app\'s override object is checked', () => {
  test('only registered components and their contract\'s fields typecheck', () => {
    // Compile-time only (never executed); `nsh check` enforces it, and an
    // expect-error that stops erroring reports an unused directive.
    type ProviderProps = Parameters<typeof app.Provider>[0]
    const layers = { reference: materialRef, system: lightSys }
    const ok: ProviderProps = {
      ...layers,
      components: {
        button: {
          filled: {
            labelText: { color: '#00ff00' },
          },
        },
      },
    }
    const unregistered: ProviderProps = {
      ...layers,
      components: {
        // @ts-expect-error slider is not registered in this app's theme
        slider: {},
      },
    }
    const badKey: ProviderProps = {
      ...layers,
      components: {
        button: {
          // @ts-expect-error `nope` is not a token of the button contract
          filled: { nope: 1 },
        },
      },
    }
    expect([ok, unregistered, badKey].length).toBe(3)
  })

  test('a namespace with a DOTTED name is overridden by SEGMENTS, not by the flat key', () => {
    // Compile-time only (never executed). A family's token NAME can itself be a
    // nested hub namespace — the side sheet's is "sheet.side"
    // (md.comp.sheet.side.*) — and the scope resolves overrides by walking the
    // object PATH, so the typed surface must nest too. Typing the flat key
    // (`{ "sheet.side": … }`) let a well-typed assignment paint nothing.
    // eslint-disable-next-line unused-imports/no-unused-vars -- used only in the type-level assertion below
    const dotted = defineMaterialTheme<{ 'sheet.side': ButtonTokenContract }>({
      comp: { 'sheet.side': BUTTON_TOKENS },
    })
    type DottedProps = Parameters<typeof dotted.Provider>[0]
    const layers = { reference: materialRef, system: lightSys }
    const nested: DottedProps = {
      ...layers,
      components: {
        sheet: {
          side: {
            filled: {
              labelText: { color: '#00ff00' },
            },
          },
        },
      },
    }
    const flat: DottedProps = {
      ...layers,
      // @ts-expect-error the flat key is not an override address
      components: { 'sheet.side': {} },
    }
    const badSegment: DottedProps = {
      ...layers,
      components: {
        // @ts-expect-error a wrong segment is rejected at any depth
        sheet: { wrong: {} },
      },
    }
    expect([nested, flat, badSegment].length).toBe(3)
  })
})

describe('component tokens: an explicit contract', () => {
  test('keeps the platform value types while the defaults use all three forms', async () => {
    const app = await open(FIXTURE, { clock: {} })
    // literal `paddingX`/`title`, a reference `accent`, a derivation `muted`.
    // The reference hands through the role's own value (6-digit hex, as the
    // design data spells it); the derivation is the 8-digit alpha form.
    expect(app.texts()).toContain(
      `status ${raw('primary')} ${withAlpha(raw('onSurface'), 0.38)} 500 8`,
    )
  })
})

describe('component tokens: defaults resolve to the system roles', () => {
  test('an UNREGISTERED component still renders its own defaults', async () => {
    const app = await open(FIXTURE, { clock: {} })
    // Under the plain MaterialThemeProvider (no app theme), the Button's
    // content still comes from its definition, resolved in that scope.
    expect(app.spanStyle('id:fx-unreg-button >> text:unreg button').color).toBe(
      `${INNER.light.onPrimary}ff`,
    )
  })

  test('the app reads exactly what the component paints', async () => {
    const app = await open(FIXTURE, { clock: {} })
    expect(app.spanStyle('id:fx-base-button >> text:base button').color).toBe(
      base('onPrimary'),
    )
    // The app's own read of the same token.
    expect(app.texts()).toContain(`base content ${raw('onPrimary')}`)
    expect(app.texts()).toContain('base path comp.button.filled.container.color')
  })

  test('a ONE-leaf override wins, and its whole subtree inherits it', async () => {
    const app = await open(FIXTURE, { clock: {} })
    expect(app.spanStyle('id:fx-ov-button >> text:ov button').color).toBe('#00ff00ff')
    // The app's read agrees with the paint — the point of the whole design.
    expect(app.texts()).toContain('ov content #00ff00')
    // A provider with nothing of its own inherits the assignment.
    expect(app.spanStyle('id:fx-inherit-button >> text:inherit button').color).toBe('#00ff00ff')
    expect(app.texts()).toContain('inherit content #00ff00')
  })

  test('a default REFERENCE follows the scope it is read in', async () => {
    const app = await open(FIXTURE, { clock: {} })
    // The filled content token is `sys.color.onPrimary` BY REFERENCE, so
    // overriding the system role moves the component without touching
    // md.comp at all.
    expect(app.spanStyle('id:fx-sys-button >> text:sys button').color).toBe('#00ff00ff')
    expect(app.texts()).toContain('sys content #00ff00')
  })

  test('disabled and interaction rows follow the spec\'s separate leaves', () => {
    const tree = componentTokenTree(BUTTON_TOKENS, BASE, 'button')
    // filled disabled: on-surface with 0.10 / 0.38 as their OWN opacity tokens.
    expect(tree.filled.disabled.container.color()).toBe(raw('onSurface'))
    expect(tree.filled.disabled.container.opacity()).toBe(0.1)
    expect(tree.filled.disabled.labelText.opacity()).toBe(0.38)
    expect(tree.filled.disabled.icon.opacity()).toBe(0.38)
    // The outlined disabled rows fill on-surface like every other variant's and
    // keep the border; only the SELECTED toggle drops it.
    expect(tree.outlined.disabled.container.color()).toBe(raw('onSurface'))
    expect(tree.outlined.disabled.outline.color()).toBe(raw('outlineVariant'))
    expect(tree.outlined.unselected.disabled.container.color()).toBe(raw('onSurface'))
    expect(tree.outlined.selected.disabled.container.color()).toBe(raw('onSurface'))
    expect(tree.outlined.selected.disabled.outline.color()).toBeNull()
    // Interaction opacities are md.sys.state.<state>.stateLayerOpacity tokens,
    // not a renderer constant.
    expect(tree.filled.hovered.stateLayer.opacity()).toBe(0.08)
    expect(tree.filled.focused.stateLayer.opacity()).toBe(0.1)
    expect(tree.filled.pressed.stateLayer.opacity()).toBe(0.1)
    expect(tree.filled.hovered.stateLayer.color()).toBe(raw('onPrimary'))
    // The label and icon colors are separate leaves (the spec's split).
    expect(tree.filled.labelText.color()).toBe(raw('onPrimary'))
    expect(tree.filled.icon.color()).toBe(raw('onPrimary'))
  })

  test('the disabled rows compose their color + opacity tokens', async () => {
    const app = await open(FIXTURE, { clock: {} })
    const disabled = withAlpha(raw('onSurface'), 0.38)
    expect(app.spanStyle('id:fx-disabled-button >> text:disabled button').color).toBe(disabled)
    expect(app.texts()).toContain(`disabled content ${disabled}`)
  })

  test('literals stay literal: null containers and the outline token', async () => {
    const app = await open(FIXTURE, { clock: {} })
    expect(app.texts()).toContain('outlined container null')
    // (These probes sit inside the #6750a4 provider, so the system role is the
    // generated scheme's value, not the transcribed the baseline data one.)
    expect(app.texts()).toContain(`outlined outline ${OUTER.light.outlineVariant}`)
    // The outlined button's content (its label) is still a reference.
    expect(app.spanStyle('id:fx-outlined-button >> text:outlined').color).toBe(
      `${OUTER.light.onSurfaceVariant}ff`,
    )
  })

  test('the per-variant toggle rows follow the hub color table', async () => {
    const app = await open(FIXTURE, { clock: {} })
    // selected: filled/elevated fill primary, tonal secondary, outlined
    // inverse-surface (and the border drops); the selected outlined toggle keeps
    // its own disabled container (on-surface @0.10) instead of going transparent.
    expect(app.texts()).toContain(
      `selected ${[
        OUTER.light.primary,
        OUTER.light.secondary,
        OUTER.light.primary,
        OUTER.light.inverseSurface,
      ].join('|')} outlinedSelectedOutline null outlinedSelectedDisabled ${withAlpha(
        OUTER.light.onSurface,
        0.1,
      )}`,
    )
  })

  test('the toggle rows are the data\'s toggle rows, and text has no toggle', async () => {
    const app = await open(FIXTURE, { clock: {} })
    // Inside the #6750a4 provider: primary = the generated scheme's role.
    expect(app.texts()).toContain(`toggle container ${OUTER.light.primary}`)
    expect(app.texts()).toContain(`toggle rest ${OUTER.light.surfaceContainer}`)
    // A toggle-filled button rests surface-container, not primary, and the hub
    // has no toggle text button — the data's own switch carries that.
    expect(app.texts()).toContain('toggle on filled true text false')
  })
})

test('typography aggregate: textStyleFromColumns composes the five hub columns over the base style', () => {
  // The hub's `type` TYPOGRAPHY row is defined AS its columns; the helper is
  // what the Badge/Snackbar definitions use, so this pins the composition
  // (including the null-font fallback) independently of a mounted component.
  const base: TextStyle = {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: 500,
    letterSpacing: 0.5,
  }
  const columns = {
    font: () => null,
    lineHeight: () => 24,
    size: () => 19,
    tracking: () => 1.5,
    weight: () => 700 as const,
  }
  expect(textStyleFromColumns(base, columns)).toEqual({
    fontSize: 19,
    lineHeight: 24,
    fontWeight: 700,
    letterSpacing: 1.5,
  })
  // A font-family column (absent from this repo's typescale rows) is applied when a
  // theme supplies it.
  expect(
    textStyleFromColumns(base, {
      ...columns,
      font: () => 'Fixture Sans',
    }).fontFamily,
  ).toBe('Fixture Sans')
  // The base style's fontVariationSettings is inherited when the columns omit
  // the channel, overridden by a column, and cleared by an explicit null.
  const withVariation: TextStyle = {
    ...base,
    fontVariationSettings: '\'GRAD\' 0, \'opsz\' 16',
  }
  expect(textStyleFromColumns(withVariation, columns).fontVariationSettings).toBe(
    '\'GRAD\' 0, \'opsz\' 16',
  )
  expect(
    textStyleFromColumns(withVariation, {
      ...columns,
      fontVariationSettings: () => '\'GRAD\' 200, \'opsz\' 24',
    }).fontVariationSettings,
  ).toBe('\'GRAD\' 200, \'opsz\' 24')
  const cleared = textStyleFromColumns(withVariation, {
    ...columns,
    fontVariationSettings: () => null,
  })
  expect(cleared.fontVariationSettings).toBe(undefined)
  expect('fontVariationSettings' in cleared).toBe(false)
})
