The extended form is the labeled FAB: set `label` on `Fab` to render an action with text, with or without an icon.

## Usage

```tsx
import { signal } from 'nsh'
import { Fab } from 'nsh-material'

// `editIcon` is an IconSlot constructor from your icon set.
function ComposeButton() {
  const expanded = signal(true)
  return (
    <Fab
      label="Create"
      icon={editIcon}
      variant="primary"
      size="small"
      expanded={expanded()}
      onPress={() => expanded.set(!expanded())}
    />
  )
}
```

## Behavior

- **Sizes**: extended FABs use their own size sets: `small` (56dp), `medium` (80dp) and `large` (96dp). The presence of `label` is what makes the form extended.
- **Icon is optional**: unlike the standard icon-only FAB, an extended FAB does not require an icon. With only a label, the container stays text-only.
- **Color styles**: `primary` (default), `secondary`, `tertiary`, `surface`, `primaryTone`, `secondaryTone` and `tertiaryTone`.
- **Expand and collapse**: `expanded` is controlled. Leave it `undefined` for the static form, which is labeled whenever `label` is set. Pass `false` to collapse to a square of the extended row's height — not the 40dp small FAB — and `true` to show the icon and label, morphing between the two on the layout spring.
- **Disabled**: ignores presses and applies the disabled colors.

## Accessibility

- `label` provides the visible and spoken action name. Pass `accessibilityLabel` when the FAB is icon-only or needs a different spoken name.
- A collapsed extended FAB keeps its accessible name, and disabled FABs refuse presses.
