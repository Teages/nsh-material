A snackbar is a brief inverse-surface pill shown near the bottom of the screen. `Snackbar` renders one controlled pill; `SnackbarHost` queues and stacks entries from a caller-owned list.

## Usage

```tsx
import type { SnackbarEntry } from 'nsh-material'
import { signal } from 'nsh'
import { Button, SnackbarHost } from 'nsh-material'

function Notifier() {
  const queue = signal<SnackbarEntry[]>([])
  const show = () => queue.update(list => [
    ...list,
    {
      id: String(Date.now()),
      message: 'Draft saved',
      actionLabel: 'Undo',
    },
  ])
  return (
    <>
      <Button label="Show snackbar" onPress={show} />
      <SnackbarHost
        queue={queue()}
        onAction={id => console.log('undo', id)}
        onDismiss={id => queue.update(list => list.filter(item => item.id !== id))}
      />
    </>
  )
}
```

```tsx
import { signal } from 'nsh'
import { Snackbar } from 'nsh-material'

function SavedPill() {
  const open = signal(true)
  return (
    <Snackbar
      open={open()}
      message="Draft saved"
      duration="short"
      onDismiss={() => open.set(false)}
    />
  )
}
```

## Behavior

- **Duration**: a snackbar auto-dismisses after 4 seconds without an action, and stays until dismissed when it has one. Pass `duration` as milliseconds or a preset (`short`, `long`, `indefinite`) to override.
- **Layout**: the message is clamped to two lines; `actionOnNewLine` moves the action (and close affordance) to a third line. `withDismissAction` adds a trailing close button whose press reports `onDismiss`.
- **Controlled state**: `Snackbar` takes a controlled `open` flag and reports dismissals through `onDismiss`; the app owns the flag and the content it shows.
- **Queueing**: `SnackbarHost` renders the first `maxVisible` entries of the controlled `queue` (default 1) and reports the id it wants removed; it never edits the queue itself. In the host, an action press reports `onAction(id)` and then `onDismiss(id)`, because the entry leaves either way. A standalone `Snackbar` reports only `onAction` and leaves that decision to its caller. One snackbar at a time is the guidance.
- **Custom content**: `children` replaces the default message row but keeps the pill's container and motion, so the custom content owns its own labels and affordances; `message` is then only what is announced.
- **Non-blocking**: a snackbar never takes focus and never blocks the screen. It is not an alert: the message is announced, and lasting feedback should be repeated elsewhere in the UI.

## Accessibility

- The message is announced as a polite live-region update rather than an alert, so the action and close controls stay reachable in the accessibility tree.
- Action text and the close button are keyboard focus stops with visible focus rings; the close affordance is announced as `"Dismiss"`.
- On web, pressing `Alt+G` moves focus to the action of the most recently shown snackbar that has one. The shortcut is bound only while such a snackbar is open and never moves focus when the snackbar appears.
