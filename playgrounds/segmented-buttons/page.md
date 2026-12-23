`SegmentedButton` picks one option from a small set, or any number of options when `multiple` is enabled.

## Usage

```tsx
import type { SegmentedButtonOption } from 'nsh-material'
import { signal } from 'nsh'
import { SegmentedButton } from 'nsh-material'

const days: SegmentedButtonOption[] = [
  { id: 'mon', label: 'Mon' },
  { id: 'tue', label: 'Tue' },
  { id: 'wed', label: 'Wed' },
]

function DayPicker() {
  const picked = signal<string[]>(['mon'])
  return (
    <SegmentedButton
      options={days}
      value={picked()}
      label="Day"
      onChange={next => picked.set(next)}
    />
  )
}
```

## Behavior

- **Selection**: `value` is controlled. A single-select group picks one option by default and reports a one-item selection; with `multiple`, it toggles the pressed id and reports any set. The group starts empty when `value` is `[]`.
- **Segment content**: a segment may carry a label, a leading `icon`, both, or be icon-only. An icon-only segment requires an `accessibilityLabel`. While selected, the leading slot shows a check icon in place of the icon.
- **Disabled segments**: a disabled option ignored presses and uses the disabled colors.
- **Group label**: `label` names the group for screen readers.

## Accessibility

- The group exposes the `radiogroup` role when single-select and `group` when `multiple`. `label` announces the group name, except on iOS, where a labeled view is one element and `radiogroup` is not a container role, so a single-select group stays unnamed there.
- Each segment reports its checked state; an icon-only segment is named by `accessibilityLabel`.
