Every type role renders through `typeStyleFrom(md, role)`, so its size, line height, weight, and tracking come from the same token tree the components read. The roles are display, headline, title, body, and label, each in large, medium, and small, from display large (57/64) down to label small (11/16).

## Usage

```tsx
import { Text } from 'nsh'
import { typeStyleFrom, useMaterialTheme } from 'nsh-material'

function Headline() {
  const md = useMaterialTheme()
  return (
    <Text
      style={{
        ...typeStyleFrom(md, 'headlineMedium'),
        color: md.sys.color.onSurface(),
      }}
    >
      Material you
    </Text>
  )
}
```

## Roles and tokens

The 15 baseline roles are `displayLarge`, `displayMedium`, `displaySmall`, `headlineLarge`, `headlineMedium`, `headlineSmall`, `titleLarge`, `titleMedium`, `titleSmall`, `bodyLarge`, `bodyMedium`, `bodySmall`, `labelLarge`, `labelMedium`, and `labelSmall`. Each row publishes `font`, `size`, `lineHeight`, `tracking`, and `weight` under `md.sys.typescale.<role>()`; `typeStyleFrom(md, role)` converts one row into an nsh text style, and `typescaleToTextStyle(row)` performs the same conversion on a row value.

The scale is a set of roles, not a free choice of sizes: a display role is for short, high-emphasis text, a body role for reading, and a label role for controls and supporting text. Use `typeStyle(role, set?)` for the static baseline outside a theme scope, and see `typeStyleFrom(md, role, 'emphasized')` for the companion set described on the Emphasized type page.
