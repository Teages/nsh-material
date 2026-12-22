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

import type { DemoIconName } from '../kit/icons'
import { signal, View } from 'nsh'
import { Badge, Button, Fab, NavigationRail } from 'nsh-material'
import { choice, definePlayground, optionalToggle, toggle } from '../kit'
import { demoIcon } from '../kit/icons'
import { entry } from './entry'

function destination(
  id: string,
  label: string,
  icon: DemoIconName,
  extra?: Partial<NavigationRailItem>,
): NavigationRailItem {
  return {
    id,
    label,
    icon: demoIcon(icon),
    activeIcon: demoIcon(icon),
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
  {
    id: 'mail',
    label: 'Mail',
    icon: demoIcon('mail'),
  },
  {
    id: 'events',
    label: 'Events',
    icon: demoIcon('event'),
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: demoIcon('settings'),
  },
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
            icon={demoIcon('add')}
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
                expandedIcon: demoIcon('arrow-back'),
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
