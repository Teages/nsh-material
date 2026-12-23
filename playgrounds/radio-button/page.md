Radio buttons select one option from a set. `Radio` is the standalone control; `RadioGroup` manages a single-select list with one Tab stop.

## Usage

```tsx
import { signal } from 'nsh'
import { Radio, RadioGroup } from 'nsh-material'

function ShippingChoice() {
  const value = signal('standard')

  return (
    <RadioGroup
      label="Shipping speed"
      value={value()}
      onChange={id => value.set(id)}
      options={[
        { id: 'standard', label: 'Standard' },
        { id: 'express', label: 'Express' },
        { id: 'pickup', label: 'Pick up', disabled: true },
      ]}
    />
  )
}
```

```tsx
import { signal } from 'nsh'
import { Radio } from 'nsh-material'

function ConsentRadio() {
  const checked = signal(false)

  return (
    <Radio
      checked={checked()}
      label="I agree to the terms"
      onChange={() => checked.set(true)}
    />
  )
}
```

## Behavior

- `Radio` carries no group rule: it reports every press and never clears itself, so the caller decides what a second press means.
- A `label` makes the text part of the control — one 48dp row and one accessibility element. The labelled layout follows the first mount, so remount when switching between labelled and unlabelled use.
- `RadioGroup` is single-select: pressing the already-selected row is a no-op, and `onChange(id)` only fires when the selection changes. An empty or unknown `value` leaves the group with no selection.
- `RadioGroup` rows form one Tab stop where arrow keys move focus and selection, skipping disabled options.

## Accessibility

- A radio reports the `radio` role with checked and disabled state. Its name comes from `accessibilityLabel`, then the visible `label`, then "Radio"; `accessibilityHint` supplies an optional hint.
- `RadioGroup` is a `radiogroup` named by its `label` where the platform keeps a labelled group's children (Android, macOS, web ARIA). On iOS a labelled container collapses into one element, so the group name is omitted there and each row keeps its own accessible name.
- Arrow keys move focus and select the focused enabled option; pressing the already-selected option calls nothing; disabled options are skipped and excluded from the roving order.
