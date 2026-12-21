/**
 * App bars — the playground: the `TopAppBar` behind its knobs. Every prop is
 * read in JSX or inside one of the model's closures, so a change reaches the
 * mounted bar; no knob remounts. `actions` and `secondRow` are presets, the
 * slot and the action list the component takes as structured data.
 */

import type { TopAppBarActionItem } from 'nsh-material'

import { View } from 'nsh'
import { Chip, TopAppBar } from 'nsh-material'
import { choice, definePlayground, number, text, toggle } from '../kit'
import { entry } from './entry'

const LEADS = [
  'none',
  'menu',
  'arrow-back',
  'search',
  'close',
] as const

const ACTIONS: Record<string, TopAppBarActionItem[]> = {
  none: [],
  two: ['search', 'more-vert'],
  three: ['search', 'favorite', 'more-vert'],
  many: [
    'search',
    'share',
    'favorite',
    'download',
    'more-vert',
  ],
}

const SECOND_ROWS = ['none', 'chips'] as const
const CHIP_LABELS = ['Audio', 'Video', 'Docs']

export const playground = definePlayground(entry, {
  knobs: {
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
  },
  render: (props, ctx) => (
    <View class="w-full">
      <TopAppBar
        title={props.title}
        subtitle={props.subtitle === ''
          ? undefined
          : props.subtitle}
        size={props.size}
        centerAligned={props.centerAligned}
        leading={props.leading === 'none'
          ? undefined
          : props.leading}
        actions={ACTIONS[props.actions]}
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
    </View>
  ),
}, { fill: true })
