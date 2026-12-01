/**
 * Scroll field — the playground: the wrapping `ScrollField` behind its knobs.
 * `value` is the option the field starts on (the caller owns it), so it
 * remounts; every other prop is read while a row renders, so it stays live.
 */

import type { CornerToken, TypeRole, TypeSet } from 'nsh-material'

import { signal } from 'nsh'
import { ScrollField } from 'nsh-material'
import { choice, definePlayground, number, toggle } from '../kit'
import { entry } from './entry'

const VALUES: Record<string, readonly string[]> = {
  none: [],
  planets: [
    'Mercury',
    'Venus',
    'Earth',
    'Mars',
    'Jupiter',
    'Saturn',
  ],
  units: ['mg', 'g', 'kg', 't'],
}

/** A caller formatter: the row's index as an hour. */
const hours = (index: number) => `${index}:00`

const SHAPES: Record<string, CornerToken> = {
  none: 'none',
  extraSmall: 'extraSmall',
  small: 'small',
  medium: 'medium',
  large: 'large',
  extraLarge: 'extraLarge',
}

const ROW_ROLES: Record<string, TypeRole> = {
  bodyLarge: 'bodyLarge',
  headlineSmall: 'headlineSmall',
  displayMedium: 'displayMedium',
  displayLarge: 'displayLarge',
}

const SELECTED_ROLES: Record<string, TypeRole> = {
  headlineMedium: 'headlineMedium',
  displayMedium: 'displayMedium',
  displayLarge: 'displayLarge',
}

const TYPE_SETS: Record<string, TypeSet> = {
  baseline: 'baseline',
  emphasized: 'emphasized',
}

const SHAPE_LABELS: Record<string, string> = {
  none: 'None',
  extraSmall: 'Extra small',
  small: 'Small',
  medium: 'Medium',
  large: 'Large',
  extraLarge: 'Extra large',
}

const ROLE_LABELS: Record<string, string> = {
  bodyLarge: 'Body large',
  headlineSmall: 'Headline small',
  headlineMedium: 'Headline medium',
  displayMedium: 'Display medium',
  displayLarge: 'Display large',
}

export const playground = definePlayground(entry, {
  knobs: {
    values: choice(['none', 'planets', 'units'], 'none'),
    count: number(10, { min: 2, max: 24 }),
    formatItem: choice(['index', 'hours'], 'index', {
      labels: { index: 'Index', hours: 'Hours (0:00)' },
    }),
    value: number(3, { min: 0, max: 23, remount: true }),
    itemHeight: number(52, { min: 36, max: 72, step: 4 }),
    fieldHeight: number(120, {
      min: 80,
      max: 200,
      step: 10,
      label: 'Height',
    }),
    width: number(120, { min: 80, max: 280, step: 10 }),
    shape: choice([
      'none',
      'extraSmall',
      'small',
      'medium',
      'large',
      'extraLarge',
    ], 'large', { labels: SHAPE_LABELS }),
    itemTypeRole: choice([
      'bodyLarge',
      'headlineSmall',
      'displayMedium',
      'displayLarge',
    ], 'displayMedium', { labels: ROLE_LABELS }),
    selectedTypeRole: choice(['headlineMedium', 'displayMedium', 'displayLarge'], 'displayLarge', { labels: ROLE_LABELS }),
    selectedTypeSet: choice(['baseline', 'emphasized'], 'emphasized'),
    disabled: toggle(false),
  },
  render: (props, ctx) => {
    const value = signal(props.value)
    return (
      <ScrollField
        count={props.values === 'none'
          ? props.count
          : undefined}
        values={props.values === 'none'
          ? undefined
          : VALUES[props.values]}
        formatItem={props.formatItem === 'hours'
          ? hours
          : undefined}
        value={value()}
        onValueChange={(next) => {
          value.set(next)
          ctx.emit('onValueChange', next)
        }}
        itemHeight={props.itemHeight}
        height={props.fieldHeight}
        width={props.width}
        shape={SHAPES[props.shape]}
        itemTypeRole={ROW_ROLES[props.itemTypeRole]}
        selectedTypeRole={SELECTED_ROLES[props.selectedTypeRole]}
        selectedTypeSet={TYPE_SETS[props.selectedTypeSet]}
        accessibilityLabel={props.values === 'planets'
          ? 'Planet'
          : props.values === 'units'
            ? 'Mass unit'
            : props.formatItem === 'hours'
              ? 'Hour'
              : 'Number'}
        disabled={props.disabled}
        testID={ctx.testID}
      />
    )
  },
})
