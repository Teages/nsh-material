A dialog interrupts the flow for one decision. `Dialog` is the basic prompt with a headline, body and up to two actions; `FullScreenDialog` owns the surface for a multi-step task.

## Usage

```tsx
import { signal } from 'nsh'
import { Button, Dialog } from 'nsh-material'

function DeleteConfirmation() {
  const open = signal(false)

  return (
    <>
      <Button label="Delete item" onPress={() => open.set(true)} />
      <Dialog
        open={open()}
        headline="Delete item?"
        onDismiss={() => open.set(false)}
        divider
        confirm={{
          label: 'Delete',
          onPress: () => {
            removeItem()
            open.set(false)
          }
        }}
        dismiss={{
          label: 'Cancel',
          onPress: () => open.set(false)
        }}
      >
        This permanently removes the item from your library.
      </Dialog>
    </>
  )
}
```

```tsx
import { signal, Text } from 'nsh'
import { Button, FullScreenDialog } from 'nsh-material'

function EditProfile() {
  const open = signal(false)

  return (
    <>
      <Button label="Edit profile" onPress={() => open.set(true)} />
      <FullScreenDialog
        open={open()}
        headline="Edit profile"
        onDismiss={() => open.set(false)}
        confirm={{
          label: 'Save',
          onPress: () => {
            saveProfile()
            open.set(false)
          }
        }}
      >
        <Text>Profile fields go here.</Text>
      </FullScreenDialog>
    </>
  )
}
```

## Behavior

- The parts are optional: an `icon` above the headline, a `headline`, a body in `children`, a `form` slot below the body and above the actions, an optional `divider`, and the `dismiss`/`confirm` actions at the end of the card.
- The body `children` is styled as supporting text. Put block content — such as fields or other controls — in `form`, not inside the body text.
- No action is legal; the action row and divider are dropped when neither `dismiss` nor `confirm` is passed. An action is `{ label, onPress, disabled? }`.
- The full-screen dialog is full-bleed on compact windows, capped and centered at 560dp on wider ones, with a 56dp header holding the close icon, headline and optional `confirm` text action. Its header confirm should never be disabled and should never open a second dialog; the `divider` under the header is optional. `children` is a plain view, so the caller owns spacing between its blocks.
- The controlled `open` prop drives both variants. A scrim press, Escape, back or swipe calls `onDismiss`; omitting `onDismiss` refuses every dismissal attempt.
- The first interactive element gets focus when the dialog opens. Pass `initialFocus` (a `ViewRef` or a getter returning one) to start on a specific field; otherwise the first action is the default, then the card. `FullScreenDialog` defaults to its close button. `returnFocus` returns keyboard focus to the trigger after the exit finishes.

## Accessibility

- `Dialog` is an `alertdialog` named by its headline; `FullScreenDialog` is a `dialog` named by its headline.
- Icons are decorative and hidden from assistive tech; the headline names the dialog.
- Focus is trapped inside the surface while open, and the initial focus pass follows `initialFocus` as described above.
- Actions are text buttons; the close control is named "Close". Dismissal is only available when `onDismiss` is provided.
