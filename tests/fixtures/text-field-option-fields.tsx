/**
 * Test fixture for tests/components/menu/menu-autocomplete-tokens.test.tsx —
 * the option fields' variant and appearance rows: filled vs outlined, and the
 * baseline default vs the Expressive field. Each row keeps its own value signal
 * and echoes it as `<id>-echo: <value>` so assertions cannot cross rows.
 */

import type { JSX } from 'nsh'

import { mount, Scroll, signal, Text, View } from 'nsh'
import { AutocompleteField, ExposedDropdown } from '../../src/index'
import { BaselineTheme } from './test-theme'

const FRUIT = ['Apple', 'Banana', 'Cherry']

function Echo(props: { id: string, value: string }) {
  return (
    <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
      {`${props.id}: ${props.value}`}
    </Text>
  )
}

function AutocompleteRow(props: {
  id: string
  variant: 'filled' | 'outlined'
  appearance?: 'baseline' | 'expressive'
}) {
  const value = signal('')
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <AutocompleteField
        testID={props.id}
        label="Fruit"
        variant={props.variant}
        appearance={props.appearance}
        value={value()}
        options={FRUIT}
        onChange={next => value.set(next)}
      />
      <Echo id={`${props.id}-echo`} value={value()} />
    </View>
  )
}

function SelectRow(props: { id: string, variant: 'filled' | 'outlined' }): JSX.Element {
  const value = signal('')
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <ExposedDropdown
        testID={props.id}
        label="Fruit"
        variant={props.variant}
        value={value()}
        options={FRUIT}
        onChange={next => value.set(next)}
      />
      <Echo id={`${props.id}-echo`} value={value()} />
    </View>
  )
}

function OptionFieldsDemo() {
  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 12, padding: 16 }}>
        <AutocompleteRow id="ac-filled" variant="filled" />
        <AutocompleteRow id="ac-outlined" variant="outlined" />
        <AutocompleteRow id="ac-expressive" variant="filled" appearance="expressive" />
        <SelectRow id="dd-filled" variant="filled" />
        <SelectRow id="dd-outlined" variant="outlined" />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <OptionFieldsDemo />
  </BaselineTheme>
))
