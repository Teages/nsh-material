/**
 * Scroll field — the playground: the `ScrollField` behind its knobs.
 * `value` is the option the field starts on (the caller owns it), so it
 * remounts; every other prop is read while a row renders, so it stays live.
 * With the text input on, the keyboard toggle the guidelines ask a caller to
 * place beside the field sits next to it and holds the field's mode.
 */

import type { CornerToken, ScrollFieldDigits, ScrollFieldFlingBehavior, ScrollFieldMode, SpringPreset, TypeRole, TypeSet } from 'nsh-material'

import { signal, View } from 'nsh'
import { IconButton, ScrollField, springConfigOf } from 'nsh-material'
import { choice, definePlayground, number, toggle } from '../kit'
import { demoIcon } from '../kit/icons'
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

/** How wide the field is: its size's own minimum, or a fixed width the caller picks. */
const WIDTHS: Record<string, number | undefined> = {
  hug: undefined,
  narrow: 88,
  medium: 120,
  wide: 240,
}

const WIDTH_LABELS: Record<string, string> = {
  hug: 'Hug (size minimum)',
  narrow: '88 dp',
  medium: '120 dp',
  wide: '240 dp',
}

const DIGITS: Record<string, ScrollFieldDigits> = { 2: 2, 3: 3, 4: 4 }

/**
 * The selection spring: the spec's own (`selection.transition`), or one the caller supplies —
 * androidx's overshoot sample, damping 0.4 at a medium-low stiffness.
 */
const ANIMATIONS: Record<string, SpringPreset | undefined> = {
  standard: undefined,
  overshoot: springConfigOf({ stiffness: 400, damping: 0.4 }),
}

const ANIMATION_LABELS: Record<string, string> = {
  standard: 'Spec transition',
  overshoot: 'Overshoot',
}

/** What a release does: settles on the row it is over, or lets a fast one walk on. */
const FLINGS: Record<string, ScrollFieldFlingBehavior | undefined> = {
  none: undefined,
  one: { maxFlingItems: 1 },
  three: { maxFlingItems: 3 },
}

const FLING_LABELS: Record<string, string> = {
  none: 'Settle in place',
  one: 'Fling one',
  three: 'Fling up to three',
}

export const playground = definePlayground(entry, {
  knobs: {
    values: choice(['none', 'planets', 'units'], 'none'),
    count: number(10, { min: 2, max: 1000 }),
    formatItem: choice(['index', 'hours'], 'index', {
      labels: { index: 'Index', hours: 'Hours (0:00)' },
    }),
    value: number(3, { min: 0, max: 999, remount: true }),
    itemHeight: number(52, { min: 36, max: 72, step: 4 }),
    fieldHeight: number(200, {
      min: 120,
      max: 240,
      step: 10,
      label: 'Height',
    }),
    width: choice(['hug', 'narrow', 'medium', 'wide'], 'hug', { labels: WIDTH_LABELS }),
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
    looping: toggle(true),
    digits: choice(['2', '3', '4'], '2', {
      labels: { 2: 'Two digits (small)', 3: 'Three digits (medium)', 4: 'Four digits (large)' },
    }),
    animation: choice(['standard', 'overshoot'], 'standard', { labels: ANIMATION_LABELS }),
    fling: choice(['none', 'one', 'three'], 'none', { labels: FLING_LABELS }),
    textInput: toggle(false),
  },
  render: (props, ctx) => {
    const value = signal(props.value)
    // The caller holds the mode while the keyboard toggle is beside the field: whichever way it
    // changes — the toggle, or the field asking on Space/Enter — is the caller's one switch, and
    // it reports every change the same way.
    const mode = signal<ScrollFieldMode>('scroll')
    const switchMode = (next: ScrollFieldMode) => {
      mode.set(next)
      ctx.emit('onModeChange', next)
    }
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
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
          onModeChange={switchMode}
          itemHeight={props.itemHeight}
          height={props.fieldHeight}
          width={WIDTHS[props.width]}
          digits={DIGITS[props.digits]}
          looping={props.looping}
          selectionAnimationSpec={ANIMATIONS[props.animation]}
          flingBehavior={FLINGS[props.fling]}
          mode={props.textInput
            ? mode()
            : undefined}
          allowTextInput={props.textInput}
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
        {props.textInput
          ? (
              <IconButton
                icon={demoIcon('edit')}
                accessibilityLabel={mode() === 'input'
                  ? 'Switch to the scroll field'
                  : 'Switch to text input'}
                selected={mode() === 'input'}
                onPress={() => switchMode(mode() === 'input'
                  ? 'scroll'
                  : 'input')}
                disabled={props.disabled}
                testID={`${ctx.testID}-keyboard`}
              />
            )
          : null}
      </View>
    )
  },
})
