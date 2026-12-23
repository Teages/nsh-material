Checkboxes select one or more items from a list, or turn one item on or off. They support unchecked, checked and mixed states.

## Usage

```tsx
import { signal } from 'nsh'
import { Checkbox } from 'nsh-material'

function Notifications() {
  const checked = signal<boolean | 'mixed'>('mixed')

  return (
    <Checkbox
      checked={checked()}
      label="Email notifications"
      onChange={next => checked.set(next)}
    />
  )
}
```

## Behavior

- `checked` takes `true`, `false` or `"mixed"`. Pressing a mixed box selects all (`onChange(true)`); pressing a boolean box flips it.
- A `label` turns the 18dp box in its 40dp state-layer circle into the 48dp row: the text joins the press target and the one accessibility element. The layout follows the first mount, so changing `label` later does not move an already mounted control — remount it when switching between labelled and unlabelled use.
- `error` recolours the outline, container, mark and state layers, and reports an invalid state. It is ignored while `disabled`, since no disabled-and-error treatment is defined.
- `roundedStrokes` draws the Expressive check with a 2dp round cap and join on a component-owned canvas; the mixed dash follows the same stroke, and the outline keeps its token border.

## Accessibility

- The control is a `checkbox` with checked and disabled state; with `error` enabled it also reports an invalid state.
- The accessible name comes from `accessibilityLabel`, then the visible `label`, then "Checkbox". `accessibilityHint` provides an optional hint; invalid checkboxes default to the hint "Invalid".
- With a `label`, the label text is part of the single control rather than a separate focus stop. Unlabelled checkboxes grow their target to the 48dp minimum.
