`FabMenu` attaches a menu of related actions to a FAB anchor: closed it is the FAB, open it becomes a close button with the menu rows staggered above it.

## Usage

```tsx
import type { FabMenuItem } from 'nsh-material'
import { signal } from 'nsh'
import { FabMenu } from 'nsh-material'

// `editIcon` and `imageIcon` are IconSlot constructors from your icon set.
const items: FabMenuItem[] = [
  { id: 'post', label: 'New post', icon: editIcon },
  { id: 'photo', label: 'Add photo', icon: imageIcon },
]

function CreateMenu() {
  const open = signal(false)
  return (
    <FabMenu
      items={items}
      open={open()}
      anchorLabel="Create"
      fabVariant="primary"
      onChange={next => open.set(next)}
      onAction={id => console.log('selected', id)}
    />
  )
}
```

## Behavior

- **Controlled open**: `open` is owned by the caller. The anchor toggles it, an item press reports the pressed id through `onAction` and then closes the menu with `onChange(false)`, and Escape, the Android back button and a press outside also request `onChange(false)`.
- **Anchor**: closed, it is the FAB — icon-only, or the extended form when `label` is set. Open, it transforms into a 56dp close button while the rows stagger in above it. `size` sets the anchor's closed size.
- **Layout**: guidelines put two to six entries in the menu. The column scrolls when the window cannot hold all entries.
- **Color**: the anchor's `fabVariant` picks the menu's color set; a `surface` FAB opens the primary set.
- **Disabled states**: `disabled` disables the anchor so no menu can open. `itemDisabled(id)` keeps a row visible, announces it as disabled and makes it take no press.

## Accessibility

- Closed, the anchor's accessible name describes the menu it opens; `anchorLabel` sets it (default `"Toggle menu"`). Open, it reads as the close button and reports its expanded state.
- While open, focus starts on the close button; Escape and the Android back button return focus to it. A disabled row reports its disabled state.
