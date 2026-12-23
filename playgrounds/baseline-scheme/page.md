The baseline scheme is the library's shipped design data rather than a generated scheme. It defines the color roles for the light and dark appearances at the default, medium, and high contrast levels; no seed color is required, and a product that supplies no colors gets these values.

## Usage

Choose an appearance and contrast layer and pass it as `system` to `MaterialThemeProvider`. Read a role inside a JSX expression so an appearance or contrast change updates the subtree.

```tsx
import type { JSX } from 'nsh'
import { colorScheme } from 'nsh'
import {
  darkHighContrastSys,
  darkMediumContrastSys,
  darkSys,
  lightHighContrastSys,
  lightMediumContrastSys,
  lightSys,
  materialRef,
  MaterialThemeProvider,
} from 'nsh-material'

type Contrast = 'default' | 'medium' | 'high'

function systemLayer(dark: boolean, contrast: Contrast) {
  if (dark) {
    return contrast === 'high'
      ? darkHighContrastSys
      : contrast === 'medium'
        ? darkMediumContrastSys
        : darkSys
  }
  return contrast === 'high'
    ? lightHighContrastSys
    : contrast === 'medium'
      ? lightMediumContrastSys
      : lightSys
}

function App(props: { contrast: Contrast, children?: JSX.Element }) {
  return (
    <MaterialThemeProvider
      reference={materialRef}
      system={systemLayer(colorScheme() === 'dark', props.contrast)}
    >
      {props.children}
    </MaterialThemeProvider>
  )
}
```

## Data and layers

The six system layers are `lightSys`, `darkSys`, `lightMediumContrastSys`, `lightHighContrastSys`, `darkMediumContrastSys`, and `darkHighContrastSys`. `BASELINE_COLOR` exposes the same six role maps directly (`light`, `dark`, `lightMediumContrast`, `lightHighContrast`, `darkMediumContrast`, `darkHighContrast`), and `materialRef` supplies the baseline reference ladder.

Nothing in the baseline follows a seed color. A scheme generated with `createColorScheme` layers over the baseline reference data through `schemeTheme`, while a subtree that needs different colors can read `useMaterialThemeSource()` and provide extended layers with `extendSys`. See [Theming & Tokens](/guide/theming).
