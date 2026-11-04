# @teages/native-shell-material

Material 3 Expressive components for [nsh](https://nsh.run) apps: 43 component
families, the full `md.sys` / `md.ref` / `md.comp` token chain, the shipped
baseline theme, a dynamic-color scheme generator and the M3 motion presets — in
TSX.

The package is **TSX source with no build step**. `nsh` compiles the TSX itself,
so what you install is what this repository reviews: no compiled copy of the
API, no `.d.ts` that can drift, and an nsh upgrade that surfaces as a type error
in your app instead of a runtime surprise.

## Install

```sh
pnpm add @teages/native-shell-material
```

nsh needs no `node_modules` of its own: the package is resolved by the nsh
bundler, and TypeScript resolves it through your app's generated
`.nsh/types`. Any app created by `nsh init` already has the `tsconfig.json` that
does this.

Requires the **nsh CLI 0.3** line (this repository vendors nsh v0.3.0).

## Use

```tsx
import { Button, Card, darkSys, lightSys, materialRef, MaterialThemeProvider } from '@teages/native-shell-material'
import { colorScheme, mount, Text } from 'nsh'

function App() {
  return (
    <MaterialThemeProvider
      reference={materialRef}
      system={colorScheme() === 'dark'
        ? darkSys
        : lightSys}
    >
      <Card>
        <Text>Hello</Text>
        <Button label="Save" />
      </Card>
    </MaterialThemeProvider>
  )
}

mount(App)
```

Components read the theme they are rendered under, so wrap them once at the app
root. `md.sys.color.*` / `md.sys.type.*` / `md.comp.*` are callable token nodes:

```tsx
function Title() {
  const md = useMaterialTheme()
  return (
    <Text style={{
      ...md.sys.type.bodyLarge(),
      color: md.sys.color.onSurface()
    }}
    >Hello
    </Text>
  )
}
```

Re-seed the scheme with `createColorScheme` (from a source color or
`sourceColorFromPixels`) and pass the result to `MaterialThemeProvider`, or
override individual leaves with `extendSys(lightSys, { shape: { corner: { medium: 16 } } })`.

## What it brings into your app

* **No runtime dependencies.** `nsh` and `nsh/base` come from the runtime, and
  nothing else is imported.
* **No assets.** Icons are drawn procedurally on `Canvas`, so no fonts or
  images are duplicated into your bundle.
* **No capabilities.** The library never touches the network, the clipboard or
  storage, so your `nsh.json` needs no `capabilities` entry for it.
* **Tree-shakeable.** `sideEffects: false` — nothing in `src/` runs at import
  time — so a themed Button app bundles ~69 KB of JS rather than ~208 KB
  (measured with `nsh package … --target web`; the same probe builds ~208 KB
  when the flag is `true`).

Full documentation — token architecture, every component's props, accessibility
notes and the known limitations — is in [`src/CONVENTIONS.md`](./src/CONVENTIONS.md)
and the repository README.

## Notes

* The vendored Material color utilities under `src/color/` keep their own
  license (`src/color/LICENSE`).
* Versioning is additive: props and exports gain optional members, types
  widen, and a rename keeps the old name as a `@deprecated` alias.
