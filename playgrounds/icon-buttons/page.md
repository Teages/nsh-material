`IconButton` is a compact icon-only button with emphasis variants, five sizes, two shapes, an optional tooltip and toggle state.

## Usage

```tsx
import { signal } from 'nsh'
import { IconButton } from 'nsh-material'

// `starIcon` and `starFilledIcon` are IconSlot constructors from your icon set.
function FavoriteButton() {
  const favorited = signal(false)
  return (
    <IconButton
      icon={starIcon}
      selectedIcon={starFilledIcon}
      variant="filled"
      size="sm"
      accessibilityLabel="Favorite"
      tooltip="Favorite"
      selected={favorited()}
      onPress={() => favorited.set(!favorited())}
    />
  )
}
```

## Behavior

- **Variants**: `standard` (default), `filled`, `tonal`, `outlined` and `tinted`, a component-owned style.
- **Sizes**: `xs` (32dp), `sm` (40dp, default), `md` (56dp), `lg` (96dp) and `xl` (136dp). Below 48dp the press target grows to the minimum around the visual container.
- **Shape and width**: `round` is the default circle; `shape="square"` uses the per-size corner (12 / 12 / 16 / 28 / 28dp) and shares the pressed corner with round. `width` (`narrow`, `default`, `wide`) sets the container's horizontal padding around the icon.
- **Toggle**: passing `selected` makes the button a toggle. It uses the variant's toggle colors, inverts its resting shape and morphs it on a press, and reports its pressed state. `selectedIcon` replaces the glyph while selected; without it, the icon is reused.
- **Expanded**: `expanded` reports an expanded state for a surface this control opens. While it is `true`, the tooltip is suppressed because the open surface owns focus.
- **Tooltip**: `tooltip` adds a label revealed on hover, long press or keyboard focus, though `expanded` suppresses the focus reveal. The tooltip wrapper is neutral — out of the accessibility tree and the Tab order — so the button stays the one element and the one stop. Without a tooltip, it falls back to `accessibilityLabel`; `tooltip={false}` turns the pill off while `accessibilityLabel` still names the button. While mounted, the pill describes the button through `accessibilityDescribedBy` unless its text matches the button's accessible label after trimming.

## Accessibility

- The button carries the `button` role and is named by `accessibilityLabel` (or by `tooltip` when no label is given). A toggle reports its pressed state and `expanded` reports its expanded state.
- Disabled buttons refuse presses. Keyboard focus reveals the tooltip unless `expanded` is true.
