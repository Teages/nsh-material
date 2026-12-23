`SplitButton` pairs a leading action with a trailing toggle that opens an attached menu of related choices.

## Usage

```tsx
import type { SplitButtonItem } from 'nsh-material'
import { SplitButton } from 'nsh-material'

// `saveIcon` is an IconSlot constructor from your icon set.
const saveOptions: SplitButtonItem[] = [
  { id: 'draft', label: 'Save as draft' },
  { id: 'offline', label: 'Save offline' },
]

function SaveButton() {
  return (
    <SplitButton
      label="Save"
      icon={saveIcon}
      actionAccessibilityLabel="Save"
      menuAccessibilityLabel="More save options"
      items={saveOptions}
      onAction={() => save()}
      onChange={id => saveAs(id)}
    />
  )
}
```

## Behavior

- **Variants and sizes**: `filled` (default), `tonal`, `elevated` and `outlined`; sizes `xs` (32), `sm` (40, default), `md` (56), `lg` (96) and `xl` (136). `disabled` disables both segments so the menu cannot open.
- **Layout**: the two halves sit `between-space` apart, each with its own pill corners, inner-corner morph, border and elevation.
- **Leading action**: `label` is optional. Omitting it while keeping an icon gives the icon-only leading action; then `actionAccessibilityLabel` supplies the name it would otherwise lose. `onAction` fires on the leading action's press.
- **Trailing toggle**: it only opens the menu; it is not a toggle state of its own, so it stays unchecked. Name it with `menuAccessibilityLabel` (default `"More options"`) to say it reveals related choices — for example `"More save options"` beside a `"Save"` action.
- **Attached menu**: it hangs from the trailing segment below by default, or above with `menuAlign="top"`, and repositions to a side with room when an edge would be cut off. A selected row reports its id through `onChange(id)` and closes the menu. An item with `disabled` stays visible and focusable, announces its disabled state and cannot be selected. Pass `panel` to replace the item list with custom content in the same anchored menu; its `close` callback dismisses the menu.

## Accessibility

- The leading action is named by `label` or `actionAccessibilityLabel`; the trailing toggle is named by `menuAccessibilityLabel` and reports its expanded state while the menu is open.
- Disabled rows remain focusable and announce that they are disabled. Disabled buttons refuse presses.
