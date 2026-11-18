/**
 * Search — catalog entry.
 *
 * SearchBar (the unfocused entry pill) and SearchView in both focused
 * layouts: full-screen and docked.
 * Each focused view mounts inside its own relative, clipped stage so its
 * absolute surface resolves against the stage.
 */

import type { Entry } from '../../model'

import { Button, Icon, List, ListItem, SearchBar, SearchView, stateLayerOpacityFrom, typeStyleFrom, useMaterialTheme, withAlpha } from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

const PLANETS = [
  {
    id: 'mercury',
    name: 'Mercury',
    note: 'Closest to the Sun',
    role: 'onSurfaceVariant',
  },
  {
    id: 'venus',
    name: 'Venus',
    note: 'Hottest atmosphere',
    role: 'primary',
  },
  {
    id: 'earth',
    name: 'Earth',
    note: 'Home of nsh',
    role: 'tertiary',
  },
  {
    id: 'mars',
    name: 'Mars',
    note: 'The red planet',
    role: 'error',
  },
] as const

function SearchBarDemo() {
  const md = useMaterialTheme()
  const query = signal('')
  const picked = signal('Tap a planet')
  const matches = () => {
    const q = query().trim().toLowerCase()
    return PLANETS.filter(p => p.name.toLowerCase().includes(q))
  }
  return (
    <View class="flex-col gap-4">
      <SearchBar
        value={query()}
        onChange={({ value }) => query.set(value)}
        placeholder="Search planets"
        testID="demo-search-bar"
      />
      <List
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
        class="overflow-hidden border"
      >
        <Each of={matches()} key={p => p.id}>
          {p => (
            <ListItem
              headline={p().name}
              supporting={p().note}
              leading={(
                <View class="h-10 w-10 items-center justify-center">
                  <Icon name="star" size={24} color={md.sys.color[p().role]()} />
                </View>
              )}
              onPress={() => picked.set(p().name)}
              testID={`demo-search-bar-item-${p().id}`}
            />
          )}
        </Each>
      </List>
      <Text
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        testID="demo-search-bar-status"
      >
        {`${matches().length} of ${PLANETS.length} planets · ${picked()}`}
      </Text>
    </View>
  )
}

function SearchViewDemo(props: { layout: 'fullScreen' | 'docked', testID: string }) {
  const md = useMaterialTheme()
  const open = signal(false)
  const query = signal('')
  const picked = signal('Tap a result')
  const matches = () => {
    const q = query().trim().toLowerCase()
    return PLANETS.filter(p => p.name.toLowerCase().includes(q))
  }
  return (
    <View
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
      class="relative h-96 w-full overflow-hidden border"
    >
      <View class="flex-1 flex-col items-center justify-center gap-3 px-4">
        <Text
          style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurfaceVariant(),
            textAlign: 'center',
          }}
          testID={`${props.testID}-status`}
        >
          {`${open()
            ? 'Search view open'
            : 'Search view closed'} · ${picked()}`}
        </Text>
        {/* Button sets alignSelf flex-start, which pins it to the stage's
            leading edge. A hug-width slot lets the column's items-center
            place the control under the caption. */}
        <View>
          <Button
            variant="tonal"
            label="Open search"
            onPress={() => open.set(true)}
            testID={`${props.testID}-open`}
          />
        </View>
      </View>
      <SearchView
        open={open()}
        onOpenChange={next => open.set(next)}
        layout={props.layout}
        query={query()}
        onChange={({ value }) => query.set(value)}
        placeholder="Search planets"
        results={(
          <View class="flex-col">
            <If when={matches().length === 0}>
              <Text
                style={{
                  ...typeStyleFrom(md, 'bodyMedium'),
                  color: md.sys.color.onSurfaceVariant(),
                }}
                class="p-4"
              >
                No planets match “{query()}”
              </Text>
            </If>
            <Each of={matches()} key={p => p.id}>
              {p => (
                <View
                  role="button"
                  accessibilityLabel={p().name}
                  onPress={() => picked.set(p().name)}
                  testID={`${props.testID}-item-${p().id}`}
                  style={{
                    minHeight: 72,
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingLeft: 16,
                    paddingRight: 16,
                    columnGap: 16,
                  }}
                  hoverStyle={{
                    backgroundColor: withAlpha(
                      md.sys.color.onSurface(),
                      stateLayerOpacityFrom(md, 'hover'),
                    ),
                  }}
                  focusStyle={{
                    backgroundColor: withAlpha(
                      md.sys.color.onSurface(),
                      stateLayerOpacityFrom(md, 'focus'),
                    ),
                  }}
                >
                  <View class="h-10 w-10 items-center justify-center">
                    <Icon name="star" size={24} color={md.sys.color[p().role]()} />
                  </View>
                  <View class="min-w-0 flex-1 flex-col">
                    <Text style={{
                      ...typeStyleFrom(md, 'bodyLarge'),
                      color: md.sys.color.onSurface(),
                    }}
                    >
                      {p().name}
                    </Text>
                    <Text style={{
                      ...typeStyleFrom(md, 'bodyMedium'),
                      color: md.sys.color.onSurfaceVariant(),
                    }}
                    >
                      {p().note}
                    </Text>
                  </View>
                </View>
              )}
            </Each>
          </View>
        )}
        testID={props.testID}
      />
    </View>
  )
}

function FullScreenSearchViewDemo() {
  return <SearchViewDemo layout="fullScreen" testID="demo-searchview-full" />
}

function DockedSearchViewDemo() {
  return <SearchViewDemo layout="docked" testID="demo-searchview-docked" />
}

export const entry: Entry = {
  id: 'search',
  section: 'components',
  group: 'Text inputs',
  title: 'Search',
  description: 'Search lets people enter a keyword or phrase to find relevant information.',
  spec: 'components/search',
  examples: [
    {
      id: 'search-bar',
      title: 'Search bar',
      source: 'catalog',
      Demo: SearchBarDemo,
    },
    {
      id: 'full-screen-search-view',
      title: 'Full-screen search view',
      source: 'catalog',
      Demo: FullScreenSearchViewDemo,
    },
    {
      id: 'docked-search-view',
      title: 'Docked search view',
      source: 'catalog',
      Demo: DockedSearchViewDemo,
    },
  ],
}
