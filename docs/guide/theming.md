---
layout: doc
title: Theming & Tokens
description: Reactive md.* tokens, baseline and contrast layers, dynamic color schemes, partial overrides, and typed component tokens.
---

## How tokens work

Tokens are addressed by their final path in three namespaces:

| Namespace | Layer | Examples |
| --- | --- | --- |
| `md.ref` | Reference | `md.ref.palette.primary40()` |
| `md.sys` | System | `md.sys.color.primary()`, `md.sys.typescale.bodyLarge()`, `md.sys.shape.corner.large()` |
| `md.comp` | Component | `md.comp.button.filled.container.color()` |

Every token is a lazy node: property access extends the path and does not read a value, while calling the node reads it. `md.sys.color.primary` is a live reference that can be stored or passed; `md.sys.color.primary()` is the color `#rrggbb` value.

Read nodes where the value is used — in a JSX expression, a `computed()`, an event handler, or an animation setup. nsh re-evaluates JSX expressions, not component bodies, so calling a token in a body constant freezes the value at mount.

`useMaterialTheme()` returns the `md.ref` + `md.sys` facade of the nearest `MaterialThemeProvider`. It throws outside every provider:

```tsx
import { Text, View } from 'nsh'
import { useMaterialTheme } from 'nsh-material'

function Surface() {
  const md = useMaterialTheme()

  return (
    <View style={{
      backgroundColor: md.sys.color.surface()
    }}
    >
      <Text style={{
        color: md.sys.color.onSurface()
      }}
      >Hello
      </Text>
    </View>
  )
}
```

`MaterialThemeProvider` takes complete layers and never merges with an enclosing provider:

| Prop | Type | Purpose |
| --- | --- | --- |
| `reference` | `RefDefinition` | Complete `md.ref` layer, e.g. `materialRef`. |
| `system` | `SysDefinition` | Complete `md.sys` layer, e.g. `lightSys` or `darkSys`. |
| `components` | `ComponentOverrideTree \| null` | Optional component-token overrides. |

The provider mirrors its props into signals, so changing `system` re-resolves every token read below it.

## Baseline layers and contrast

The library ships the baseline design data as complete layers:

| Export | Layer | Appearance / contrast |
| --- | --- | --- |
| `materialRef` | Reference | Baseline tonal ladders and typeface slots. |
| `lightSys` | System | Light, default contrast. |
| `darkSys` | System | Dark, default contrast. |
| `lightMediumContrastSys` | System | Light, medium contrast. |
| `lightHighContrastSys` | System | Light, high contrast. |
| `darkMediumContrastSys` | System | Dark, medium contrast. |
| `darkHighContrastSys` | System | Dark, high contrast. |

All system layers share the same typescale, measurement, shape, elevation, state, and motion values; contrast and appearance change the color roles. Pick the layer in the app and pass it to the provider:

```tsx
import { colorScheme } from 'nsh'
import { darkSys, lightSys, materialRef, MaterialThemeProvider } from 'nsh-material'

function App() {
  return (
    <MaterialThemeProvider
      reference={materialRef}
      system={colorScheme() === 'dark'
        ? darkSys
        : lightSys}
    >
      <Content />
    </MaterialThemeProvider>
  )
}
```

Swap any of the `light*`/`dark*` contrast layers into the same prop to offer medium or high contrast.

## Dynamic color

Dynamic schemes are generated at runtime with the Material Color Utilities HCT/CAM16 algorithm (ported in `src/color/`). All 35 system color roles are resolved for both light and dark appearances, together with the reference tonal ladders.

```tsx
import { colorScheme, computed, signal } from 'nsh'
import {
  createColorScheme,
  MaterialThemeProvider,
  schemeTheme,
} from 'nsh-material'

function App() {
  const seed = signal('#006874')
  const scheme = computed(() => createColorScheme(seed(), {
    variant: 'expressive',
    contrast: 0,
  }))

  return (
    <MaterialThemeProvider
      reference={schemeTheme(scheme(), colorScheme() === 'dark'
        ? 'dark'
        : 'light').reference}
      system={schemeTheme(scheme(), colorScheme() === 'dark'
        ? 'dark'
        : 'light').system}
    >
      <Content />
    </MaterialThemeProvider>
  )
}
```

`createColorScheme(source, options)`:

- `source` accepts `#rgb`, `#rrggbb`, or `#aarrggbb`.
- `variant` selects one of the official variants: `tonalSpot` (default), `content`, `expressive`, `fidelity`, `vibrant`, `neutral`, `monochrome`, `rainbow`, or `fruitSalad`.
- `contrast` is the official contrast level, clamped to `-1..1` (default `0`).

The returned `ColorScheme` carries `source`, `variant`, `contrast`, the `light` and `dark` role maps, and the flat `ref` ladder. `schemeTheme(scheme, appearance)` wraps a scheme for `'light'` or `'dark'` as `{ reference, system }` layers; pass `.reference` and `.system` as two separate prop expressions so each expression stays tracked.

Related helpers:

| API | Purpose |
| --- | --- |
| `schemeRole(scheme, name, dark)` | Reads one role from a scheme for the requested appearance. |
| `sourceColorFromPixels(pixels, options)` | Extracts a dominant source color from raw pixel buffers (`options.format: 'rgba' \| 'rgb'`, plus `maxColors`, `desired`, and `filter`). Returns `string \| undefined`. |

```tsx
import { createColorScheme, sourceColorFromPixels } from 'nsh-material'

const source = sourceColorFromPixels(pixels, { format: 'rgba' })
const scheme = createColorScheme(source ?? '#006874', { variant: 'tonalSpot' })
```

nsh exposes no system wallpaper or platform dynamic-color API, so the source comes from the app: a user-chosen color, a stored seed, or pixels the app already has.

## Partial overrides

A subtree that changes part of the theme reads the enclosing layers with `useMaterialThemeSource()` and extends them. The provider does not merge automatically; pass the complete extended layers:

```tsx
import type { JSX } from 'nsh'
import { extendSys, MaterialThemeProvider, useMaterialThemeSource } from 'nsh-material'

function Danger(props: { children?: JSX.Element }) {
  const parent = useMaterialThemeSource()

  return (
    <MaterialThemeProvider
      reference={parent.reference()}
      system={extendSys(parent.system(), {
        color: { primary: '#b3261e' }
      })}
      components={parent.components()}
    >
      {props.children}
    </MaterialThemeProvider>
  )
}
```

The merge helpers are:

| Helper | Extends |
| --- | --- |
| `extendRef(base, patch)` | Reference layer (`md.ref`). |
| `extendSys(base, patch)` | System layer (`md.sys`). |
| `extendComponents(base, patch)` | Component-token overrides. |

Groups merge field by field; scalars, arrays, references, and `derive(...)` values replace the base value whole. A patch leaf may use any definition form, including a live reference such as `(md) => md.ref.palette.error40`.

## Typed component token overrides {#component-tokens}

Components declare their own token defaults with `useCompTokens<Contract>(name, defaults)`. The first argument is the component-token namespace (`'button'`, `'card'`, …) and is also the override address under `md.comp.<name>.*`. Defaults can be literals, references returning a token node, or `derive(md => ...)` computations.

An app registers the component namespaces it wants exposed as typed `md.comp.*` paths and checked overrides with `defineMaterialTheme`:

```tsx
import {
  Button,
  BUTTON_TOKENS,
  createColorScheme,
  defineMaterialTheme,
  schemeTheme,
} from 'nsh-material'

const app = defineMaterialTheme({
  comp: { button: BUTTON_TOKENS },
})

const theme = schemeTheme(createColorScheme('#006874'), 'light')

function Root() {
  return (
    <app.Provider
      reference={theme.reference}
      system={theme.system}
      components={{
        button: {
          filled: {
            labelText: { color: '#B00020' },
          },
        },
      }}
    >
      <Button label="Save" />
    </app.Provider>
  )
}

function Toolbar() {
  const md = app.useTheme()

  return (
    <Button
      label="Save"
      // Typed: button is registered on this app theme.
      style={{
        color: md.comp.button.filled.labelText.color()
      }}
    />
  )
}
```

Key rules:

- Registration is a type and override concern, not a rendering requirement: an unregistered component still renders with its own defaults, but only registered namespaces appear on `app.useTheme().comp` and accept typed overrides.
- `app.Provider` accepts only registered components and only keys/values declared by their defaults; a wrong key or value type is a compile error.
- A custom component reads its tokens with `useCompTokens<MyContract>('myWidget', MY_WIDGET_DEFAULTS)` and provides the same defaults object to `defineMaterialTheme({ comp: { myWidget: MY_WIDGET_DEFAULTS } })` to become overridable.
- Override nested partials field by field; a native animation node value is replaced whole.

## Reading type, shape, spacing, elevation, and motion

Theme-aware readers take the theme facade and read its nodes when called:

| Reader | Result |
| --- | --- |
| `typeStyleFrom(md, role, set?)` | `TextStyle` for a typescale role; `set` is `'baseline'` (default) or `'emphasized'`. |
| `cornerRadiusFrom(md, corner, containerMinSide)` | Corner radius in pt; `'full'` resolves the container-relative corner unless the theme pins `md.sys.shape.corner.full` to a number. |
| `spacingFrom(md, name)` | Spacing token in pt from `md.sys.measurement.<name>`. |
| `springFrom(md, name, scheme?)` | `SpringSpec` from `md.sys.motion.spring.<speed>.<kind>` (`'expressive'` default or `'standard'`). |
| `springConfigFrom(md, name, scheme?, mass?)` | nsh spring config `{ stiffness, damping, mass }`. |
| `bezierFrom(md, path)` / `easingFrom(md, path)` | CSS `cubic-bezier()` string / nsh `Easing` tuple. |
| `durationFrom(md, name)` | Motion duration in ms. |
| `stateLayerOpacityFrom(md, state)` / `disabledOpacityFrom(md)` | State-layer and shared disabled opacities. |

```tsx
import { Text, View } from 'nsh'
import { cornerRadiusFrom, spacingFrom, typeStyleFrom, useMaterialTheme } from 'nsh-material'

function Heading() {
  const md = useMaterialTheme()

  return (
    <View
      style={{
        padding: spacingFrom(md, 'space100'),
        borderRadius: cornerRadiusFrom(md, 'medium', 0),
        boxShadow: md.sys.elevation.level1().boxShadow ?? undefined,
      }}
    >
      <Text
        style={{
          ...typeStyleFrom(md, 'headlineSmall', 'emphasized'),
          color: md.sys.color.onSurface(),
        }}
      >
        Settings
      </Text>
    </View>
  )
}
```

The baseline static readers in `foundation/theme/static` — `typeStyle`, `elevationStyle`, `cornerRadius`, `spacing`, `spring`, `springConfig`, `bezier`, `duration`, `STATE_LAYER_OPACITY`, `DISABLED_OPACITY`, and `SPACING_TOKENS` — answer the shipped baseline data for code outside a theme scope (module-level data, docs, tests). They do not follow a provided theme; use the `*From(md, …)` readers and `md.*` nodes inside components.

### Variable font axes

Each `md.sys.typescale.<role>` row and `md.sys.typescale.emphasized.<role>` row carries `fontVariationSettings` (`string | null`, `null` by default). `typeStyleFrom` forwards it to the returned `TextStyle` when non-null, and `textStyleFromColumns` inherits the base style's value unless a component row overrides or clears that channel with `null`. Set the CSS-style axis string on the system layer with `extendSys`:

```tsx
import { Text } from 'nsh'
import {
  extendSys,
  lightSys,
  materialRef,
  MaterialThemeProvider,
  typeStyleFrom,
  useMaterialTheme,
} from 'nsh-material'

const system = extendSys(lightSys, {
  typescale: {
    bodyLarge: { fontVariationSettings: '\'GRAD\' 0, \'opsz\' 16, \'ROND\' 100' },
    emphasized: {
      bodyLarge: { fontVariationSettings: '\'GRAD\' 200, \'opsz\' 24, \'ROND\' 100' },
    },
  },
})

function App() {
  return (
    <MaterialThemeProvider reference={materialRef} system={system}>
      <Paragraph />
    </MaterialThemeProvider>
  )
}

function Paragraph() {
  const md = useMaterialTheme()

  return <Text style={typeStyleFrom(md, 'bodyLarge')}>Body text</Text>
}
```
