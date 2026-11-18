/**
 * Dialogs — catalog entry.
 * Basic + icon actions plus a custom-content form pattern. Full-screen
 * rides the library's `FullScreenDialog` (the hub's second dialog set,
 * md.comp.full-screen-dialog): full-bleed surface, 56dp header with the
 * close (X) icon on the start and a Save text action on the end.
 */

import type { InputRef } from 'nsh'
import type { Entry } from '../../model'

import {
  Button,
  Dialog,
  FullScreenDialog,
  TextField,
  typeStyleFrom,
  useMaterialTheme,
} from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

function BasicDialogDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  const result = signal('Nothing deleted yet')

  return (
    <View
      class="relative h-80 w-full overflow-hidden border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <View class="flex-1 items-center justify-center gap-3 px-4">
        <Text
          style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          testID="demo-dialog-basic-result"
        >
          {result()}
        </Text>
        <Button
          variant="tonal"
          label="Show dialog"
          onPress={() => open.set(true)}
          style={{ alignSelf: 'center' }}
          testID="demo-dialog-basic-open"
        />
      </View>
      <Dialog
        open={open()}
        onDismiss={() => open.set(false)}
        headline="Delete item?"
        divider
        confirm={{
          label: 'Delete',
          onPress: () => {
            result.set('Item deleted')
            open.set(false)
          },
        }}
        dismiss={{
          label: 'Cancel',
          onPress: () => {
            result.set('Cancelled — item kept')
            open.set(false)
          },
        }}
        testID="demo-dialog-basic"
      >
        This permanently removes the item from your library. This cannot be undone.
      </Dialog>
    </View>
  )
}

function IconDialogDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  const result = signal('Nothing shared yet')

  return (
    <View
      class="relative h-80 w-full overflow-hidden border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <View class="flex-1 items-center justify-center gap-3 px-4">
        <Text
          style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          testID="demo-dialog-icon-result"
        >
          {result()}
        </Text>
        <Button
          variant="tonal"
          label="Show icon dialog"
          onPress={() => open.set(true)}
          style={{ alignSelf: 'center' }}
          testID="demo-dialog-icon-open"
        />
      </View>
      <Dialog
        open={open()}
        onDismiss={() => open.set(false)}
        icon="share"
        headline="Share this item?"
        confirm={{
          label: 'Share',
          onPress: () => {
            result.set('Shared')
            open.set(false)
          },
        }}
        dismiss={{
          label: 'Cancel',
          onPress: () => open.set(false),
        }}
        testID="demo-dialog-icon"
      >
        Anyone with the link will be able to view this item.
      </Dialog>
    </View>
  )
}

function CustomContentDialogDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  const name = signal('')
  // The dialog's first interactive element: the form's field (the open pass
  // focuses it — accessibility.md §Initial focus).
  let nameField: InputRef | undefined
  const saved = signal('No name saved')

  return (
    <View
      class="relative h-96 w-full overflow-hidden border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <View class="flex-1 items-center justify-center gap-3 px-4">
        <Text
          style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          testID="demo-dialog-custom-result"
        >
          {saved()}
        </Text>
        <Button
          variant="tonal"
          label="Edit profile"
          onPress={() => open.set(true)}
          style={{ alignSelf: 'center' }}
          testID="demo-dialog-custom-open"
        />
      </View>
      <Dialog
        open={open()}
        onDismiss={() => open.set(false)}
        headline="Edit profile"
        form={(
          <TextField
            variant="outlined"
            label="Display name"
            value={name()}
            inputRef={node => (nameField = node)}
            onChange={({ value }) => name.set(value)}
            testID="demo-dialog-custom-field"
          />
        )}
        initialFocus={() => nameField}
        confirm={{
          label: 'Save',
          onPress: () => {
            saved.set(name().length > 0
              ? `Saved “${name()}”`
              : 'Name is empty')
            open.set(false)
          },
        }}
        dismiss={{
          label: 'Cancel',
          onPress: () => open.set(false),
        }}
        testID="demo-dialog-custom"
      >
        Block content goes in the dialog's form slot, above the actions.
      </Dialog>
    </View>
  )
}

function FullScreenDialogDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  const name = signal('')
  const saved = signal('No profile saved')

  return (
    <View
      class="relative h-96 w-full overflow-hidden border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <View class="flex-1 items-center justify-center gap-3 px-4">
        <Text
          style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          testID="demo-dialog-fullscreen-result"
        >
          {saved()}
        </Text>
        <Button
          variant="tonal"
          label="Edit profile"
          onPress={() => open.set(true)}
          style={{ alignSelf: 'center' }}
          testID="demo-dialog-fullscreen-open"
        />
      </View>
      <FullScreenDialog
        open={open()}
        onDismiss={() => open.set(false)}
        headline="Edit profile"
        divider
        confirm={{
          label: 'Save',
          onPress: () => {
            saved.set(name().length > 0
              ? `Saved “${name()}”`
              : 'Name is empty')
            open.set(false)
          },
        }}
        testID="demo-dialog-fullscreen"
      >
        <View class="flex-col gap-2">
          <TextField
            variant="outlined"
            label="Display name"
            value={name()}
            onChange={({ value }) => name.set(value)}
            testID="demo-dialog-fullscreen-field"
          />
          <Text style={{
            ...typeStyleFrom(md, 'bodySmall'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >
            Full-screen dialogs host multi-step tasks — the close icon and Save live in the header.
          </Text>
        </View>
      </FullScreenDialog>
    </View>
  )
}

export const entry: Entry = {
  id: 'dialogs',
  section: 'components',
  group: 'Containment',
  title: 'Dialogs',
  description: 'Dialogs provide important prompts in a user flow.',
  spec: 'components/dialogs',
  examples: [
    {
      id: 'basic',
      title: 'Basic',
      source: 'catalog',
      Demo: BasicDialogDemo,
    },
    {
      id: 'with-icon',
      title: 'With icon',
      source: 'catalog',
      Demo: IconDialogDemo,
    },
    {
      id: 'custom-content',
      title: 'Custom content',
      source: 'catalog',
      Demo: CustomContentDialogDemo,
    },
    {
      id: 'full-screen',
      title: 'Full-screen',
      source: 'spec',
      Demo: FullScreenDialogDemo,
    },
  ],
}
