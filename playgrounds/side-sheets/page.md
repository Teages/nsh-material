`SideSheet` shows secondary content beside or over the content it complements. `variant="standard"` is an inline dock; `variant="modal"` slides in over a scrim.

## Usage

```tsx
import { signal, Text } from 'nsh'
import { Button, SideSheet } from 'nsh-material'

function FilterPanel() {
  const open = signal(false)

  return (
    <>
      <Button label="Filters" onPress={() => open.set(true)} />
      <SideSheet
        variant="modal"
        open={open()}
        headline="Filters"
        onDismiss={() => open.set(false)}
        divider
        actions={[
          {
            label: 'Cancel',
            onPress: () => open.set(false)
          },
          {
            label: 'Apply',
            onPress: () => {
              applyFilters()
              open.set(false)
            }
          },
        ]}
      >
        <Text>Choose the photos and albums this view should include.</Text>
      </SideSheet>
    </>
  )
}
```

```tsx
import { Text, View } from 'nsh'
import { SideSheet } from 'nsh-material'

function InlineSideSheet() {
  return (
    <View class="flex-row" style={{ height: 320 }}>
      <View style={{ flex: 1 }} />
      <SideSheet variant="standard" headline="Details" width={280}>
        <Text>Secondary content beside the main pane.</Text>
      </SideSheet>
    </View>
  )
}
```

## Behavior

- The sheet docks to the trailing edge with the corner-large shape on that side, a title-large headline, and an always-present close affordance in the header.
- A standard sheet is inline: it shares the layout with the primary content, which must stay usable beside it, so it belongs to medium and expanded windows. It renders when `open` is true (default `true`).
- A modal sheet slides in over a 32% scrim and traps keyboard focus. A scrim press, the close icon or Escape all request `onDismiss`; omitting `onDismiss` makes it non-dismissible. `open` is controlled.
- An optional `leadingIcon` in the header is a button only when `onLeadingPress` is given; it is labelled by `leadingIconLabel` (default "Back") and does not dismiss. Without a handler it is decorative.
- The pinned `actions` row is left-aligned and reads dismissive first: Cancel, then the confirming action. Each action is a text button `{ label, onPress, disabled? }`. The `divider` above the row is optional.
- `width` defaults to 256dp and is capped at 400dp.

## Accessibility

- The sheet is exposed as a `dialog` named by its `headline`; the close control is named "Close side sheet".
- The modal sheet moves focus to the close button on open, traps Tab and Shift+Tab inside the sheet, and wraps between its header controls and the action row.
- The modal scrim dismisses on press and is outside the Tab order. The leading icon becomes a labelled button only with `onLeadingPress`; otherwise it is hidden from assistive tech.
- Escape dismisses the modal sheet only when `onDismiss` is provided.
