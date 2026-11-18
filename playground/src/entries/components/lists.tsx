/**
 * Lists — catalog entry.
 * All eleven examples have demos:
 * line counts, press, child action, single/multi selection, the segmented
 * variant, the Expressive expand group (md.comp.list.expand through
 * `ListExpandGroup`), the long-press selection mode (the foundation
 * gestures/selection semantics through the ListItem `onLongPress` pass)
 * and swipe-to-dismiss (androidx SwipeToDismissBox semantics through
 * `SwipeToDismiss`).
 */

import type { Entry } from '../../model'

import {
  Button,
  Icon,
  IconButton,
  List,
  ListExpandGroup,
  ListItem,
  SwipeToDismiss,
  typeStyleFrom,
  useMaterialTheme,
} from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

const MAIL = [
  {
    id: 'alice',
    icon: 'person',
    headline: 'Alice Johnson',
    supporting: 'Product designer',
  },
  {
    id: 'mail',
    icon: 'mail',
    headline: 'Welcome aboard',
    supporting: 'Re: design review notes',
  },
  {
    id: 'phone',
    icon: 'phone',
    headline: 'Mom',
    supporting: 'Mobile · (555) 010-1234',
  },
] as const

const SETTINGS = [
  {
    id: 'inbox',
    icon: 'mail',
    headline: 'Inbox',
    supporting: 'Unread messages',
  },
  {
    id: 'starred',
    icon: 'star',
    headline: 'Starred',
    supporting: 'Pinned conversations',
  },
  {
    id: 'archive',
    icon: 'download',
    headline: 'Archive',
    supporting: 'Everything saved',
  },
] as const

function OneLineListDemo() {
  const md = useMaterialTheme()
  return (
    <View class="w-full">
      <List
        class="overflow-hidden border"
        style={{
          borderColor: md.sys.color.outlineVariant(),
        }}
      >
        <ListItem headline="Inbox" leading="mail" testID="demo-list-oneline-inbox" />
        <ListItem headline="Starred" leading="star" testID="demo-list-oneline-starred" />
        <ListItem headline="Archive" leading="download" testID="demo-list-oneline-archive" />
      </List>
    </View>
  )
}

function TwoLineListDemo() {
  const md = useMaterialTheme()
  return (
    <View class="w-full">
      <List
        class="overflow-hidden border"
        style={{
          borderColor: md.sys.color.outlineVariant(),
        }}
      >
        <Each of={MAIL} key={item => item.id}>
          {item => (
            <ListItem
              headline={item().headline}
              supporting={item().supporting}
              leading={item().icon}
              testID={`demo-list-twoline-${item().id}`}
            />
          )}
        </Each>
      </List>
    </View>
  )
}

function ThreeLineListDemo() {
  const md = useMaterialTheme()
  return (
    <View class="w-full">
      <List
        class="overflow-hidden border"
        style={{
          borderColor: md.sys.color.outlineVariant(),
        }}
      >
        <ListItem
          overline="Overline"
          headline="Three-line row"
          supporting="Overline, headline and supporting text"
          trailingText="9:41"
          leading="star"
          testID="demo-list-threeline"
        />
        <ListItem
          overline="Updates"
          headline="Another three-line row"
          supporting="The row grows to the 88dp height"
          trailingText="Now"
          leading="bell"
          testID="demo-list-threeline-2"
        />
      </List>
    </View>
  )
}

function ClickableListDemo() {
  const md = useMaterialTheme()
  const pressed = signal('nothing yet')

  return (
    <View class="w-full flex-col gap-3">
      <List
        class="overflow-hidden border"
        style={{
          borderColor: md.sys.color.outlineVariant(),
        }}
      >
        <Each of={MAIL} key={item => item.id}>
          {item => (
            <ListItem
              headline={item().headline}
              supporting={item().supporting}
              leading={item().icon}
              onPress={() => pressed.set(item().headline)}
              testID={`demo-list-clickable-${item().id}`}
            />
          )}
        </Each>
      </List>
      <Text
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        testID="demo-list-clickable-status"
      >
        Last pressed: {pressed()}
      </Text>
    </View>
  )
}

function ChildActionListDemo() {
  const md = useMaterialTheme()
  const rowPresses = signal(0)
  const actionPresses = signal(0)

  return (
    <View class="w-full flex-col gap-3">
      <List
        class="overflow-hidden border"
        style={{
          borderColor: md.sys.color.outlineVariant(),
        }}
      >
        <ListItem
          headline="Download report"
          supporting="Press the row or the trailing action"
          leading="download"
          trailing={(
            <IconButton
              variant="standard"
              size="md"
              icon="star"
              accessibilityLabel="Star report"
              onPress={() => actionPresses.update(n => n + 1)}
              testID="demo-list-child-action"
            />
          )}
          onPress={() => rowPresses.update(n => n + 1)}
          testID="demo-list-child-row"
        />
      </List>
      <Text
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        testID="demo-list-child-row-presses"
      >
        Row pressed {rowPresses()} times
      </Text>
      <Text
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        testID="demo-list-child-action-presses"
      >
        Action pressed {actionPresses()} times
      </Text>
    </View>
  )
}

function SingleSelectionListDemo() {
  const md = useMaterialTheme()
  const selected = signal('inbox')

  return (
    <View class="w-full flex-col gap-3">
      <List
        selectionMode="single"
        accessibilityLabel="Choose a setting"
        class="overflow-hidden border"
        style={{
          borderColor: md.sys.color.outlineVariant(),
        }}
      >
        <Each of={SETTINGS} key={item => item.id}>
          {item => (
            <ListItem
              headline={item().headline}
              supporting={item().supporting}
              leading={item().icon}
              selected={selected() === item().id}
              onPress={() => selected.set(item().id)}
              testID={`demo-list-single-${item().id}`}
            />
          )}
        </Each>
      </List>
      <Text
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        testID="demo-list-single-status"
      >
        Selected: {selected()}
      </Text>
    </View>
  )
}

function MultiSelectionListDemo() {
  const md = useMaterialTheme()
  const chosen = signal<string[]>(['inbox'])

  const toggle = (id: string) => {
    chosen.update(list =>
      list.includes(id)
        ? list.filter(entry => entry !== id)
        : [...list, id],
    )
  }

  return (
    <View class="w-full flex-col gap-3">
      <List
        selectionMode="multiple"
        accessibilityLabel="Choose settings"
        class="overflow-hidden border"
        style={{
          borderColor: md.sys.color.outlineVariant(),
        }}
      >
        <Each of={SETTINGS} key={item => item.id}>
          {item => (
            <ListItem
              headline={item().headline}
              supporting={item().supporting}
              leading={item().icon}
              selected={chosen().includes(item().id)}
              onPress={() => toggle(item().id)}
              testID={`demo-list-multi-${item().id}`}
            />
          )}
        </Each>
      </List>
      <Text
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        testID="demo-list-multi-status"
      >
        {chosen().length} selected: {chosen().join(', ')}
      </Text>
    </View>
  )
}

function SegmentedListDemo() {
  const md = useMaterialTheme()
  return (
    <View class="w-full">
      <List
        variant="segmented"
        class="overflow-hidden border"
        style={{
          borderColor: md.sys.color.outlineVariant(),
        }}
        testID="demo-list-segmented"
      >
        <ListItem headline="Segment A" testID="demo-list-segmented-a" />
        <ListItem headline="Segment B" trailingText="ALT" testID="demo-list-segmented-b" />
      </List>
    </View>
  )
}

/**
 * The expand interaction (md.comp.list.expand): a segmented list whose
 * folder-like group reveals its children.
 */
function SegmentedExpansionListDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  const picked = signal('none')

  return (
    <View class="w-full flex-col gap-3">
      <List
        variant="segmented"
        class="overflow-hidden border"
        style={{
          borderColor: md.sys.color.outlineVariant(),
        }}
        testID="demo-list-expand-list"
      >
        <ListItem headline="Pictures" leading="image" testID="demo-list-expand-pictures" />
        <ListExpandGroup
          headline="Downloads"
          supporting="Reveal the folder"
          leading="download"
          expanded={open()}
          onExpandedChange={open.set}
          testID="demo-list-expand-group"
        >
          <ListItem
            headline="Documents"
            onPress={() => picked.set('Documents')}
            testID="demo-list-expand-documents"
          />
          <ListItem
            headline="Movies"
            onPress={() => picked.set('Movies')}
            testID="demo-list-expand-movies"
          />
        </ListExpandGroup>
      </List>
      <Text
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        testID="demo-list-expand-status"
      >
        Folder {open()
          ? 'open'
          : 'closed'}
        {open()
          ? ` · last: ${picked()}`
          : ''}
      </Text>
    </View>
  )
}

/**
 * The long-press selection mode (hub docs/foundations/interaction/
 * selection.md): a long press selects the row and enters the mode; taps
 * toggle rows; the mode exits through the toolbar action or by
 * unselecting everything.
 */
function LongPressModeListDemo() {
  const md = useMaterialTheme()
  const mode = signal(false)
  const chosen = signal<string[]>([])
  const tapped = signal('none')

  const enterMode = (id: string) => {
    mode.set(true)
    chosen.update(all => (all.includes(id)
      ? all
      : [...all, id]))
  }
  const toggleInMode = (id: string) => {
    chosen.update(all =>
      all.includes(id)
        ? all.filter(other => other !== id)
        : [...all, id],
    )
    // "To exit a selection mode, tap each selected item until they're
    // unselected."
    if (chosen().length === 0)
      mode.set(false)
  }
  const exitMode = () => {
    // "…or tap an action on the toolbar."
    mode.set(false)
    chosen.set([])
  }

  return (
    <View class="w-full flex-col gap-3">
      <If when={mode()}>
        <View class="flex-row items-center justify-between" testID="demo-list-mode-bar">
          <Text style={{
            ...typeStyleFrom(md, 'bodySmall'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >
            {chosen().length} selected
          </Text>
          <IconButton
            variant="standard"
            icon="close"
            accessibilityLabel="Exit selection mode"
            onPress={exitMode}
            testID="demo-list-mode-exit"
          />
        </View>
      </If>
      <List
        class="overflow-hidden border"
        style={{
          borderColor: md.sys.color.outlineVariant(),
        }}
        testID="demo-list-mode-list"
      >
        <Each of={MAIL} key={item => item.id}>
          {item => (
            <ListItem
              headline={item().headline}
              supporting={item().supporting}
              leading={item().icon}
              selected={mode() && chosen().includes(item().id)}
              trailing={mode() && chosen().includes(item().id)
                ? 'check-circle'
                : undefined}
              onPress={() =>
                mode()
                  ? toggleInMode(item().id)
                  : tapped.set(item().headline)}
              onLongPress={() => enterMode(item().id)}
              testID={`demo-list-mode-${item().id}`}
            />
          )}
        </Each>
      </List>
      <Text
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        testID="demo-list-mode-status"
      >
        Mode {mode()
          ? 'on'
          : 'off'} · picked: {chosen().join(', ') || 'none'} · last tapped:{' '}
        {tapped()}
      </Text>
    </View>
  )
}

/**
 * Swipe-to-dismiss (androidx SwipeToDismissBox): the delete background is
 * the caller slot; a horizontal fling slides the row off and removes it
 * from the list.
 */
function SwipeDismissListDemo() {
  const md = useMaterialTheme()
  const rows = signal(MAIL.map(mail => mail.id))
  const dismissed = signal('none')

  const meta = (id: string) => MAIL.find(mail => mail.id === id)!

  return (
    <View class="w-full flex-col gap-3">
      <List
        class="overflow-hidden border"
        style={{
          borderColor: md.sys.color.outlineVariant(),
        }}
        testID="demo-list-swipe-list"
      >
        <Each of={rows()} key={id => id}>
          {id => (
            <SwipeToDismiss
              testID={`demo-list-swipe-${id()}`}
              background={(
                <View class="flex-row items-center" style={{ gap: 8 }}>
                  <Icon name="delete" size={20} color={md.sys.color.onSurfaceVariant()} />
                  <Text style={{
                    ...typeStyleFrom(md, 'bodySmall'),
                    color: md.sys.color.onSurfaceVariant(),
                  }}
                  >Dismiss
                  </Text>
                </View>
              )}
              onDismiss={(direction) => {
                dismissed.set(`${meta(id()).headline} · ${direction}`)
                rows.update(all => all.filter(other => other !== id()))
              }}
            >
              <ListItem
                headline={meta(id()).headline}
                supporting={meta(id()).supporting}
                leading={meta(id()).icon}
                testID={`demo-list-swipe-row-${id()}`}
              />
            </SwipeToDismiss>
          )}
        </Each>
      </List>
      <Text
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        testID="demo-list-swipe-status"
      >
        {rows().length} left · last dismissed: {dismissed()}
      </Text>
    </View>
  )
}

/**
 * The BASELINE-ONLY dragged state (lists/specs.md "Color › Dragged (baseline
 * only)"): the caller owns the reorder gesture and tells the row when it is
 * being dragged; the expressive set has no dragged rows, so this demo uses the
 * baseline list. A toggle stands in for the drag for the visual tool
 * (`tools/catalog-visual.mts`).
 */
function DraggedListDemo() {
  const md = useMaterialTheme()
  const dragging = signal(true)
  return (
    <View class="w-full flex-col gap-3">
      <List
        variant="baseline"
        class="border"
        style={{
          borderColor: md.sys.color.outlineVariant(),
          // Room for the level-4 shadow and the selected row's 16dp corners
          // to clear the card edge (the list must not clip them).
          padding: 16,
          overflow: 'visible',
        }}
      >
        <ListItem
          headline="Dragged row"
          supporting="Caller-driven dragged state"
          leading="download"
          dragged={dragging()}
          testID="demo-list-dragged-row"
        />
        <ListItem
          headline="Selected dragged row"
          supporting="Reads the selected dragged pair"
          leading="star"
          selected
          dragged={dragging()}
          testID="demo-list-dragged-selected"
        />
        <ListItem headline="Rest row" supporting="Its neighbour" leading="mail" testID="demo-list-dragged-rest" />
      </List>
      <Button
        variant="tonal"
        label={dragging()
          ? 'Stop dragging'
          : 'Start dragging'}
        onPress={() => dragging.update(v => !v)}
        testID="demo-list-dragged-toggle"
      />
    </View>
  )
}

export const entry: Entry = {
  id: 'lists',
  section: 'components',
  group: 'Containment',
  title: 'Lists',
  description: 'Lists are continuous, vertical indexes of text or images.',
  spec: 'components/lists',
  examples: [
    {
      id: 'one-line',
      title: 'One-line',
      source: 'catalog',
      Demo: OneLineListDemo,
    },
    {
      id: 'two-line',
      title: 'Two-line',
      source: 'catalog',
      Demo: TwoLineListDemo,
    },
    {
      id: 'three-line',
      title: 'Three-line',
      source: 'catalog',
      Demo: ThreeLineListDemo,
    },
    {
      id: 'clickable',
      title: 'Clickable',
      source: 'catalog',
      Demo: ClickableListDemo,
    },
    {
      id: 'clickable-with-child-action',
      title: 'Clickable with child action',
      source: 'catalog',
      Demo: ChildActionListDemo,
    },
    {
      id: 'single-selection',
      title: 'Single selection',
      source: 'catalog',
      Demo: SingleSelectionListDemo,
    },
    {
      id: 'multi-selection',
      title: 'Multi selection',
      source: 'catalog',
      Demo: MultiSelectionListDemo,
    },
    {
      id: 'segmented',
      title: 'Segmented',
      source: 'spec',
      Demo: SegmentedListDemo,
    },
    {
      id: 'segmented-with-expansion',
      title: 'Segmented with expansion',
      source: 'spec',
      Demo: SegmentedExpansionListDemo,
    },
    {
      id: 'long-press-mode-change',
      title: 'Long-press mode change',
      source: 'spec',
      Demo: LongPressModeListDemo,
    },
    {
      id: 'swipe-to-dismiss',
      title: 'Swipe to dismiss',
      source: 'spec',
      Demo: SwipeDismissListDemo,
    },
    {
      id: 'dragged-baseline',
      title: 'Dragged row (baseline)',
      source: 'spec',
      Demo: DraggedListDemo,
    },
  ],
}
