Chips represent compact actions, filter selections, user input or suggestions. `Chip` renders one chip; `ChipGroup` lays out a roving-focus set with shared appearance and selection mode.

## Usage

The examples import icon constructors from the helper shown in [Icons & Assets](/guide/icons-and-assets).

```tsx
import { signal } from 'nsh'
import { Chip, ChipGroup } from 'nsh-material'
import { eventIcon } from './icons'

function FilterChips() {
  const selected = signal('movies')

  return (
    <ChipGroup
      label="Categories"
      selectionMode="single"
      items={[
        {
          id: 'movies',
          variant: 'filter',
          label: 'Movies',
          icon: eventIcon,
          selected: selected() === 'movies',
          onPress: () => selected.set('movies'),
        },
        {
          id: 'music',
          variant: 'filter',
          label: 'Music',
          icon: eventIcon,
          selected: selected() === 'music',
          onPress: () => selected.set('music'),
        },
      ]}
    />
  )
}
```

```tsx
import { Chip } from 'nsh-material'

function InputChip() {
  return (
    <Chip
      variant="input"
      label="Alex Rivera"
      onDelete={() => removeAssignee()}
    />
  )
}
```

## Behavior

### Variants and appearance

- `variant` is `"assist"` (default), `"filter"`, `"input"` or `"suggestion"`. `elevated` adds the elevated form for all but `input`.
- A filter chip carries a check and puts a state layer on its container. An input chip is the one with an avatar (24dp, clipped, 4dp from the leading edge) and is expected to have a remove action; `onDelete` adds the trailing remove control, and `deleteLabel` names it (default `"Remove {label}"`).
- Filter and input chips default to the M3 Expressive appearance (`appearance="expressive"`): a 12dp unselected corner that morphs to 8dp while pressed on the standard fast-spatial spring and is fully rounded when selected, a 4dp gap between elements, an input avatar fully rounded at rest, and an unselected leading icon on surface-variant. `appearance="baseline"` reverts to the static 8dp corner and 8dp gap. A group takes `appearance` and hands it to every chip; an item's own prop wins.
- The `shapes` prop is a ladder of `{ shape, selectedShape, pressedShape? }` corners that replaces the appearance's default (including an avatar chip's pill); under `appearance="baseline"` it is what opts a chip into morphing. `CHIP_SHAPES` is the provided default ladder.
- Assist and suggestion chips have no expressive set: they keep their baseline rows under either appearance.

### Grouping and selection

- `ChipGroup` gives its chips one Tab stop: arrow keys rove between them (orientation picks the axis; `wrap` lets arrows pass the ends, default off), and the row wraps onto new lines when it runs out of width. The chips keep their own presses — the group never selects.
- With `selectionMode="single"` the group is a `radiogroup`: its selectable chips report the radio role with their checked state, Tab enters on the selected chip, and the caller's press handler keeps exactly one chip selected. The default `"multiple"` mode reports selectable chips as checkboxes.
- A lone selectable chip reports the checkbox role unless `selectionRole` says otherwise. A non-selectable pressable chip is a button.

## Accessibility

- The group is a `group` (`"multiple"`) or `radiogroup` (`"single"`) named by `label`, which keeps the chips as separate elements.
- Selectable filter/input chips report `checkbox` by default, or `radio` inside a single-select group or with `selectionRole="radio"`, with checked and disabled state. Pressable non-selectable chips are buttons named by `label`.
- A chip with `onDelete` renders a separate button named `deleteLabel` (default `"Remove {label}"`), independent of the chip body's press.
