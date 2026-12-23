Elevation is the distance between two surfaces on the z-axis, expressed in six levels: `level0` rests on the surface and `level5` is the highest. Material raises a surface in two ways, and both are token-driven in `nsh-material`.

## Usage

Read the level's row from `md.sys.elevation` and use its `boxShadow` and `dp` values. Spread `elevationStyle(level)` for the baseline shadow outside a theme scope, or use the theme row so a `md.sys.color.shadow` or elevation override reaches the surface.

```tsx
import { Text, View } from 'nsh'
import { elevationStyle, typeStyleFrom, useMaterialTheme } from 'nsh-material'

function RaisedPanel() {
  const md = useMaterialTheme()
  const level = md.sys.elevation.level2()
  return (
    <View
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        backgroundColor: md.sys.color.surfaceContainerLow(),
        boxShadow: level.boxShadow ?? 'none',
      }}
    >
      <Text style={{
        ...typeStyleFrom(md, 'titleMedium'),
        color: md.sys.color.onSurface()
      }}
      >
        {`${level.dp} dp`}
      </Text>
    </View>
  )
}

const baselineShadow = elevationStyle('level2')
```

## Shadow and tonal elevation

A shadow is the level's own token, `md.sys.elevation.level*()`; each row publishes its `dp` and one `boxShadow` tinted with the scheme's `shadow` role. Tonal elevation raises a surface without a shadow by filling it with the surface-container role that stands at the level:

| Level | Tonal role |
| --- | --- |
| `level0` | `surface` |
| `level1` | `surfaceContainerLowest` |
| `level2` | `surfaceContainerLow` |
| `level3` | `surfaceContainer` |
| `level4` | `surfaceContainerHigh` |
| `level5` | `surfaceContainerHighest` |

Both mechanisms come from the library's baseline elevation data, and the theme derives the shadow color from `md.sys.color.shadow`. See [Theming & Tokens](/guide/theming).
