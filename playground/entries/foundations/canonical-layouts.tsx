/**
 * Canonical layouts — catalog entry.
 *
 * List-detail is a real two-pane selection: the list drives a signal and the
 * detail pane follows it. Supporting pane shows a main content pane beside a
 * supporting action pane. Feed renders the same cards in one column below
 * 840pt and two columns at expanded widths, read reactively from
 * `windowSize()` (the canonical-layout rule this example documents).
 */

import type { CardVariant } from '@teages/native-shell-material'

import type { Entry } from '../../model'
import { Button, Card, List, ListItem, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { computed, signal, Text, View, windowSize } from 'nsh'

interface InboxItem { id: string, title: string, supporting: string, body: string }

const INBOX: InboxItem[] = [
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

function ListDetailDemo() {
  const md = useMaterialTheme()
  const selected = signal('inbox')
  const current = () => INBOX.find(item => item.id === selected()) ?? INBOX[0]

  return (
    <View class="w-full flex-row items-stretch gap-3">
      <View
        class="flex-col gap-1 border p-2"
        style={{
          width: 168,
          flexShrink: 0,
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
          backgroundColor: md.sys.color.surfaceContainerLow(),
        }}
        testID="demo-canonical-list-pane"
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
          {INBOX.map(item => (
            <ListItem
              headline={item.title}
              supporting={item.supporting}
              selected={selected() === item.id}
              onPress={() => selected.set(item.id)}
              testID={`demo-canonical-item-${item.id}`}
            />
          ))}
        </List>
      </View>
      <Card variant="outlined" class="flex-1" testID="demo-canonical-detail-pane">
        <View class="flex-col gap-2">
          <Text
            style={{
              ...typeStyleFrom(md, 'titleLarge'),
              color: md.sys.color.onSurface(),
            }}
            testID="demo-canonical-detail-title"
          >
            {current().title}
          </Text>
          <Text
            style={{
              ...typeStyleFrom(md, 'bodyMedium'),
              color: md.sys.color.onSurfaceVariant(),
            }}
            testID="demo-canonical-detail-body"
          >
            {current().body}
          </Text>
          <View class="flex-row gap-2">
            <Button variant="tonal" size="sm" label="Open" />
            <Button variant="text" size="sm" label="Mark read" />
          </View>
        </View>
      </Card>
    </View>
  )
}

function SupportingPaneDemo() {
  const md = useMaterialTheme()
  const additions = signal(0)

  return (
    <View class="w-full flex-row flex-wrap items-stretch gap-3">
      <Card variant="filled" class="flex-1" testID="demo-canonical-main-pane">
        <View class="flex-col gap-2">
          <Text style={{
            ...typeStyleFrom(md, 'titleLarge'),
            color: md.sys.color.onSurface(),
          }}
          >
            Design tokens
          </Text>
          <Text style={{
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
        testID="demo-canonical-supporting-pane"
      >
        <View class="flex-col gap-2">
          <Text style={{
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
            testID="demo-canonical-supporting-action"
            onPress={() => additions.update(n => n + 1)}
          />
          <Text
            style={{
              ...typeStyleFrom(md, 'bodySmall'),
              color: md.sys.color.onSurfaceVariant(),
            }}
            testID="demo-canonical-supporting-count"
          >
            {`Added ${additions()} ${additions() === 1
              ? 'time'
              : 'times'}`}
          </Text>
        </View>
      </Card>
    </View>
  )
}

interface FeedItem { id: string, title: string, body: string, variant: CardVariant }

const FEED: FeedItem[] = [
  {
    id: 'garden',
    title: 'A balcony garden',
    body: 'Four pots, one watering can and a very determined tomato.',
    variant: 'filled',
  },
  {
    id: 'radio',
    title: 'The evening radio',
    body: 'A short story about the sounds that carry across a courtyard.',
    variant: 'elevated',
  },
  {
    id: 'map',
    title: 'A walk without a map',
    body: 'Turning left because the street looks interesting.',
    variant: 'outlined',
  },
  {
    id: 'recipe',
    title: 'Bread on a Tuesday',
    body: 'A slow rise, a hot oven and the simplest possible lunch.',
    variant: 'filled',
  },
]

function FeedDemo() {
  const md = useMaterialTheme()
  // The canonical feed reflows at the expanded breakpoint; the read stays
  // inside JSX through `columns()`, so a resize updates the column count.
  const columns = computed(() => (windowSize().width >= 840
    ? 2
    : 1))
  const columnData = computed<FeedItem[][]>(() =>
    columns() === 1
      ? [FEED]
      : [
          FEED.filter((_, index) => index % 2 === 0),
          FEED.filter((_, index) => index % 2 === 1),
        ],
  )

  return (
    <View class="w-full flex-col gap-3">
      <Text
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        testID="demo-canonical-feed-columns"
      >
        {`Columns: ${columns()}`}
      </Text>
      <View class="w-full flex-row items-start gap-3">
        {columnData().map((column, index) => (
          <View class="flex-1 flex-col gap-3" testID={`demo-canonical-feed-column-${index}`}>
            {column.map(item => (
              <Card variant={item.variant} testID={`demo-canonical-feed-${item.id}`}>
                <View class="flex-col gap-1">
                  <Text style={{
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
    </View>
  )
}

export const entry: Entry = {
  id: 'canonical-layouts',
  section: 'foundations',
  group: 'Layout',
  title: 'Canonical layouts',
  description:
    'Canonical layouts adapt one content model to every window size, from a single pane to a list and a detail pane side by side.',
  spec: 'foundations/layout/canonical-examples',
  examples: [
    {
      id: 'list-detail',
      title: 'List-detail',
      description: 'A list and the selected item\'s detail shown side by side on wide windows.',
      source: 'spec',
      Demo: ListDetailDemo,
    },
    {
      id: 'supporting-pane',
      title: 'Supporting pane',
      description: 'A main pane with a supporting pane for related actions or context.',
      source: 'spec',
      Demo: SupportingPaneDemo,
    },
    {
      id: 'feed',
      title: 'Feed',
      description: 'A scrolling feed of cards that reflows into columns on wider windows.',
      source: 'spec',
      Demo: FeedDemo,
    },
  ],
}
