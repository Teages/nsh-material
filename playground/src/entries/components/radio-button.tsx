/**
 * Radio button — catalog entry.
 *
 * A standalone `Radio` whose label is part of the control (the text and the
 * icon are one target; once selected the caller does not clear it) and a
 * `RadioGroup` (single selection, pressing the selected row is a no-op,
 * named with the visible title).
 */

import type { JSX } from 'nsh'
import type { Entry } from '../../model'

import { Radio, RadioGroup, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

const RADIO_OPTIONS = [
  { id: 'a', label: 'Alpha' },
  { id: 'b', label: 'Beta' },
  { id: 'c', label: 'Gamma' },
]

function Caption(props: { testID?: string, children?: JSX.Element }) {
  const md = useMaterialTheme()
  return (
    <View testID={props.testID}>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >{props.children}
      </Text>
    </View>
  )
}

function SingleRadioDemo() {
  const on = signal(false)
  return (
    <View class="flex-col gap-3">
      <Radio
        checked={on()}
        // A selected radio stays selected; the group demo is the set.
        onChange={() => on.set(true)}
        label="Standalone radio"
        testID="demo-radio-single"
      />
      <Caption testID="demo-radio-single-caption">Standalone: {on()
        ? 'on'
        : 'off'}
      </Caption>
    </View>
  )
}

function RadioGroupDemo() {
  const speed = signal('a')
  return (
    <View class="flex-col gap-3">
      <RadioGroup
        options={RADIO_OPTIONS}
        value={speed()}
        onChange={id => speed.set(id)}
        // The accessible name is the example title shown above the group.
        label="Radio group"
        testID="demo-radio-group"
      />
      <Caption testID="demo-radio-caption">
        Current: {RADIO_OPTIONS.find(o => o.id === speed())?.label ?? 'none'}
      </Caption>
    </View>
  )
}

export const entry: Entry = {
  id: 'radio-button',
  section: 'components',
  group: 'Selection',
  title: 'Radio button',
  description: 'Radio buttons let people select one option from a set of options.',
  spec: 'components/radio-button',
  examples: [
    {
      id: 'single',
      title: 'Single',
      source: 'catalog',
      Demo: SingleRadioDemo,
    },
    {
      id: 'radio-group',
      title: 'Radio group',
      source: 'catalog',
      Demo: RadioGroupDemo,
    },
  ],
}
