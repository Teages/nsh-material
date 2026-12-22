/**
 * App bars — the playground: the `TopAppBar` and the integrated
 * `AppBarWithSearch` behind one knob set, `component` selecting which. Every
 * prop is read in JSX or inside one of the model's closures, so a change
 * reaches the mounted bar; no knob remounts. `actions` and `secondRow` are
 * presets, the slot and the action list the component takes as structured data.
 */

import type { TopAppBarActionItem } from 'nsh-material'

import { signal, View } from 'nsh'
import { AppBarWithSearch, Chip, TopAppBar } from 'nsh-material'
import { choice, definePlayground, number, text, toggle } from '../kit'
import { demoIcon } from '../kit/icons'
import { entry } from './entry'

const COMPONENTS = ['top-app-bar', 'search'] as const

const LEADS = [
  'none',
  'menu',
  'arrow-back',
  'search',
  'close',
] as const

const LEAD_ICONS = {
  'menu': demoIcon('menu'),
  'arrow-back': demoIcon('arrow-back'),
  'search': demoIcon('search'),
  'close': demoIcon('close'),
} as const

const LEAD_LABELS = {
  'menu': 'Menu',
  'arrow-back': 'Back',
  'search': 'Search',
  'close': 'Close',
} as const

const ACTION_ICONS = {
  'search': demoIcon('search'),
  'more-vert': demoIcon('more-vert'),
  'favorite': demoIcon('favorite'),
  'share': demoIcon('share'),
  'download': demoIcon('download'),
} as const

const ACTIONS: Record<string, TopAppBarActionItem[]> = {
  none: [],
  two: [ACTION_ICONS.search, ACTION_ICONS['more-vert']],
  three: [ACTION_ICONS.search, ACTION_ICONS.favorite, ACTION_ICONS['more-vert']],
  many: [
    ACTION_ICONS.search,
    ACTION_ICONS.share,
    ACTION_ICONS.favorite,
    ACTION_ICONS.download,
    ACTION_ICONS['more-vert'],
  ],
}

const ACTION_LABELS: Record<string, string[]> = {
  none: [],
  two: ['search', 'more vert'],
  three: ['search', 'favorite', 'more vert'],
  many: [
    'search',
    'share',
    'favorite',
    'download',
    'more vert',
  ],
}

const SECOND_ROWS = ['none', 'chips'] as const
const CHIP_LABELS = ['Audio', 'Video', 'Docs']

export const playground = definePlayground(entry, {
  knobs: {
    component: choice(COMPONENTS, 'top-app-bar'),
    size: choice(['small', 'medium', 'large'], 'small'),
    title: text('Library'),
    subtitle: text(''),
    leading: choice(LEADS, 'menu'),
    actions: choice(['none', 'two', 'three', 'many'], 'two'),
    centerAligned: toggle(false),
    adaptiveActions: toggle(false),
    // 0 leaves the prop out: the bar then caps nothing.
    maxVisibleActions: number(0, { min: 0, max: 6, step: 1 }),
    scrollBehavior: choice([
      'none',
      'pinned',
      'enterAlways',
      'exitUntilCollapsed',
    ], 'none'),
    scrollOffset: number(0, { min: 0, max: 200, step: 1 }),
    collapseOnScroll: toggle(false),
    secondRow: choice(SECOND_ROWS, 'none'),
    searchBarAlignment: choice(['start', 'center', 'end'], 'center'),
    searchBarWidth: choice(['bounded', 'adaptive'], 'bounded'),
    // 0 leaves the prop out: the adaptive policy then caps nothing.
    searchBarMaxWidth: number(0, { min: 0, max: 960, step: 24 }),
    disabled: toggle(false),
  },
  render: (props, ctx) => {
    const query = signal('')
    return (
      <View class="w-full">
        <If when={props.component === 'search'}>
          {() => (
            <AppBarWithSearch
              value={query()}
              onChange={(event) => {
                query.set(event.value)
                ctx.emit('onChange', event)
              }}
              onSubmit={next => ctx.emit('onSubmit', next)}
              onFocusChange={focused => ctx.emit('onFocusChange', focused)}
              placeholder="Search messages"
              leading={props.leading === 'none'
                ? undefined
                : LEAD_ICONS[props.leading]}
              leadingAccessibilityLabel={props.leading === 'none'
                ? undefined
                : LEAD_LABELS[props.leading]}
              onLeadingPress={() => ctx.emit('onLeadingPress')}
              actions={ACTIONS[props.actions]}
              actionLabels={ACTION_LABELS[props.actions]}
              onActionPress={index => ctx.emit('onActionPress', index)}
              adaptiveActions={props.adaptiveActions}
              maxVisibleActions={props.maxVisibleActions === 0
                ? undefined
                : props.maxVisibleActions}
              searchBarAlignment={props.searchBarAlignment}
              searchBarWidth={props.searchBarWidth}
              searchBarMaxWidth={props.searchBarMaxWidth === 0
                ? undefined
                : props.searchBarMaxWidth}
              scrollBehavior={props.scrollBehavior}
              scrollOffset={props.scrollOffset}
              disabled={props.disabled}
              testID={ctx.testID}
            />
          )}
        </If>
        <If when={props.component === 'top-app-bar'}>
          {() => (
            <TopAppBar
              title={props.title}
              subtitle={props.subtitle === ''
                ? undefined
                : props.subtitle}
              size={props.size}
              centerAligned={props.centerAligned}
              leading={props.leading === 'none'
                ? undefined
                : LEAD_ICONS[props.leading]}
              leadingAccessibilityLabel={props.leading === 'none'
                ? undefined
                : LEAD_LABELS[props.leading]}
              actions={ACTIONS[props.actions]}
              actionLabels={ACTION_LABELS[props.actions]}
              adaptiveActions={props.adaptiveActions}
              maxVisibleActions={props.maxVisibleActions === 0
                ? undefined
                : props.maxVisibleActions}
              scrollBehavior={props.scrollBehavior}
              scrollOffset={props.scrollOffset}
              collapseOnScroll={props.collapseOnScroll}
              onLeadingPress={() => ctx.emit('onLeadingPress')}
              onActionPress={index => ctx.emit('onActionPress', index)}
              secondRow={props.secondRow === 'none'
                ? undefined
                : (
                    <View class="flex-row flex-wrap gap-2 px-3 pb-2">
                      {CHIP_LABELS.map(label => (
                        <Chip label={label} />
                      ))}
                    </View>
                  )}
              testID={ctx.testID}
            />
          )}
        </If>
      </View>
    )
  },
}, { fill: true })
