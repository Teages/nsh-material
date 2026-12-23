The spacing scale is linear on `space100` (8dp = 1x): `space0`, the whole-number multiples of the base, and the nested steps used for common layouts. A product's custom units are its own extension and are deliberately absent from the system scale.

## Usage

Use `spacingFrom(md, name)` inside a theme scope for padding, gaps, and dimensions, or `spacing(name)` for the static baseline outside a provider.

```tsx
import { View } from 'nsh'
import { spacing, SPACING_TOKENS, spacingFrom, useMaterialTheme } from 'nsh-material'

function SpacedPanel() {
  const md = useMaterialTheme()
  return (
    <View
      style={{
        padding: spacingFrom(md, 'space400'),
        gap: spacingFrom(md, 'space100'),
      }}
    />
  )
}

const tokenNames = SPACING_TOKENS.map(token => token.name)
const baselineStep = spacing('space200')
```

## Tokens and density

The 18 system spacing tokens are `space0`, `space25`, `space50`, `space75`, `space100`, `space125`, `space150`, `space175`, `space200`, `space250`, `space300`, `space400`, `space450`, `space500`, `space600`, `space700`, `space800`, and `space900`, each addressed as `md.sys.measurement.<name>()`. `SPACING_TOKENS` exposes the same list with each token's name and dp value.

Each bar in the example is exactly its token's width. A spacing token is a number of points put into a style's width, padding, or gap; it has no named style of its own. Material density is 1:1 here, so a dp is a pt. See [Theming & Tokens](/guide/theming).
