/**
 * Radio button — catalog entry.
 *
 * A standalone `Radio` (the
 * caller owns its state) and a `RadioGroup` (single selection, pressing the
 * selected row is a no-op).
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
  const md = useMaterialTheme()
  const on = signal(false)
  return (
    <View class="flex-col gap-3">
      <View class="flex-row items-center gap-3">
        <Radio
          checked={on()}
          onChange={() => on.update(v => !v)}
          accessibilityLabel="Standalone radio"
          testID="demo-radio-single"
        />
        <Text style={{
          ...typeStyleFrom(md, 'bodyLarge'),
          color: md.sys.color.onSurface(),
        }}
        >Standalone radio
        </Text>
      </View>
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
