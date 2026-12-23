A list is a continuous vertical index of rows, optionally selectable, segmented, expandable or swipe-dismissible. The family exports `List`, `ListItem`, `ListExpandGroup` and `SwipeToDismiss`.

## Usage

```tsx
import { signal } from 'nsh'
import { List, ListExpandGroup, ListItem } from 'nsh-material'

function SettingsList() {
  const expanded = signal(false)

  return (
    <List variant="standard" accessibilityLabel="Settings">
      <ListItem
        headline="Account"
        supporting="Signed in as Alex"
        onPress={() => openAccount()}
      />
      <ListExpandGroup
        headline="Downloads"
        expanded={expanded()}
        onExpandedChange={next => expanded.set(next)}
      >
        <ListItem headline="Documents" onPress={() => openFolder('documents')} />
        <ListItem headline="Movies" onPress={() => openFolder('movies')} />
      </ListExpandGroup>
    </List>
  )
}
```

```tsx
import { signal, Text, View } from 'nsh'
import { List, ListItem, SwipeToDismiss } from 'nsh-material'

function SwipeRow() {
  const visible = signal(true)

  if (!visible())
    return null

  return (
    <List>
      <SwipeToDismiss
        background={(
          <View class="flex-row items-center gap-2 px-4">
            <Text>Delete</Text>
          </View>
        )}
        onDismiss={() => visible.set(false)}
      >
        <ListItem headline="Draft" supporting="Swipe to remove" onPress={() => openDraft()} />
      </SwipeToDismiss>
    </List>
  )
}
```

## Behavior

### Rows and selection

- The container groups rows on the container surface with the corner-large shape. A row's height follows its content: one line is 56dp, two lines 72dp (with `supporting`), and three lines 88dp (with `overline` and `supporting`).
- A row that takes `onPress` is a button. In a list that declares `selectionMode`, a pressable row becomes a radio (`"single"`) or a checkbox (`"multiple"`) instead; a row without a press is not selectable.
- `ListItem` supports leading/trailing icon slots, `trailingText`, `onLongPress`, `expanded`, `disabled`, `selected`, `dragged` and `actions`. Passing `actions` gives each supplementary action its own labelled button, so the row stops being one accessibility element.
- The segmented variant (`variant="segmented"`) splits rows with 2dp gaps. `ListExpandGroup` is the folder-like group whose header row toggles its children's reveal.
- Standard and segmented rows round positionally: 16dp on outer corners, 4dp on inner corners, and 16dp all around when selected. `dragged` is a caller-driven visual state on every variant; standard and segmented rows take the tertiary-container fill, 16dp shape and level-4 elevation, while `baseline` rows keep the baseline dragged treatment.

### Swipe to dismiss

- `SwipeToDismiss` reveals its caller-owned `background` slot as the row slides. A release past the `threshold` (56dp by default) springs the row off and reports `onDismiss(direction)`; the caller removes the row.
- `direction` is `"either"` (default), `"startToEnd"` or `"endToStart"`. The gesture claims only a horizontally dominant move (`panActivation` defaults to `activeOffsetX: 10`, `failOffsetY: 16`), so the row keeps scrolling vertically inside a list.

## Accessibility

- The container role is `list`, `radiogroup` (`selectionMode="single"`) or `group` (`selectionMode="multiple"`). `accessibilityLabel` names it where the platform treats those roles as containers; on iOS `radiogroup` and `list` are omitted rather than collapsing the rows into one element.
- Pressable rows are buttons; selectable rows report radio or checkbox roles with checked/disabled state. The pressable rows form one Tab stop with arrow keys moving between enabled rows and wrapping.
- Give each `actions` entry an `accessibilityLabel`; it becomes its own button. `SwipeToDismiss` mirrors the row's semantics, so swipe is an additional pointer alternative, not the only way to remove an item.
