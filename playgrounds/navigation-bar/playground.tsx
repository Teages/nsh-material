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

import type { DemoIconName } from '../kit/icons'
import { signal, View } from 'nsh'
import { FloatingNavigationBar, NavigationBar } from 'nsh-material'
import { choice, definePlayground } from '../kit'
import { demoIcon } from '../kit/icons'
import { entry } from './entry'

function destination(
  id: string,
  label: string,
  icon: DemoIconName,
  extra?: Partial<NavigationBarItem>,
): NavigationBarItem {
  return {
    id,
    label,
    icon: demoIcon(icon),
    activeIcon: demoIcon(icon),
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
