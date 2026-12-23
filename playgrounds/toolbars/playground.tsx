/**
 * Toolbars — the playground: the floating and the docked toolbar behind one
 * knob set, `component` selecting which. `items` is a preset of action sets;
 * `value` is the caller's selected action, so the knob that sets it remounts,
 * while a press flips the subject's own signal and reports the id. Every other
 * prop is read in the selected component's JSX or closures, live.
 *
 * Knobs a component does not have are left off for it: `direction`,
 * `expanded`, `maxSize` and `collapseAction` are the floating pill's,
 * `arrangement` and `density` the docked bar's; the docked overflow is a menu or
 * none and its scroll behavior fixed or exit-always (the pill's `scroll` and
 * `collapse` readings belong to it). The docked bar spans the stage, as it
 * measures its own frame to decide what overflows.
 */

import type { FloatingToolbarItem } from 'nsh-material'

import { signal, View } from 'nsh'
import { DockedToolbar, FloatingToolbar, ToolbarFab } from 'nsh-material'
import { choice, definePlayground, number, toggle } from '../kit'
import { demoIcon } from '../kit/icons'
import { entry } from './entry'

const FEW: FloatingToolbarItem[] = [
  {
    id: 'edit',
    label: 'Edit',
    icon: demoIcon('edit'),
  },
  {
    id: 'photos',
    label: 'Photos',
    icon: demoIcon('image'),
  },
  {
    id: 'share',
    label: 'Share',
    icon: demoIcon('share'),
  },
  {
    id: 'delete',
    label: 'Delete',
    icon: demoIcon('delete'),
  },
]

const MANY: FloatingToolbarItem[] = [
  ...FEW,
  {
    id: 'favorite',
    label: 'Favorite',
    icon: demoIcon('favorite'),
  },
  {
    id: 'star',
    label: 'Star',
    icon: demoIcon('star'),
  },
]

const ITEM_SETS: Record<string, FloatingToolbarItem[]> = {
  few: FEW,
  many: MANY,
}

const ITEM_IDS = [
  'edit',
  'photos',
  'share',
  'delete',
  'favorite',
  'star',
]

export const playground = definePlayground(entry, {
  knobs: {
    component: choice(['docked', 'floating'], 'docked'),
    items: choice(['few', 'many'], 'few'),
    variant: choice(['standard', 'vibrant'], 'standard'),
    value: choice(ITEM_IDS, 'edit', { label: 'Selected', remount: true }),
    direction: choice(['horizontal', 'vertical'], 'horizontal'),
    expanded: toggle(false),
    arrangement: choice(['start', 'center', 'end'], 'start'),
    density: choice(['auto', 'compact', 'comfortable'], 'auto'),
    overflow: choice(['none', 'menu', 'scroll'], 'menu'),
    // 0 leaves `maxSize` out: the pill then measures its own frame.
    maxSize: number(0, { min: 0, max: 320, step: 40 }),
    scrollBehavior: choice(['fixed', 'exit-always', 'collapse'], 'fixed'),
    collapseAction: choice(ITEM_IDS, 'photos'),
    scrollOffset: number(0, { min: 0, max: 200, step: 1 }),
    fab: toggle(false, { label: 'FAB' }),
    fabPosition: choice(['start', 'end'], 'end', { label: 'FAB position' }),
    disabled: toggle(false),
  },
  render: (props, ctx) => {
    const value = signal<string>(props.value)
    const onChange = (id: string) => {
      value.set(id)
      ctx.emit('onChange', id)
    }
    const fab = () => props.fab
      ? (
          <ToolbarFab
            variant={props.variant}
            size="regular"
            icon={demoIcon('add')}
            accessibilityLabel="Create"
          />
        )
      : undefined
    const disabledIds = () => props.disabled
      ? ['share']
      : undefined
    return (
      <View class="w-full flex-col items-center">
        <If when={props.component === 'floating'}>
          {() => (
            <FloatingToolbar
              items={ITEM_SETS[props.items]}
              expanded={props.expanded}
              variant={props.variant}
              value={value()}
              onChange={onChange}
              onItemPress={id => ctx.emit('onItemPress', id)}
              disabledIds={disabledIds()}
              direction={props.direction}
              overflow={props.overflow}
              maxSize={props.maxSize === 0
                ? undefined
                : props.maxSize}
              scrollBehavior={props.scrollBehavior}
              collapseAction={props.collapseAction}
              scrollOffset={props.scrollOffset}
              fab={fab()}
              fabPosition={props.fabPosition}
              onOverflowChange={state => ctx.emit('onOverflowChange', state)}
              onVisibilityChange={visible => ctx.emit('onVisibilityChange', visible)}
              testID={ctx.testID}
            />
          )}
        </If>
        <If when={props.component === 'docked'}>
          {() => (
            <DockedToolbar
              items={ITEM_SETS[props.items]}
              variant={props.variant}
              value={value()}
              onChange={onChange}
              onItemPress={id => ctx.emit('onItemPress', id)}
              disabledIds={disabledIds()}
              arrangement={props.arrangement}
              density={props.density}
              overflow={props.overflow === 'scroll'
                ? undefined
                : props.overflow}
              scrollBehavior={props.scrollBehavior === 'collapse'
                ? 'fixed'
                : props.scrollBehavior}
              scrollOffset={props.scrollOffset}
              fab={fab()}
              fabPosition={props.fabPosition}
              onOverflowChange={state => ctx.emit('onOverflowChange', state)}
              onVisibilityChange={visible => ctx.emit('onVisibilityChange', visible)}
              testID={ctx.testID}
            />
          )}
        </If>
      </View>
    )
  },
}, {
  fill: true,
  // The six-action pill is ~324 wide: example cells wrap at its width and shrink to a narrow stage.
  cell: 360,
})
