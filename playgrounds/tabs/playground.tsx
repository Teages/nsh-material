/**
 * Tabs — the playground: the `Tabs` row behind its knobs. `items` is a preset
 * of tab sets, and `indicator` picks the default sliding bar or a caller-drawn
 * pill (the component's `indicator` slot). `scrollable` swaps the whole row for
 * a horizontal `Scroll` in the component's body, so its knob remounts; `value`
 * is the caller's state and remounts with it. The rest are read live.
 */

import type { TabsIndicatorState } from 'nsh-material'

import { signal, View } from 'nsh'
import { Tabs, useMaterialTheme } from 'nsh-material'
import { choice, definePlayground, toggle } from '../kit'
import { demoIcon } from '../kit/icons'
import { entry } from './entry'

const TEXT_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'profile', label: 'Profile' },
]

const ICON_ITEMS = [
  {
    id: 'home',
    label: 'Home',
    icon: demoIcon('home'),
  },
  {
    id: 'favorites',
    label: 'Favorites',
    icon: demoIcon('favorite'),
  },
  {
    id: 'profile',
    label: 'Profile',
    icon: demoIcon('person'),
  },
]

const LEADING_ICON_ITEMS = [
  {
    id: 'home',
    label: 'Map',
    icon: demoIcon('map'),
    iconPosition: 'leading' as const,
  },
  {
    id: 'favorites',
    label: 'Edit',
    icon: demoIcon('edit'),
    iconPosition: 'leading' as const,
  },
  {
    id: 'profile',
    label: 'Photos',
    icon: demoIcon('camera'),
    iconPosition: 'leading' as const,
  },
]

const MANY_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'profile', label: 'Profile' },
  { id: 'chocolate', label: 'Chocolate' },
  { id: 'strawberry', label: 'Strawberry' },
  { id: 'vanilla', label: 'Vanilla' },
  { id: 'caramel', label: 'Caramel' },
  { id: 'pistachio', label: 'Pistachio' },
]

const DISABLED_ITEMS = [
  {
    id: 'home',
    label: 'Home',
    icon: demoIcon('home'),
  },
  {
    id: 'favorites',
    label: 'Favorites',
    icon: demoIcon('favorite'),
    disabled: true,
  },
  {
    id: 'profile',
    label: 'Profile',
    icon: demoIcon('person'),
  },
]

const ITEM_SETS: Record<string, { id: string, label: string, icon?: ReturnType<typeof demoIcon>, iconPosition?: 'leading', disabled?: boolean }[]> = {
  text: TEXT_ITEMS,
  icons: ICON_ITEMS,
  leading: LEADING_ICON_ITEMS,
  many: MANY_ITEMS,
  disabled: DISABLED_ITEMS,
}

const TAB_IDS = MANY_ITEMS.map(item => item.id)

export const playground = definePlayground(entry, {
  knobs: {
    items: choice([
      'text',
      'icons',
      'leading',
      'many',
      'disabled',
    ], 'text'),
    variant: choice(['primary', 'secondary'], 'primary'),
    scrollable: toggle(false, { remount: true }),
    align: choice(['start', 'center'], 'start'),
    indicator: choice(['default', 'pill'], 'default'),
    value: choice(TAB_IDS, 'home', { label: 'Selected', remount: true }),
  },
  render: (props, ctx) => {
    const md = useMaterialTheme()
    const value = signal<string>(props.value)
    // The caller's pill: half the selected tab's width, on the row's bottom edge.
    const pill = ({ selectedId, selectedIndex, tabPositions }: TabsIndicatorState) => {
      const position = tabPositions.find(tab => tab.id === selectedId)
      if (position === undefined) {
        // Unmeasured first frame: distribute the slots so the marker still shows.
        return (
          <View
            testID={`${ctx.testID}-pill`}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 4,
              flexDirection: 'row',
            }}
          >
            <View style={{ flex: selectedIndex }} />
            <View
              style={{
                flex: 1,
                height: 4,
                borderRadius: 999,
                backgroundColor: md.sys.color.secondary(),
              }}
            />
            <View style={{ flex: TAB_IDS.length - selectedIndex - 1 }} />
          </View>
        )
      }
      return (
        <View
          testID={`${ctx.testID}-pill`}
          style={{
            position: 'absolute',
            bottom: 0,
            left: position.x + position.width / 4,
            width: position.width / 2,
            height: 4,
            borderRadius: 999,
            backgroundColor: md.sys.color.secondary(),
          }}
        />
      )
    }
    return (
      <View class="w-full">
        <Tabs
          items={ITEM_SETS[props.items]}
          value={value()}
          onChange={(id) => {
            value.set(id)
            ctx.emit('onChange', id)
          }}
          variant={props.variant}
          scrollable={props.scrollable}
          align={props.align}
          indicator={props.indicator === 'pill'
            ? pill
            : undefined}
          onScroll={x => ctx.emit('onScroll', Math.round(x))}
          testID={ctx.testID}
        />
      </View>
    )
  },
}, { fill: true })
