/**
 * Bottom sheets — catalog entry. The modal and standard variants are covered; the nested-scroll example is the
 * same modal sheet with its own bounded `Scroll` inside the sheet.
 */

import type { Entry } from '../../model'

import { BottomSheet, Button, List, ListItem, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { Scroll, signal, Text, View } from 'nsh'

function ModalSheetDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  const pick = signal('No action chosen')

  return (
    <View
      class="relative h-96 w-full overflow-hidden border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <View class="flex-1 items-center justify-center gap-3 px-4">
        <Text style={{
          ...typeStyleFrom(md, 'bodyMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >{pick()}
        </Text>
        <Button
          variant="tonal"
          label="Open sheet"
          onPress={() => open.set(true)}
          testID="demo-sheet-modal-open"
        />
      </View>
      <BottomSheet
        open={open()}
        onDismiss={() => open.set(false)}
        testID="demo-sheet-modal"
      >
        <Text
          class="pb-2"
          style={{
            ...typeStyleFrom(md, 'titleMedium'),
            color: md.sys.color.onSurface(),
          }}
        >Actions
        </Text>
        <List style={{
          borderRadius: md.sys.shape.corner.medium(),
        }}
        >
          <ListItem
            headline="Share"
            leading="share"
            onPress={() => {
              pick.set('Shared')
              open.set(false)
            }}
            testID="demo-sheet-modal-share"
          />
          <ListItem
            headline="Edit"
            leading="edit"
            onPress={() => {
              pick.set('Edited')
              open.set(false)
            }}
            testID="demo-sheet-modal-edit"
          />
          <ListItem
            headline="Delete"
            leading="delete"
            onPress={() => {
              pick.set('Deleted')
              open.set(false)
            }}
            testID="demo-sheet-modal-delete"
          />
        </List>
      </BottomSheet>
    </View>
  )
}

function StandardSheetDemo() {
  const md = useMaterialTheme()
  const pick = signal('Standard dock — inline, no scrim')

  return (
    <View
      class="w-full overflow-hidden border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <View class="items-center gap-1 px-4 py-3">
        <Text
          style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          testID="demo-sheet-standard-status"
        >
          {pick()}
        </Text>
      </View>
      <BottomSheet
        variant="standard"
        open
        onHandlePress={() => pick.set('Handle pressed')}
        testID="demo-sheet-standard"
      >
        <List style={{
          borderRadius: md.sys.shape.corner.medium(),
        }}
        >
          <ListItem
            headline="Archive"
            leading="download"
            onPress={() => pick.set('Archived')}
            testID="demo-sheet-standard-archive"
          />
          <ListItem
            headline="Duplicate"
            leading="add"
            onPress={() => pick.set('Duplicated')}
            testID="demo-sheet-standard-duplicate"
          />
        </List>
      </BottomSheet>
    </View>
  )
}

/**
 * Collapsed peek that still shows one action. The handle block is 22 + 4 + 22
 * and a one-line list row is 56. androidx's 56dp SheetPeekHeight leaves only
 * the handle (guidelines §Behavior: a collapsed sheet keeps a focused set of
 * actions).
 */
const ANCHORED_PEEK = 22 + 4 + 22 + 56

/**
 * The ANCHORED standard dock (R27): `peekHeight` gives the inline dock
 * androidx BottomSheetScaffold's collapsed/expanded anchors — the handle press
 * and a drag toggle them, the body scrolls inside the peek height, and the
 * caller's app bar owns the full-height collapse glyph (guidelines §Standard
 * bottom sheet: the collapse icon lives in the app bar).
 */
function AnchoredStandardSheetDemo() {
  const md = useMaterialTheme()
  const expanded = signal(false)
  return (
    <View
      class="w-full overflow-hidden border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <View class="items-center gap-1 px-4 py-3">
        <Text
          style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          testID="demo-sheet-anchored-status"
        >
          {`Anchored dock — ${expanded()
            ? 'expanded'
            : 'collapsed'}`}
        </Text>
      </View>
      <BottomSheet
        variant="standard"
        open
        peekHeight={ANCHORED_PEEK}
        expanded={expanded()}
        onExpandedChange={next => expanded.set(next)}
        accessibilityLabel="Anchored dock handle"
        testID="demo-sheet-anchored"
      >
        <List style={{
          borderRadius: md.sys.shape.corner.medium(),
        }}
        >
          <ListItem
            headline="Move to folder"
            leading="download"
            onPress={() => expanded.set(true)}
            testID="demo-sheet-anchored-move"
          />
          <ListItem
            headline="Delete"
            leading="delete"
            onPress={() => expanded.set(true)}
            testID="demo-sheet-anchored-delete"
          />
        </List>
      </BottomSheet>
    </View>
  )
}

const NESTED_ROWS = [
  'Inbox',
  'Starred',
  'Snoozed',
  'Sent',
  'Drafts',
  'Archive',
  'Spam',
  'Trash',
  'Labels',
  'Settings',
] as const

function NestedScrollSheetDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  const pick = signal('Nothing picked yet')

  return (
    <View
      class="relative h-96 w-full overflow-hidden border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <View class="flex-1 items-center justify-center gap-3 px-4">
        <Text style={{
          ...typeStyleFrom(md, 'bodyMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >{pick()}
        </Text>
        <Button
          variant="tonal"
          label="Open scrolling sheet"
          onPress={() => open.set(true)}
          testID="demo-sheet-nested-open"
        />
      </View>
      <BottomSheet
        open={open()}
        onDismiss={() => open.set(false)}
        testID="demo-sheet-nested"
      >
        <Text
          class="pb-2"
          style={{
            ...typeStyleFrom(md, 'titleMedium'),
            color: md.sys.color.onSurface(),
          }}
        >Mailboxes
        </Text>
        <Scroll class="h-56" contentClass="gap-0">
          <List style={{
            borderRadius: md.sys.shape.corner.medium(),
          }}
          >
            {NESTED_ROWS.map(row => (
              <ListItem
                headline={row}
                leading="mail"
                onPress={() => {
                  pick.set(`Opened ${row}`)
                  open.set(false)
                }}
                testID={`demo-sheet-nested-${row.toLowerCase()}`}
              />
            ))}
          </List>
        </Scroll>
      </BottomSheet>
    </View>
  )
}

export const entry: Entry = {
  id: 'bottom-sheets',
  section: 'components',
  group: 'Containment',
  title: 'Bottom sheets',
  description: 'Bottom sheets show secondary content anchored to the bottom of the screen.',
  spec: 'components/bottom-sheets',
  examples: [
    {
      id: 'modal',
      title: 'Modal',
      source: 'catalog',
      Demo: ModalSheetDemo,
    },
    {
      id: 'standard',
      title: 'Standard',
      source: 'catalog',
      Demo: StandardSheetDemo,
    },
    {
      id: 'standard-anchored',
      title: 'Standard (peek anchors)',
      source: 'catalog',
      Demo: AnchoredStandardSheetDemo,
    },
    {
      id: 'nested-scroll',
      title: 'Nested scroll',
      source: 'catalog',
      Demo: NestedScrollSheetDemo,
    },
  ],
}
