`Divider` is a 1dp `outline-variant` rule that groups content, horizontal by default or vertical inside a row.

## Usage

```tsx
import { View } from 'nsh'
import { Divider } from 'nsh-material'

function SectionDivider() {
  return (
    <View class="flex-col gap-3">
      <Divider />
      <Divider inset="both" />
      <View class="flex-row gap-3" style={{ height: 48 }}>
        <Divider orientation="vertical" />
      </View>
    </View>
  )
}
```

## Behavior

- `inset` aligns the rule with list content: `"none"` (default), `"start"` adds 16dp on the leading edge, `"end"` on the trailing edge, and `"both"` on each side.
- `orientation="vertical"` draws the same 1dp rule with a fixed width and stretches it with its parent row. Vertical dividers ignore `inset`.

## Accessibility

- A divider is decorative: it has no role, label or focus stop, and the accessibility guidance sets no contrast minimum for it.
- Use headings, spacing, or visible text to convey grouping rather than relying on the rule alone.
