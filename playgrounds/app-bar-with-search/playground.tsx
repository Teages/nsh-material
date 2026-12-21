/**
 * App bar with search — the playground: `AppBarWithSearch` behind its knobs.
 * The query is the caller's signal, the knob props are read in JSX or inside
 * the callbacks, and the layout knobs resize the mounted field in place.
 */

import type { TopAppBarActionItem } from 'nsh-material'

import { signal, View } from 'nsh'
import { AppBarWithSearch } from 'nsh-material'
import { choice, definePlayground, number, toggle } from '../kit'
import { entry } from './entry'

const ACTIONS: Record<string, TopAppBarActionItem[]> = {
  none: [],
  two: ['search', 'more-vert'],
  many: [
    'search',
    'share',
    'favorite',
    'more-vert',
  ],
}

export const playground = definePlayground(entry, {
  knobs: {
    leading: choice(['none', 'menu', 'arrow-back', 'search'], 'menu'),
    actions: choice(['none', 'two', 'many'], 'two'),
    searchBarAlignment: choice(['start', 'center', 'end'], 'center'),
    searchBarWidth: choice(['bounded', 'adaptive'], 'bounded'),
    // 0 leaves the prop out: the adaptive policy then caps nothing.
    searchBarMaxWidth: number(0, { min: 0, max: 960, step: 24 }),
    scrollBehavior: choice(
      [
        'none',
        'pinned',
        'enterAlways',
        'exitUntilCollapsed',
      ],
      'none',
    ),
    scrollOffset: number(0, { min: 0, max: 200, step: 1 }),
    disabled: toggle(false),
  },
  render: (props, ctx) => {
    const query = signal('')
    return (
      <View class="w-full">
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
            : props.leading}
          onLeadingPress={() => ctx.emit('onLeadingPress')}
          actions={ACTIONS[props.actions]}
          onActionPress={index => ctx.emit('onActionPress', index)}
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
      </View>
    )
  },
}, { fill: true })
