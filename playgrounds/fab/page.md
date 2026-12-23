`Fab` is the icon-only FAB (the labeled extended form is covered on the Extended FAB page). `AnimatedFab` is the Expressive shape-morphing FAB.

## Usage

```tsx
import { signal, View } from 'nsh'
import { AnimatedFab, Fab } from 'nsh-material'

// `addIcon` and `favoriteIcon` are IconSlot constructors from your icon set.
function FloatingActions() {
  const shape = signal<'circle' | 'cookie'>('circle')
  return (
    <View class="flex-row gap-4">
      <Fab
        variant="primary"
        size="regular"
        icon={addIcon}
        accessibilityLabel="Add"
        onPress={() => {}}
      />
      <AnimatedFab
        variant="secondary"
        shape={shape()}
        icon={favoriteIcon}
        accessibilityLabel="Favorite"
        onPress={() => shape.set(
          shape() === 'circle'
            ? 'cookie'
            : 'circle',
        )}
      />
    </View>
  )
}
```

## Behavior

- **Sizes**: icon-only FABs share `small` (40dp), `regular` (56dp, default), `medium` (80dp) and `large` (96dp). A 40dp small FAB keeps its drawn box and grows to a 48dp press target.
- **Color styles**: the tonal containers `primary`, `secondary` and `tertiary`; the plain tone sets `primaryTone`, `secondaryTone` and `tertiaryTone`; and the baseline `surface` style.
- **Labeled form**: setting `label` on `Fab` renders the extended FAB with its own size sets and optional icon. See Extended FAB for details.
- **AnimatedFab**: its controlled `shape` flips the container between the `circle` and the nine-sided `cookie` on the default spatial spring. It is always the regular 56dp footprint and uses the same colorways as `Fab`.
- **Disabled**: ignores presses and applies the disabled color treatment.

## Accessibility

- Icon-only FABs draw no text, so always pass `accessibilityLabel` to name the action.
- `AnimatedFab` also draws no text and relies on `accessibilityLabel`. Disabled FABs refuse presses.
