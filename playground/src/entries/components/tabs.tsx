/**
 * Tabs — catalog entry.
 *
 * Primary/secondary rows, stacked icon rows, the leading-icon composition
 * and both scrollable rows.
 * "Custom indicator" drives the library's `indicator` slot (androidx
 * `indicator`/TabIndicatorScope): a caller-drawn fully-rounded pill at
 * half the selected tab's width, positioned from the measured tab frames.
 */

import type { TabItem, TabsVariant } from '@teages/native-shell-material'

import type { Entry } from '../../model'
import { Tabs, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

const TEXT_ITEMS: TabItem[] = [
  { id: 'home', label: 'Home' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'profile', label: 'Profile' },
]

const ICON_ITEMS: TabItem[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'favorites', label: 'Favorites', icon: 'favorite' },
  { id: 'profile', label: 'Profile', icon: 'person' },
]

/**
 * A folded map (guidelines §Icon: the glyph should say what the tab opens).
 * The built-in set has no map, so this is a 24-grid stroke asset tinted with
 * the tab's icon color, the same weight as the stroke icons beside it.
 */
const MAP_ICON = {
  width: 24,
  height: 24,
  body: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" d="M9 4.5 4 6.5V19.5L9 17.5 15 19.5 20 17.5V4.5L15 6.5 9 4.5zM9 4.5V17.5M15 6.5V19.5"/>',
}

const LEADING_ICON_ITEMS: TabItem[] = [
  {
    id: 'map',
    label: 'Map',
    icon: MAP_ICON,
    iconPosition: 'leading',
  },
  {
    id: 'photos',
    label: 'Photos',
    icon: 'image',
    iconPosition: 'leading',
  },
  {
    id: 'notes',
    label: 'Notes',
    icon: 'edit',
    iconPosition: 'leading',
  },
]

const SCROLLABLE_ITEMS: TabItem[] = [
  { id: 'chocolate', label: 'Chocolate' },
  { id: 'strawberry', label: 'Strawberry' },
  { id: 'vanilla', label: 'Vanilla' },
  { id: 'caramel', label: 'Caramel' },
  { id: 'pistachio', label: 'Pistachio' },
  { id: 'coconut', label: 'Coconut' },
  { id: 'mango', label: 'Mango' },
  { id: 'raspberry', label: 'Raspberry' },
]

function tabsDemo(options: {
  testID: string
  items: TabItem[]
  variant?: TabsVariant
  scrollable?: boolean
}) {
  return function TabsDemo() {
    const md = useMaterialTheme()
    const value = signal(options.items[0].id)
    const selected = () =>
      options.items.find(item => item.id === value())?.label ?? options.items[0].label
    return (
      <View class="w-full flex-col gap-3">
        <View
          style={{
            borderRadius: md.sys.shape.corner.medium(),
            borderColor: md.sys.color.outlineVariant(),
          }}
          class="w-full overflow-hidden border"
        >
          <Tabs
            items={options.items}
            value={value()}
            onChange={id => value.set(id)}
            variant={options.variant}
            scrollable={options.scrollable}
            testID={options.testID}
          />
          <View
            style={{
              backgroundColor: md.sys.color.surface(),
            }}
            class="items-center px-4 py-6"
          >
            <Text style={{
              ...typeStyleFrom(md, 'bodyLarge'),
              color: md.sys.color.onSurface(),
            }}
            >{selected()} content
            </Text>
          </View>
        </View>
        <Text style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >Selected: {selected()}
        </Text>
      </View>
    )
  }
}

const PrimaryTextDemo = tabsDemo({ testID: 'demo-tabs-primary-text', items: TEXT_ITEMS })
const PrimaryIconDemo = tabsDemo({ testID: 'demo-tabs-primary-icon', items: ICON_ITEMS })
const SecondaryTextDemo = tabsDemo({
  testID: 'demo-tabs-secondary-text',
  items: TEXT_ITEMS,
  variant: 'secondary',
})
const SecondaryIconDemo = tabsDemo({
  testID: 'demo-tabs-secondary-icon',
  items: ICON_ITEMS,
  variant: 'secondary',
})
const TextWithIconDemo = tabsDemo({ testID: 'demo-tabs-text-with-icon', items: ICON_ITEMS })
const LeadingIconDemo = tabsDemo({
  testID: 'demo-tabs-leading-icon',
  items: LEADING_ICON_ITEMS,
})
const ScrollablePrimaryDemo = tabsDemo({
  testID: 'demo-tabs-scrollable-primary',
  items: SCROLLABLE_ITEMS,
  scrollable: true,
})
const ScrollableSecondaryDemo = tabsDemo({
  testID: 'demo-tabs-scrollable-secondary',
  items: SCROLLABLE_ITEMS,
  variant: 'secondary',
  scrollable: true,
})

/**
 * The custom indicator's pill: half the tab's width, fully rounded,
 * sitting on the row's bottom edge — visibly not the default 3dp-top-corner
 * inset bar (androidx FancyIndicator mapping). The two mount paths carry
 * distinct testIDs so the headless tests can pin WHICH branch ran (the
 * measured one, once the row's first layout pass reports).
 */
function IndicatorPill(props: { testID: string, left?: number, width?: number, flex?: number }) {
  const md = useMaterialTheme()
  return (
    <View
      testID={props.testID}
      style={{
        height: 4,
        borderRadius: 999,
        ...(props.flex !== undefined
          ? { flex: props.flex }
          : {
              position: 'absolute',
              bottom: 0,
              left: props.left,
              width: props.width,
            }),
        backgroundColor: md.sys.color.secondary(),
      }}
    />
  )
}

function CustomIndicatorTabsDemo() {
  const md = useMaterialTheme()
  const value = signal(TEXT_ITEMS[0].id)
  const selected = () =>
    TEXT_ITEMS.find(item => item.id === value())?.label ?? TEXT_ITEMS[0].label
  return (
    <View class="w-full flex-col gap-3">
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
        class="w-full overflow-hidden border"
      >
        <Tabs
          items={TEXT_ITEMS}
          value={value()}
          onChange={id => value.set(id)}
          testID="demo-tabs-custom"
          indicator={({ selectedId, selectedIndex, tabPositions }) => {
            const pos = tabPositions.find(p => p.id === selectedId)
            if (pos !== undefined) {
              return (
                <IndicatorPill
                  testID="demo-tabs-custom-indicator"
                  left={pos.x + pos.width / 4}
                  width={pos.width / 2}
                />
              )
            }
            // Unmeasured first frame: distribute by slot so the marker
            // still renders — the recorded pre-layout delta.
            return (
              <View
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: 4,
                  flexDirection: 'row',
                }}
              >
                <View style={{ flex: selectedIndex }} />
                <IndicatorPill testID="demo-tabs-custom-indicator-fallback" flex={1} />
                <View style={{ flex: TEXT_ITEMS.length - selectedIndex - 1 }} />
              </View>
            )
          }}
        />
        <View
          style={{
            backgroundColor: md.sys.color.surface(),
          }}
          class="items-center px-4 py-6"
        >
          <Text style={{
            ...typeStyleFrom(md, 'bodyLarge'),
            color: md.sys.color.onSurface(),
          }}
          >{selected()} content
          </Text>
        </View>
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >Selected: {selected()}
      </Text>
    </View>
  )
}

export const entry: Entry = {
  id: 'tabs',
  section: 'components',
  group: 'Navigation',
  title: 'Tabs',
  description: 'Tabs organize content across different screens and views.',
  spec: 'components/tabs',
  examples: [
    {
      id: 'primary-text',
      title: 'Primary text',
      source: 'catalog',
      Demo: PrimaryTextDemo,
    },
    {
      id: 'primary-icon',
      title: 'Primary icon',
      source: 'catalog',
      Demo: PrimaryIconDemo,
    },
    {
      id: 'secondary-text',
      title: 'Secondary text',
      source: 'catalog',
      Demo: SecondaryTextDemo,
    },
    {
      id: 'secondary-icon',
      title: 'Secondary icon',
      source: 'catalog',
      Demo: SecondaryIconDemo,
    },
    {
      id: 'text-with-icon',
      title: 'Text with icon',
      source: 'catalog',
      Demo: TextWithIconDemo,
    },
    {
      id: 'leading-icon',
      title: 'Leading icon',
      source: 'catalog',
      Demo: LeadingIconDemo,
    },
    {
      id: 'scrollable-primary',
      title: 'Scrollable primary',
      source: 'catalog',
      Demo: ScrollablePrimaryDemo,
    },
    {
      id: 'scrollable-secondary',
      title: 'Scrollable secondary',
      source: 'catalog',
      Demo: ScrollableSecondaryDemo,
    },
    {
      id: 'custom-indicator',
      title: 'Custom indicator',
      description: 'A custom indicator shape or color in place of the default one.',
      source: 'spec',
      Demo: CustomIndicatorTabsDemo,
    },
  ],
}
