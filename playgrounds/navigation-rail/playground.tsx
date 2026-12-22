/**
 * Navigation rail — the playground: the `NavigationRail` behind its knobs.
 * `items` is a preset of destination sets, `header` the slot above them (its
 * `menu` option is the rail's own built-in menu — the one knob name the kit
 * reserves). `width` (wide 96dp default, narrow 80dp opt-in), `alignment`,
 * `alwaysShowLabel`, `dismissible`, `hideOnCollapse` and `responsive` are read
 * once, in the rail's body, so their knobs remount; `value` is the caller's
 * state and remounts with it. The rest are read in the rail's closures, live.
 * `hideOnCollapse={false}` keeps the collapsed rail inline while the dismissible
 * modal overlay opens over it.
 *
 * The rail stretches to its host, so the entry declares a stage height and the
 * subject fills it; the overlay presentations dock inside the same box.
 */

import type { NavigationRailItem, NavigationRailProps } from 'nsh-material'

import { signal, View } from 'nsh'
import { Badge, Button, Fab, NavigationRail } from 'nsh-material'
import { choice, definePlayground, optionalToggle, toggle } from '../kit'
import { entry } from './entry'

/** The filled half of the icon pair the hub asks for on the selected destination. */
function filledIcon(d: string): NavigationRailItem['activeIcon'] {
  return {
    body: `<path fill="currentColor" d="${d}"/>`,
    width: 24,
    height: 24,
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
  extra?: Partial<NavigationRailItem>,
): NavigationRailItem {
  return {
    id,
    label,
    icon,
    activeIcon: FILLED[icon],
    ...extra,
  }
}

const STANDARD: NavigationRailItem[] = [
  destination('home', 'Home', 'home'),
  destination('search', 'Search', 'search'),
  destination('favorites', 'Favorites', 'favorite'),
  destination('profile', 'Profile', 'person'),
]

const MANY: NavigationRailItem[] = [
  ...STANDARD,
  { id: 'mail', label: 'Mail', icon: 'mail' },
  { id: 'events', label: 'Events', icon: 'event' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
]

const DISABLED: NavigationRailItem[] = [
  destination('home', 'Home', 'home'),
  destination('search', 'Search', 'search'),
  destination('favorites', 'Favorites', 'favorite', { disabled: true }),
  destination('profile', 'Profile', 'person'),
]

/** Built per render: a Badge element runs its component when it is built, under the theme root. */
function badged(): NavigationRailItem[] {
  return [
    destination('home', 'Home', 'home'),
    destination('search', 'Search', 'search'),
    destination('favorites', 'Favorites', 'favorite', {
      badge: <Badge count={3} pin />,
      badgeLabel: '3 new',
    }),
    destination('profile', 'Profile', 'person', {
      badge: <Badge dot pin />,
      badgeLabel: 'New notification',
    }),
  ]
}

function itemSet(name: string): NavigationRailItem[] {
  if (name === 'many')
    return MANY
  if (name === 'disabled')
    return DISABLED
  if (name === 'badges')
    return badged()
  return STANDARD
}

export const playground = definePlayground(entry, {
  knobs: {
    items: choice([
      'standard',
      'badges',
      'many',
      'disabled',
    ], 'standard'),
    variant: choice(['collapsed', 'expanded'], 'collapsed'),
    width: choice(['narrow', 'wide'], 'wide', { remount: true }),
    modal: toggle(false),
    alignment: choice(['top', 'center', 'bottom'], 'top', { remount: true }),
    orientation: choice(['auto', 'vertical', 'horizontal'], 'auto'),
    alwaysShowLabel: toggle(true, { remount: true }),
    header: choice(['none', 'menu', 'fab'], 'none'),
    dismissible: toggle(false, { remount: true }),
    hideOnCollapse: optionalToggle(undefined, { remount: true }),
    responsive: toggle(false, { remount: true }),
    value: choice([
      'home',
      'search',
      'favorites',
      'profile',
    ], 'home', { label: 'Selected', remount: true }),
  },
  render: (props, ctx) => {
    // The rail's own default: an open modal while dismissible, closed otherwise;
    // `hideOnCollapse={false}` starts with the collapsed rail inline.
    const open = signal(Boolean(props.dismissible) && props.hideOnCollapse !== false)
    const value = signal<string>(props.value)
    const header = (): NavigationRailProps['header'] => {
      // The slot's function form receives the rail's effective expansion.
      if (props.header === 'fab') {
        return (state: { expanded: boolean }) => (
          <Fab
            size="regular"
            icon="add"
            label="Compose"
            expanded={state.expanded}
            accessibilityLabel="Compose"
          />
        )
      }
      return undefined
    }
    return (
      <View
        class="relative w-full flex-1 flex-col items-start gap-3"
        style={{ minHeight: 0 }}
      >
        <Button
          label="Open rail"
          variant="tonal"
          onPress={() => open.set(true)}
          testID={ctx.testID}
        />
        <NavigationRail
          class="flex-1"
          items={itemSet(props.items)}
          value={value()}
          onChange={(id) => {
            value.set(id)
            ctx.emit('onChange', id)
          }}
          onDismiss={() => {
            open.set(false)
            ctx.emit('onDismiss')
          }}
          variant={props.variant}
          width={props.width}
          modal={props.modal}
          alignment={props.alignment}
          orientation={props.orientation === 'auto'
            ? undefined
            : props.orientation}
          alwaysShowLabel={props.alwaysShowLabel}
          header={header()}
          menu={props.header === 'menu'
            ? {
                expandedIcon: 'arrow-back',
                onClick: () => ctx.emit('onClick'),
              }
            : undefined}
          dismissible={props.dismissible}
          hideOnCollapse={props.hideOnCollapse}
          responsive={props.responsive}
          open={open()}
          testID={`${ctx.testID}-rail`}
        />
      </View>
    )
  },
}, { fill: true })
