`ButtonGroup` arranges related actions or options in one row or column. `ConnectedButtonGroup` is the same component with `variant="connected"`.

## Usage

```tsx
import type { ButtonGroupOption } from 'nsh-material'
import { signal } from 'nsh'
import { ButtonGroup } from 'nsh-material'

const sortOptions: ButtonGroupOption[] = [
  { id: 'all', label: 'All' },
  { id: 'starred', label: 'Starred', icon: starIcon }, // IconSlot from your icon set
  { id: 'shared', label: 'Shared' },
]

function SortChooser() {
  const value = signal(['all'])
  return (
    <ButtonGroup
      options={sortOptions}
      value={value()}
      onChange={next => value.set(next)}
    />
  )
}
```

## Behavior

- **Variants and layout**: `connected` (default) draws one silhouette whose segments share the surface width (`stretch` defaults to `true`). `standard` keeps independent buttons that hug their content, grows the held button by 15% and flips the selected button's shape. Both share sizes `xs` (32), `sm` (40), `md` (56, default), `lg` (96) and `xl` (136). `shape` defaults to `round` for connected and `square` for standard; a selected standard button flips shape.
- **Selection**: `value` is controlled. Single-select picks one id by default; `multiple` allows any number and toggles the pressed id. Start empty with `[]`. `onChange` receives the next id array. A disabled option ignores presses.
- **Content**: an option can carry a `label`, an `icon`, both, or a `content` element as its entire content. With `content`, the group keeps managing the chrome, silhouette, selection fill and press expansion, while the caller owns the element's color (a selected option's label should read on the secondary container). Icon-only and custom-content options need an `accessibilityLabel`.
- **Vertical groups**: `orientation="vertical"` stacks the connected segments and shares a definite height supplied by the caller. With `expandOnPress`, the pressed segment grows by 15% of its resting share and its neighbors shrink to make room. Horizontal standard groups always expand on press; connected groups do so when `expandOnPress` is enabled.
- **Overflow**: `overflow={{ from: n }}` collapses options from index `n` onward into a trailing more-vert menu while keeping their state. The caller decides the breakpoint, and `overflow.label` names the trigger (default `"More options"`).

## Accessibility

- The group is a single Tab stop with roving focus across its visible segments and the trailing overflow trigger, moving along the group's orientation.
- Each option is named by `label`, or by `accessibilityLabel` for icon-only and custom-content options.
- Selected segments report their pressed state; disabled options announce that they are disabled and ignore presses.
