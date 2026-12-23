The corner radius scale is the `md.sys.shape.corner.*` set: 0, 4, 8, 12, 16, 20, 28, 32, and 48 dp, from none to extra extra large. Every Material component takes its shape from these tokens.

## Usage

Read a fixed corner token directly from the theme, or resolve a corner to a number with `cornerRadiusFrom(md, corner, containerMinSide)`.

```tsx
import type { CornerToken } from 'nsh-material'
import { View } from 'nsh'
import { cornerRadiusFrom, useMaterialTheme } from 'nsh-material'

function Rounded(props: { corner: CornerToken | 'full', size: number }) {
  const md = useMaterialTheme()
  return (
    <View
      style={{
        width: props.size,
        height: props.size,
        borderRadius: cornerRadiusFrom(md, props.corner, props.size),
        backgroundColor: md.sys.color.primaryContainer(),
      }}
    />
  )
}
```

## Fixed and container-relative corners

The fixed tokens are `none` (0dp), `extraSmall` (4dp), `small` (8dp), `medium` (12dp), `large` (16dp), `largeIncreased` (20dp), `extraLarge` (28dp), `extraLargeIncreased` (32dp), and `extraExtraLarge` (48dp). Each reads as `md.sys.shape.corner.<corner>()` and stays the same radius whatever the box.

`full` is not a fixed radius. It is container-relative: it clamps to half the container's smaller side, so a square becomes a circle and a wider container becomes a pill. `cornerRadiusFrom(md, 'full', containerMinSide)` returns `md.sys.shape.corner.full()` when a theme pins it to a number, otherwise `containerMinSide / 2`. Pass the known height for fixed-height containers so CSS transitions interpolate through visible steps. The static `cornerRadius(corner, containerMinSide)` helper reads the same baseline outside a theme scope. See [Theming & Tokens](/guide/theming).
