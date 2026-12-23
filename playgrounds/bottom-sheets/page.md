`BottomSheet` surfaces secondary content from the bottom edge. `variant="modal"` overlays the screen with a scrim; `variant="standard"` is an inline dock you place in your layout.

## Usage

```tsx
import { signal } from 'nsh'
import { BottomSheet, Button, List, ListItem } from 'nsh-material'

function ShareSheet() {
  const open = signal(false)

  return (
    <>
      <Button label="Share" onPress={() => open.set(true)} />
      <BottomSheet
        open={open()}
        onDismiss={() => open.set(false)}
      >
        <List>
          <ListItem headline="Copy link" onPress={() => copyLink()} />
          <ListItem headline="Send to device" onPress={() => sendToDevice()} />
        </List>
      </BottomSheet>
    </>
  )
}
```

```tsx
import { signal } from 'nsh'
import { BottomSheet, List, ListItem } from 'nsh-material'

const ONE_ROW_PEEK = 22 + 4 + 22 + 56

function InlineDock() {
  const expanded = signal(false)

  return (
    <BottomSheet
      open
      variant="standard"
      peekHeight={ONE_ROW_PEEK}
      expanded={expanded()}
      onExpandedChange={next => expanded.set(next)}
    >
      <List>
        <ListItem headline="Current track" supporting="Artist name" />
        <ListItem headline="Up next" />
      </List>
    </BottomSheet>
  )
}
```

## Behavior

### Modal

- A scrim tap, Escape, back, a drag past the threshold or the handle press requests `onDismiss`; an expanded sheet collapses before it closes.
- `skipPartiallyExpanded` opens at full height and makes every dismissal close instead of settling at the half anchor.
- `maxHeight` caps the card (default 80% of the window); taller content scrolls inside it.
- `header` is pinned below the handle above the scrolling body; `footer` is pinned below the body. Set `scrollable={false}` for content that fits or brings its own scroller.

### Standard

- `peekHeight` sets the collapsed height: the handle press or a drag toggles between collapsed and expanded, the body scrolls inside the collapsed height, and the caller can expand from elsewhere in the app.
- The peek must show more than the handle. The handle block is `22 + 4 + 22` and a one-line row is 56dp, so a 56dp peek leaves only the handle visible.
- `expanded` is the controlled anchor: omit it and the dock keeps its own state; pass it and every request arrives at `onExpandedChange`.
- A collapse button belongs to the app bar above the sheet, not to the sheet itself.

## Accessibility

- A modal sheet moves focus to its first stop on open: the drag handle when present, otherwise the named dismiss scrim. With a handle, the scrim is hidden from assistive tech.
- The handle is a button labelled `accessibilityLabel` (default "Drag handle"); `onHandlePress` replaces its press action.
- Escape, back, scrim taps and drag dismissals only call `onDismiss` when it is provided; omit `onDismiss` to refuse dismissal attempts.
