Color roles are the named colors of a Material scheme. Every role carries a value for each appearance, so a role read inside a light or dark theme layer stays in sync with the tokens components use.

## Usage

Read a role in a JSX expression or a `computed()`. Calling a token in a component body freezes the value at mount; keeping the prop expression live lets an appearance or theme change update the UI.

```tsx
import type { JSX } from 'nsh'
import { Text, View } from 'nsh'
import {
  darkSys,
  lightSys,
  materialRef,
  MaterialThemeProvider,
  ROLE_NAMES,
  typeStyleFrom,
  useMaterialTheme,
} from 'nsh-material'

function Swatch(props: { role: (typeof ROLE_NAMES)[number] }) {
  const md = useMaterialTheme()
  return (
    <View style={{
      backgroundColor: md.sys.color[props.role]()
    }}
    >
      <Text style={{
        ...typeStyleFrom(md, 'labelMedium'),
        color: md.sys.color.onSurface()
      }}
      >
        {props.role}
      </Text>
    </View>
  )
}

function App(props: { dark: boolean, children?: JSX.Element }) {
  return (
    <MaterialThemeProvider
      reference={materialRef}
      system={props.dark ? darkSys : lightSys}
    >
      {props.children}
    </MaterialThemeProvider>
  )
}
```

`ROLE_NAMES` exports all 35 roles in Material order: primary, secondary, tertiary, error, the surface and surface-container levels, the inverse roles, the outlines, scrim and shadow. Each role is addressed as `md.sys.color.<role>()`.

## Contrast levels

The baseline scheme publishes default, medium, and high contrast layers for both appearances: `lightSys` / `darkSys`, `lightMediumContrastSys` / `darkMediumContrastSys`, and `lightHighContrastSys` / `darkHighContrastSys`. Pass the chosen layer as `system` to `MaterialThemeProvider`, or extend an enclosing layer per subtree with `extendSys`. See [Theming & Tokens](/guide/theming).
