Buttons trigger actions, with an optional leading or trailing icon, five emphasis variants, five sizes, and toggle and loading states.

## Usage

```tsx
import { signal } from 'nsh'
import { Button } from 'nsh-material'

// `saveIcon` is an IconSlot constructor from your icon set.
function SaveButton() {
  const saving = signal(false)
  return (
    <Button
      label="Save draft"
      icon={saveIcon}
      variant="filled"
      loading={saving()}
      onPress={() => saving.set(true)}
    />
  )
}
```

```tsx
import { signal } from 'nsh'
import { Button } from 'nsh-material'

function FormatBar() {
  const bold = signal(false)
  return (
    <Button
      label="Bold"
      variant="tonal"
      selected={bold()}
      onPress={() => bold.set(!bold())}
    />
  )
}
```

## Behavior

- **Variants**: `filled` (default), `tonal`, `elevated`, `outlined` and `text`.
- **Sizes and shape**: `xs` (32dp), `sm` (40dp, default), `md` (56dp), `lg` (96dp) and `xl` (136dp). `shape` is `round` (pill, default) or `square` (per-size corner). `fullWidth` stretches to the parent width; `children` replaces the label and icon slots with custom content.
- **Disabled**: label and icon are drawn at 0.38 opacity, the outlined border uses `outline-variant`, and every disabled container — including outlined and text buttons — fills with `on-surface` at 0.10. Hover elevation is not applied, and the small size uses 16dp padding instead of the legacy 24dp.
- **Width**: the minimum width is 58dp. A width-bounded label wraps instead of clipping; prefer a single line, while two lines are allowed at 200% text size.
- **Loading**: keeps the leading slot's width so the button does not resize mid-action: the icon stays mounted, hidden under the spinner. Loading also gates presses and reports a busy state.
- **Toggle**: passing `selected` makes the button a toggle (a no-op on the `text` variant). It uses the variant's toggle colors and inverts its resting shape. `selectedIcon` replaces the glyph while selected; without it, the icon is reused and an icon constructor receives a heavier 2.5 selected stroke (one step above the 2-grid build stroke).
- **Tooltip**: wrapped in a neutral `Tooltip`, the button describes itself with the pill through `accessibilityDescribedBy`. An empty tooltip, or one whose text matches the button's accessible name (`accessibilityLabel`, else `label`) after trimming, is skipped.

## Accessibility

- The root has the `button` role. `label` supplies the accessible name; a `children`-only button needs `accessibilityLabel`. Use `accessibilityHint` to describe what activation does.
- A toggle reports its pressed state, loading reports busy and refuses presses, and disabled buttons refuse presses.
- Every variant draws a keyboard focus ring, and a wrapped tooltip is attached as the button's description.
