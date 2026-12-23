A custom brand color replaces the baseline source color for one scope. Pass the brand's hex value to `createColorScheme` and wrap the subtree with a `MaterialThemeProvider` fed by `schemeTheme`; the generated scheme's 35 roles drive the components and swatches inside that scope, while the surrounding app keeps its own theme.

## Usage

```tsx
import type { JSX } from 'nsh'
import type { ColorSchemeVariant } from 'nsh-material'
import {
  createColorScheme,
  MaterialThemeProvider,
  schemeTheme,
} from 'nsh-material'

function BrandScope(props: {
  source: string
  variant?: ColorSchemeVariant
  contrast?: number
  appearance?: 'light' | 'dark'
  children?: JSX.Element
}) {
  const scheme = createColorScheme(props.source, {
    variant: props.variant ?? 'tonalSpot',
    contrast: props.contrast ?? 0,
  })
  const layers = schemeTheme(scheme, props.appearance ?? 'light')
  return (
    <MaterialThemeProvider reference={layers.reference} system={layers.system}>
      {props.children}
    </MaterialThemeProvider>
  )
}
```

## Scope and options

The preview is a real provider scope: buttons and role swatches inside it render from the generated scheme, while the stage outside it keeps the app's baseline roles. A brand never edits the shared baseline color data (`materialRef`, `lightSys`, `darkSys`); a page that wants one scopes it with its own provider.

`variant` selects one of the official algorithms (`tonalSpot`, `content`, `expressive`, `fidelity`, `vibrant`, `neutral`, `monochrome`, `rainbow`, `fruitSalad`), and `contrast` is the official contrast level from `-1` to `1` (clamped to that range). `createColorScheme` is memoized by source, variant, and contrast, so calling it in a component body is cheap and returns a stable identity. Pass `layers.reference` and `layers.system` as separate prop expressions so each stays tracked. See [Theming & Tokens](/guide/theming).
