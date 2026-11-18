/**
 * App bars — catalog entry.
 *
 * Only top app bars live here; page actions belong to `toolbars` (§2.3).
 * The checklist is the §6 "App bars" list, in order, and the page follows
 * the mirror's `components/app-bars` page (the baseline medium and large
 * bars are superseded by the flexible pair in the expressive update, which
 * is why the flexible pair is a spec row rather than a catalog one).
 *
 * Demos: small / center-aligned and the scroll-collapsing medium / large
 * pair, plus the scroll-behavior closures:
 * adaptive actions (the hub Resizing rule → the library's AppBarRow
 * overflow), the pinned / enter-always scroll behaviors (androidx
 * TopAppBarScrollBehavior driven by a real `Scroll`'s onScroll offset — the
 * nsh scroll-offset contract), the flexible heights (112/120, 136/152 with a
 * subtitle, multi-line headlines), and the custom two-row composition (a
 * chip row under the chrome row).
 */

import type { Entry } from '../../model'

import { Button, Chip, SearchBar, SearchView, TopAppBar, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { createAnimatedValue, Scroll, signal, Text, View } from 'nsh'

function SmallDemo() {
  const md = useMaterialTheme()
  const presses = signal(0)
  return (
    <View class="w-full flex-col gap-3">
      <View
        class="w-full overflow-hidden border"
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
      >
        <TopAppBar
          title="Library"
          leading="menu"
          leadingAccessibilityLabel="Menu"
          leadingTestID="demo-appbar-small-menu"
          onLeadingPress={() => presses.update(n => n + 1)}
          actions={[
            { icon: 'search', accessibilityLabel: 'Search', testID: 'demo-appbar-small-search' },
            { icon: 'more-vert', accessibilityLabel: 'More', testID: 'demo-appbar-small-more' },
          ]}
          testID="demo-appbar-small"
        />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >Menu pressed: {presses()}
      </Text>
    </View>
  )
}

/**
 * Search app bar: a search field in place of the headline. Focusing it
 * opens the search view (guidelines: "Selecting the search bar should
 * open the search view").
 */
function SearchAppBarDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  const query = signal('')
  const picked = signal('none')
  const results = [
    { id: 'inbox', label: 'Inbox' },
    { id: 'files', label: 'Files' },
    { id: 'photos', label: 'Photos' },
  ]
  return (
    <View
      class="relative h-72 w-full overflow-hidden border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <View
        class="w-full flex-row items-center"
        style={{
          height: 64,
          backgroundColor: md.sys.color.surface(),
          paddingLeft: 4,
          paddingRight: 4,
        }}
      >
        <SearchBar
          class="flex-1"
          value={query()}
          onChange={({ value }) => query.set(value)}
          placeholder="Search"
          onFocusChange={(focused) => {
            if (focused)
              open.set(true)
          }}
          testID="demo-appbar-search"
        />
      </View>
      <SearchView
        open={open()}
        onOpenChange={next => open.set(next)}
        layout="fullScreen"
        query={query()}
        onChange={({ value }) => query.set(value)}
        placeholder="Search"
        resultItems={results.map(item => ({
          id: item.id,
          label: item.label,
          onPress: () => {
            picked.set(item.label)
            open.set(false)
          },
        }))}
        testID="demo-appbar-search-view"
      />
      <Text
        class="px-4 py-2"
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
      >
        {open()
          ? 'Search view open'
          : `Picked: ${picked()}`}
      </Text>
    </View>
  )
}

function SmallWithSubtitleDemo() {
  const md = useMaterialTheme()
  return (
    <View
      class="w-full overflow-hidden border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <TopAppBar title="Inbox" subtitle="3 unread messages" testID="demo-appbar-small-subtitle" />
    </View>
  )
}

function CenterAlignedDemo() {
  const md = useMaterialTheme()
  return (
    <View
      class="w-full overflow-hidden border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <TopAppBar
        title="Gallery"
        centerAligned
        leading="menu"
        actions={['search']}
        testID="demo-appbar-center"
      />
    </View>
  )
}

function CenterAlignedWithSubtitleDemo() {
  const md = useMaterialTheme()
  return (
    <View
      class="w-full overflow-hidden border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <TopAppBar
        title="Trips"
        subtitle="4 destinations · 12 days"
        centerAligned
        leading="arrow-back"
        actions={['more-vert']}
        testID="demo-appbar-center-subtitle"
      />
    </View>
  )
}

/**
 * A medium/large bar wired to a demo-owned scroll value through the same
 * `scrollValue` path a real `Scroll` would drive.
 */
function collapsingDemo(size: 'medium' | 'large', title: string, testID: string) {
  return function CollapsingDemo() {
    const md = useMaterialTheme()
    const scroll = createAnimatedValue(0)
    return (
      <View class="w-full flex-col gap-3">
        <View
          class="h-44 w-full overflow-hidden border"
          style={{
            borderRadius: md.sys.shape.corner.medium(),
            borderColor: md.sys.color.outlineVariant(),
          }}
        >
          <TopAppBar
            size={size}
            title={title}
            leading="arrow-back"
            collapseOnScroll
            scrollValue={scroll}
            testID={testID}
          />
        </View>
        <View class="flex-row flex-wrap gap-3">
          <Button label="Scroll down" onPress={() => scroll.set(240)} testID={`${testID}-down`} />
          <Button
            variant="outlined"
            label="Back to top"
            onPress={() => scroll.set(0)}
            testID={`${testID}-up`}
          />
        </View>
        <Text style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          Scrolling past the threshold collapses the bar to the small phase.
        </Text>
      </View>
    )
  }
}

const MediumCollapsingDemo = collapsingDemo('medium', 'Reading list', 'demo-appbar-medium-collapsing')
const LargeCollapsingDemo = collapsingDemo('large', 'Trips', 'demo-appbar-large-collapsing')

/**
 * Adaptive actions: the bar measures its width (onLayout) and moves the
 * trailing actions that do not fit into the overflow Menu — the hub
 * guidelines Resizing rule ("actions … collapse into an overflow menu at
 * smaller window sizes … visible again at larger sizes"). The panel below
 * is deliberately narrow so the behavior is visible without resizing the
 * window.
 */
function AdaptiveActionsDemo() {
  const md = useMaterialTheme()
  const chosen = signal('none')
  const labels = [
    'Search',
    'Share',
    'Favorite',
    'Download',
    'Edit',
    'Delete',
    'Mail',
    'Phone',
    'Camera',
  ]
  return (
    <View class="w-full flex-col gap-3">
      <View
        class="border"
        style={{
          width: 240,
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
      >
        <TopAppBar
          title="Files"
          adaptiveActions
          leading="menu"
          actions={[
            'search',
            'share',
            'favorite',
            'download',
            'edit',
            'delete',
            'mail',
            'phone',
            'camera',
          ]}
          actionLabels={labels}
          onActionPress={index => chosen.set(labels[index] ?? `Action ${index + 1}`)}
          testID="demo-appbar-adaptive"
        />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Overflow choice: {chosen()}
      </Text>
    </View>
  )
}

/**
 * A bar fixed above a real `Scroll`; the scroll's offset is the caller's
 * `scrollOffset`. Pinned keeps the bar in place (androidx PinnedScrollBehavior:
 * it "will stay fixed in place when content is scrolled").
 */
function PinnedOnScrollDemo() {
  const md = useMaterialTheme()
  const offset = signal(0)
  return (
    <View
      class="w-full overflow-hidden border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <TopAppBar
        title="Pinned bar"
        leading="arrow-back"
        scrollBehavior="pinned"
        scrollOffset={offset()}
        testID="demo-appbar-pinned"
      />
      <Scroll
        testID="demo-appbar-pinned-scroll"
        style={{ height: 160 }}
        onScroll={e => offset.set(Math.round(e.offset.y))}
      >
        {Array.from({ length: 20 }).map((_, i) => (
          <Text
            class="px-4 py-2"
            style={{
              ...typeStyleFrom(md, 'bodyMedium'),
              color: md.sys.color.onSurface(),
            }}
          >{`Row ${i + 1}`}
          </Text>
        ))}
      </Scroll>
      <Text
        class="px-4 py-2"
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
      >
        Scrolled {offset()} pt — the bar stays put and fills.
      </Text>
    </View>
  )
}

/**
 * Enter-always: the bar's height follows the offset and re-enters as soon
 * as the content scrolls back up (androidx EnterAlwaysScrollBehavior:
 * "immediately collapse … immediately appear").
 */
function EnterAlwaysDemo() {
  const md = useMaterialTheme()
  const offset = signal(0)
  return (
    <View
      class="w-full overflow-hidden border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <TopAppBar
        title="Enter always"
        leading="arrow-back"
        scrollBehavior="enterAlways"
        scrollOffset={offset()}
        testID="demo-appbar-enter-always"
      />
      <Scroll
        testID="demo-appbar-enter-scroll"
        style={{ height: 160 }}
        onScroll={e => offset.set(Math.round(e.offset.y))}
      >
        {Array.from({ length: 20 }).map((_, i) => (
          <Text
            class="px-4 py-2"
            style={{
              ...typeStyleFrom(md, 'bodyMedium'),
              color: md.sys.color.onSurface(),
            }}
          >{`Row ${i + 1}`}
          </Text>
        ))}
      </Scroll>
      <Text
        class="px-4 py-2"
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
      >
        Scrolled {offset()} pt — scroll up to bring the bar back.
      </Text>
    </View>
  )
}

/**
 * The flexible heights: medium 112 (136 with a subtitle) and large 120
 * (152) with the multi-line headline the hub allows on the flexible bars.
 */
function flexibleDemo(size: 'medium' | 'large', title: string, subtitle: string, testID: string) {
  return function FlexibleDemo() {
    const md = useMaterialTheme()
    return (
      <View
        class="w-full overflow-hidden border"
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
      >
        <TopAppBar size={size} title={title} subtitle={subtitle} leading="menu" actions={['more-vert']} testID={testID} />
      </View>
    )
  }
}

const MediumFlexibleDemo = flexibleDemo(
  'medium',
  'A headline that wraps to a second line',
  'Label large subtitle',
  'demo-appbar-medium-flexible',
)
const LargeFlexibleDemo = flexibleDemo(
  'large',
  'A large flexible headline that wraps',
  'Title medium subtitle',
  'demo-appbar-large-flexible',
)

/**
 * Custom two rows: the bar's chrome row shares the top with a caller row of
 * controls (hub: "Can animate on and off screen with another bar of
 * controls, like a row of chips").
 */
function CustomTwoRowsDemo() {
  const md = useMaterialTheme()
  const selected = signal('Audio')
  const filters = ['Audio', 'Video', 'Docs']
  return (
    <View
      class="w-full overflow-hidden border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <TopAppBar
        title="Downloads"
        leading="arrow-back"
        actions={['search']}
        secondRow={(
          <View class="flex-row flex-wrap gap-2 px-3 pb-2">
            {filters.map(label => (
              <Chip
                label={label}
                selected={selected() === label}
                onPress={() => selected.set(label)}
                testID={`demo-appbar-two-rows-${label.toLowerCase()}`}
              />
            ))}
          </View>
        )}
        testID="demo-appbar-two-rows"
      />
      <Text
        class="px-4 py-2"
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
      >
        Showing {selected()}
      </Text>
    </View>
  )
}

export const entry: Entry = {
  id: 'app-bars',
  section: 'components',
  group: 'Navigation',
  title: 'App bars',
  description:
    'App bars are placed at the top of the screen to help people navigate through a product.',
  spec: 'components/app-bars',
  examples: [
    {
      id: 'search',
      title: 'Search',
      description: 'A search field instead of a headline. Selecting it opens the search view.',
      source: 'catalog',
      Demo: SearchAppBarDemo,
    },
    {
      id: 'small',
      title: 'Small',
      source: 'catalog',
      Demo: SmallDemo,
    },
    {
      id: 'small-with-subtitle',
      title: 'Small with subtitle',
      source: 'catalog',
      Demo: SmallWithSubtitleDemo,
    },
    {
      id: 'center-aligned',
      title: 'Center-aligned',
      source: 'catalog',
      Demo: CenterAlignedDemo,
    },
    {
      id: 'center-aligned-with-subtitle',
      title: 'Center-aligned with subtitle',
      source: 'catalog',
      Demo: CenterAlignedWithSubtitleDemo,
    },
    {
      id: 'adaptive-actions',
      title: 'Adaptive actions',
      description:
        'Trailing actions collapse into an overflow menu when the bar runs out of width, and return at larger sizes.',
      source: 'catalog',
      Demo: AdaptiveActionsDemo,
    },
    {
      id: 'pinned-on-scroll',
      title: 'Pinned on scroll',
      description: 'The bar stays in place while the page scrolls under it.',
      source: 'catalog',
      Demo: PinnedOnScrollDemo,
    },
    {
      id: 'enter-always',
      title: 'Enter-always',
      description: 'The bar collapses with the scroll and re-enters as soon as the page scrolls back up.',
      source: 'catalog',
      Demo: EnterAlwaysDemo,
    },
    {
      id: 'medium-collapsing',
      title: 'Medium collapsing',
      source: 'catalog',
      Demo: MediumCollapsingDemo,
    },
    {
      id: 'large-collapsing',
      title: 'Large collapsing',
      source: 'catalog',
      Demo: LargeCollapsingDemo,
    },
    {
      id: 'medium-flexible',
      title: 'Medium flexible',
      description: 'The expressive medium app bar, which supports multi-line content.',
      source: 'spec',
      Demo: MediumFlexibleDemo,
    },
    {
      id: 'large-flexible',
      title: 'Large flexible',
      description: 'The expressive large app bar, which supports multi-line content.',
      source: 'spec',
      Demo: LargeFlexibleDemo,
    },
    {
      id: 'custom-two-rows',
      title: 'Custom two rows',
      description: 'A bar of controls, like a row of chips, sharing the top with the app bar.',
      source: 'spec',
      Demo: CustomTwoRowsDemo,
    },
  ],
}
