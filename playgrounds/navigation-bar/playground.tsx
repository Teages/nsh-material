/**
 * Navigation bar — the playground: the standard `NavigationBar` and the
 * `FloatingNavigationBar` behind one knob set, `component` selecting which.
 * `items` is a preset of destination sets (the list is structured data the bar
 * takes whole); `value` is the state the caller owns, so the knob that sets it
 * remounts, while a press flips the subject's own signal and reports the id.
 * `variant` and `arrangement` belong to the standard bar; the floating pill
 * reads the same item contract live.
 */

import type { NavigationBarItem } from 'nsh-material'

import { signal, View } from 'nsh'
import { FloatingNavigationBar, NavigationBar } from 'nsh-material'
import { choice, definePlayground } from '../kit'
import { entry } from './entry'

/** The filled half of the icon pair the hub asks for on the selected destination. */
function filledIcon(d: string): NavigationBarItem['activeIcon'] {
  return {
    width: 24,
    height: 24,
    body: `<path fill="currentColor" d="${d}"/>`,
  }
}

const FILLED = {
  home: filledIcon('M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z'),
  search: filledIcon('M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14'),
  favorite: filledIcon('M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54z'),
  person: filledIcon('M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'),
}

function destination(
  id: string,
  label: string,
  icon: keyof typeof FILLED,
  extra?: Partial<NavigationBarItem>,
): NavigationBarItem {
  return {
    id,
    label,
    icon,
    activeIcon: FILLED[icon],
    ...extra,
  }
}

const STANDARD: NavigationBarItem[] = [
  destination('home', 'Home', 'home'),
  destination('search', 'Search', 'search'),
  destination('favorites', 'Favorites', 'favorite'),
  destination('profile', 'Profile', 'person'),
]

/** The badge value form: the family draws and announces the count. */
const BADGES: NavigationBarItem[] = [
  destination('home', 'Home', 'home'),
  destination('search', 'Search', 'search'),
  destination('favorites', 'Favorites', 'favorite', {
    badgeValue: { count: 3, unread: true },
  }),
  destination('profile', 'Profile', 'person', {
    badgeValue: { count: 12 },
  }),
]

/** The medium-window item set: icon before label (md.comp.nav-bar.item.horizontal). */
const HORIZONTAL: NavigationBarItem[] = STANDARD.map(item => ({
  ...item,
  iconPosition: 'start',
}))

/** The item-level label rule: a hidden unselected label, and the start position the baseline ignores. */
const LABELS: NavigationBarItem[] = [
  destination('home', 'Home', 'home'),
  destination('search', 'Search', 'search'),
  destination('favorites', 'Favorites', 'favorite', { alwaysShowLabel: false }),
  destination('profile', 'Profile', 'person', { iconPosition: 'start', alwaysShowLabel: false }),
]

const DISABLED: NavigationBarItem[] = [
  destination('home', 'Home', 'home'),
  destination('search', 'Search', 'search'),
  destination('favorites', 'Favorites', 'favorite', { disabled: true }),
  destination('profile', 'Profile', 'person'),
]

const ITEM_SETS: Record<string, NavigationBarItem[]> = {
  standard: STANDARD,
  badges: BADGES,
  horizontal: HORIZONTAL,
  labels: LABELS,
  disabled: DISABLED,
}

export const playground = definePlayground(entry, {
  knobs: {
    component: choice(['bar', 'floating'], 'bar', {
      labels: {
        bar: 'Bar',
        floating: 'Floating',
      },
    }),
    items: choice([
      'standard',
      'badges',
      'horizontal',
      'labels',
      'disabled',
    ], 'standard'),
    variant: choice(['expressive', 'baseline'], 'expressive'),
    arrangement: choice(['equalWeight', 'centered'], 'equalWeight'),
    value: choice([
      'home',
      'search',
      'favorites',
      'profile',
    ], 'home', { label: 'Selected', remount: true }),
  },
  render: (props, ctx) => {
    const value = signal<string>(props.value)
    const onChange = (id: string) => {
      value.set(id)
      ctx.emit('onChange', id)
    }
    return (
      <View class="w-full">
        <If when={props.component === 'bar'}>
          {() => (
            <NavigationBar
              items={ITEM_SETS[props.items]}
              value={value()}
              onChange={onChange}
              variant={props.variant}
              arrangement={props.arrangement}
              testID={ctx.testID}
            />
          )}
        </If>
        <If when={props.component === 'floating'}>
          {() => (
            <FloatingNavigationBar
              items={ITEM_SETS[props.items]}
              value={value()}
              onChange={onChange}
              testID={ctx.testID}
            />
          )}
        </If>
      </View>
    )
  },
}, {
  fill: true,
  // The horizontal item set's four items keep their content width: ~430pt.
  cell: 440,
})
