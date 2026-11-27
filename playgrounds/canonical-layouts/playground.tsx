/**
 * Canonical layouts — the playground: the three canonical layout compositions
 * behind their knobs. `layout` picks one (a branch, so a change needs no
 * remount); `selected` seeds the mailbox the list-detail composition starts on,
 * and that composition owns the selection, so a change remounts it. The pane
 * count, the feed's column count and the width the composition is drawn at all
 * read `windowSize()`: a canonical layout adapts to the window it runs in.
 */

import { computed, signal, Text, View, windowSize } from 'nsh'
import { Button, Card, List, ListItem, typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { choice, definePlayground } from '../kit'
import { entry } from './entry'

/** The M3 breakpoints: a second feed column from expanded, a second pane from medium. */
const MEDIUM = 600
const EXPANDED = 840
/** The stage pads its content by 24pt on each side; the composition is drawn inside that. */
const STAGE_PADDING = 48

interface Mailbox { id: string, title: string, supporting: string, body: string }

const MAILBOXES: Mailbox[] = [
  {
    id: 'inbox',
    title: 'Inbox',
    supporting: '12 unread',
    body: 'Twelve messages are waiting for an answer.',
  },
  {
    id: 'sent',
    title: 'Sent',
    supporting: '2 this week',
    body: 'Messages you sent, neatly filed.',
  },
  {
    id: 'drafts',
    title: 'Drafts',
    supporting: '1 unfinished',
    body: 'A draft is still waiting to be finished.',
  },
  {
    id: 'archive',
    title: 'Archive',
    supporting: 'All done',
    body: 'Everything you archived, out of the way.',
  },
]
const MAILBOX_IDS = MAILBOXES.map(mailbox => mailbox.id)

interface FeedItem { id: string, title: string, body: string }

const FEED: FeedItem[] = [
  {
    id: 'garden',
    title: 'A balcony garden',
    body: 'Four pots, one watering can and a very determined tomato.',
  },
  {
    id: 'radio',
    title: 'The evening radio',
    body: 'A short story about the sounds that carry across a courtyard.',
  },
  {
    id: 'map',
    title: 'A walk without a map',
    body: 'Turning left because the street looks interesting.',
  },
  {
    id: 'recipe',
    title: 'Bread on a Tuesday',
    body: 'A slow rise, a hot oven and the simplest possible lunch.',
  },
]

/** The list pane: the mailboxes, the selected one marked. */
function MailboxList(props: { selected: string, onSelect: (id: string) => void, testID: string }) {
  const md = useMaterialTheme()
  return (
    <View
      class="flex-col gap-1 p-2"
      style={{
        width: 184,
        flexShrink: 0,
        borderWidth: 1,
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
        backgroundColor: md.sys.color.surfaceContainerLow(),
      }}
      testID={props.testID}
    >
      <Text
        class="px-2 pt-1"
        style={{
          ...typeStyleFrom(md, 'labelLarge'),
          color: md.sys.color.onSurfaceVariant(),
        }}
      >
        Mailboxes
      </Text>
      <List>
        {MAILBOXES.map(mailbox => (
          <ListItem
            headline={mailbox.title}
            supporting={mailbox.supporting}
            selected={props.selected === mailbox.id}
            onPress={() => props.onSelect(mailbox.id)}
            testID={`${props.testID}-row-${mailbox.id}`}
          />
        ))}
      </List>
    </View>
  )
}

/** The detail pane: the selected mailbox and the actions a reader takes on it. */
function MailboxDetail(props: { selected: string, onAction: (action: string) => void, testID: string }) {
  const md = useMaterialTheme()
  const mailbox = () => MAILBOXES.find(item => item.id === props.selected) ?? MAILBOXES[0]
  return (
    <Card variant="outlined" class="flex-1" testID={props.testID}>
      <View class="flex-col gap-2">
        <Text
          style={{
            ...typeStyleFrom(md, 'titleLarge'),
            color: md.sys.color.onSurface(),
          }}
        >
          {mailbox().title}
        </Text>
        <Text
          style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
        >
          {mailbox().body}
        </Text>
        <View class="flex-row gap-2">
          <Button variant="tonal" size="sm" label="Open" onPress={() => props.onAction('Open')} testID={`${props.testID}-open`} />
          <Button variant="text" size="sm" label="Mark read" onPress={() => props.onAction('Mark read')} testID={`${props.testID}-mark-read`} />
        </View>
      </View>
    </Card>
  )
}

/**
 * List-detail: two panes from the medium class up, one pane below it — the list,
 * then the selected item's detail with a way back.
 */
function ListDetailLayout(props: {
  selected: string
  twoPane: boolean
  open: boolean
  onSelect: (id: string) => void
  onBack: () => void
  onAction: (action: string) => void
  testID: string
}) {
  return (
    <View class="w-full flex-row items-stretch gap-3">
      <If when={props.twoPane || !props.open}>
        <MailboxList selected={props.selected} onSelect={props.onSelect} testID={`${props.testID}-list`} />
      </If>
      <If when={props.twoPane || props.open}>
        <View class="flex-1 flex-col gap-2">
          <If when={!props.twoPane}>
            <View class="flex-row">
              <Button variant="text" size="sm" label="Back" onPress={props.onBack} testID={`${props.testID}-back`} />
            </View>
          </If>
          <MailboxDetail selected={props.selected} onAction={props.onAction} testID={`${props.testID}-detail`} />
        </View>
      </If>
    </View>
  )
}

/** Supporting pane: the content people came for, beside the actions related to it. */
function SupportingPaneLayout(props: { onAction: (action: string) => void, testID: string }) {
  const md = useMaterialTheme()
  return (
    <View class="w-full flex-row flex-wrap items-stretch gap-3">
      <Card variant="filled" class="flex-1" testID={`${props.testID}-main`}>
        <View class="flex-col gap-2">
          <Text
            style={{
              ...typeStyleFrom(md, 'titleLarge'),
              color: md.sys.color.onSurface(),
            }}
          >
            Design tokens
          </Text>
          <Text
            style={{
              ...typeStyleFrom(md, 'bodyMedium'),
              color: md.sys.color.onSurfaceVariant(),
            }}
          >
            The main pane carries the content people came for. The supporting pane keeps related
            actions and context beside it instead of hiding them behind a menu.
          </Text>
        </View>
      </Card>
      <Card
        variant="outlined"
        style={{ width: 200, flexShrink: 0 }}
        testID={`${props.testID}-supporting`}
      >
        <View class="flex-col gap-2">
          <Text
            style={{
              ...typeStyleFrom(md, 'titleSmall'),
              color: md.sys.color.onSurface(),
            }}
          >
            Related actions
          </Text>
          <Button
            variant="tonal"
            size="sm"
            label="Add to notes"
            onPress={() => props.onAction('Add to notes')}
            testID={`${props.testID}-action`}
          />
        </View>
      </Card>
    </View>
  )
}

/** Feed: one column of cards, two from the expanded class up. */
function FeedLayout(props: { columns: number, testID: string }) {
  const md = useMaterialTheme()
  const columnData = () => props.columns === 1
    ? [FEED]
    : [
        FEED.filter((_, index) => index % 2 === 0),
        FEED.filter((_, index) => index % 2 === 1),
      ]
  return (
    <View class="w-full flex-row items-start gap-3" testID={`${props.testID}-feed`}>
      {columnData().map((column, index) => (
        <View class="flex-1 flex-col gap-3" testID={`${props.testID}-column-${index}`}>
          {column.map(item => (
            <Card
              variant={index === 0
                ? 'filled'
                : 'outlined'}
              testID={`${props.testID}-card-${item.id}`}
            >
              <View class="flex-col gap-1">
                <Text
                  style={{
                    ...typeStyleFrom(md, 'titleMedium'),
                    color: md.sys.color.onSurface(),
                  }}
                >
                  {item.title}
                </Text>
                <Text
                  style={{
                    ...typeStyleFrom(md, 'bodySmall'),
                    color: md.sys.color.onSurfaceVariant(),
                  }}
                >
                  {item.body}
                </Text>
              </View>
            </Card>
          ))}
        </View>
      ))}
    </View>
  )
}

export const playground = definePlayground(entry, {
  knobs: {
    layout: choice(['list-detail', 'supporting-pane', 'feed'], 'list-detail'),
    selected: choice(MAILBOX_IDS, 'inbox', { remount: true }),
  },
  render: (props, ctx) => {
    // The selection is the composition's caller state: a row press moves it and
    // reports it, it never asks the playground to answer.
    const selected = signal(props.selected)
    const open = signal(false)
    const twoPane = computed(() => windowSize().width >= MEDIUM)
    const columns = computed(() => (windowSize().width >= EXPANDED
      ? 2
      : 1))
    // The composition is drawn at its window class's width: a canonical layout
    // fills the room it has, and the stage hugs its content.
    const width = computed(() => {
      const available = windowSize().width
      return (available < MEDIUM
        ? available
        : available < EXPANDED
          ? MEDIUM
          : EXPANDED) - STAGE_PADDING
    })
    const select = (id: string) => {
      selected.set(id)
      open.set(true)
      ctx.emit('onChange', id)
    }
    const action = (name: string) => ctx.emit('onPress', name)
    return (
      <View
        class="flex-col"
        style={{
          width: width(),
        }}
        testID={ctx.testID}
      >
        <If when={props.layout === 'list-detail'}>
          <ListDetailLayout
            selected={selected()}
            twoPane={twoPane()}
            open={open()}
            onSelect={select}
            onBack={() => open.set(false)}
            onAction={action}
            testID={ctx.testID}
          />
        </If>
        <If when={props.layout === 'supporting-pane'}>
          <SupportingPaneLayout onAction={action} testID={ctx.testID} />
        </If>
        <If when={props.layout === 'feed'}>
          <FeedLayout columns={columns()} testID={ctx.testID} />
        </If>
      </View>
    )
  },
})
