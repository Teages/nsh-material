Dynamic color derives a scheme from a source color instead of shipping fixed role values. `nsh-material` exposes two paths: extract a source color from content pixels with `sourceColorFromPixels`, or start from a color a person chooses with `createColorScheme`.

## Usage

Generate a scheme from the chosen source and wrap a subtree with the resulting provider layers.

```tsx
import type { JSX } from 'nsh'
import {
  createColorScheme,
  MaterialThemeProvider,
  schemeTheme,
  sourceColorFromPixels,
} from 'nsh-material'

function themeFromContent(pixels: Uint8ClampedArray, appearance: 'light' | 'dark') {
  const source = sourceColorFromPixels(pixels, { format: 'rgba' })
  if (source === undefined)
    return null
  const scheme = createColorScheme(source, { variant: 'tonalSpot' })
  return schemeTheme(scheme, appearance)
}

function ContentTheme(props: { pixels: Uint8ClampedArray, children?: JSX.Element }) {
  const layers = themeFromContent(props.pixels, 'light')
  if (layers === null)
    return null
  return (
    <MaterialThemeProvider reference={layers.reference} system={layers.system}>
      {props.children}
    </MaterialThemeProvider>
  )
}

const userScheme = createColorScheme('#006874', {
  variant: 'expressive',
  contrast: 0,
})
```

## Content-based and user-generated sources

`sourceColorFromPixels(pixels, options)` runs the Material extraction path: Celebi quantization followed by Score ranking. The caller declares the buffer layout with `options.format`:

- `'rgba'` (default): 4 channels per pixel, length divisible by 4; pixels with alpha below 255 are skipped.
- `'rgb'`: 3 channels per pixel, length divisible by 3; every pixel is opaque.

`maxColors` (default 128), `desired` (default 4), and `filter` (default true) tune quantization and scoring. The function returns a `#rrggbb` source string, or `undefined` for an empty buffer or a fully transparent one.

`createColorScheme(source, options)` accepts `#rgb`, `#rrggbb`, or `#aarrggbb`; `sourceColorFromPixels` and user-chosen colors feed the same generator. `variant` selects one of `tonalSpot` (default), `content`, `expressive`, `fidelity`, `vibrant`, `neutral`, `monochrome`, `rainbow`, or `fruitSalad`, and `contrast` is clamped to `-1..1`. `schemeRole(scheme, role, dark)` reads one role from a scheme for an appearance. nsh exposes no system wallpaper or platform dynamic-color API, so the user-generated path takes its source from the app: a chosen color, a stored seed, or pixels the app already has. See [Theming & Tokens](/guide/theming).
