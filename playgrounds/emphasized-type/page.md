Emphasized type is a second set of the same roles. It carries more weight and tighter tracking, and is meant to be used with the baseline scale rather than as a replacement for it: an emphasized headline or title marks the moment that matters, while body and label text stays in the baseline set.

## Usage

Pass `'emphasized'` as the third argument to `typeStyleFrom` to read the emphasized row; omit it or pass `'baseline'` for the default set.

```tsx
import { Text, View } from 'nsh'
import { typeStyleFrom, useMaterialTheme } from 'nsh-material'

function MomentHeading() {
  const md = useMaterialTheme()
  return (
    <View class="flex-col gap-1">
      <Text
        style={{
          ...typeStyleFrom(md, 'headlineLarge', 'emphasized'),
          color: md.sys.color.onSurface(),
        }}
      >
        A moment that matters
      </Text>
      <Text
        style={{
          ...typeStyleFrom(md, 'bodyMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
      >
        Supporting text stays in the baseline set.
      </Text>
    </View>
  )
}
```

## Token paths

The library reads emphasized rows from `md.sys.typescale.emphasized.<role>` alongside the baseline `md.sys.typescale.<role>` rows, covering the same 15 roles. `typeStyleFrom(md, role, set)` accepts `'baseline'` (default) or `'emphasized'`, and the static `typeStyle(role, set?)` helper offers the same choice outside a theme scope. See [Theming & Tokens](/guide/theming).
