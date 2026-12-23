/**
 * Test fixture for tests/components/menu/menu-autocomplete-tokens.test.tsx —
 * the option fields' variant and appearance rows: filled vs outlined, and the
 * default Expressive field (no underline in either variant) against the
 * explicit appearance="baseline" opt-in, with a sibling plain TextField of each
 * as the control. Each row keeps its own value signal and echoes it as
 * `<id>-echo: <value>` so assertions cannot cross rows.
 */

import type { JSX } from 'nsh'

import { mount, Scroll, signal, Text, View } from 'nsh'
import { AutocompleteField, ExposedDropdown, TextField } from '../../src/index'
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

function SelectRow(props: {
  id: string
  variant: 'filled' | 'outlined'
  appearance?: 'baseline' | 'expressive'
}): JSX.Element {
  const value = signal('')
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <ExposedDropdown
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

function TextFieldRow(props: {
  id: string
  appearance?: 'baseline' | 'expressive'
}): JSX.Element {
  const value = signal('')
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <TextField
        testID={props.id}
        label="Fruit"
        variant="filled"
        appearance={props.appearance}
        value={value()}
        onChange={({ value: next }) => value.set(next)}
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
        <AutocompleteRow id="ac-baseline-filled" variant="filled" appearance="baseline" />
        <AutocompleteRow id="ac-baseline-outlined" variant="outlined" appearance="baseline" />
        <SelectRow id="dd-filled" variant="filled" />
        <SelectRow id="dd-outlined" variant="outlined" />
        <SelectRow id="dd-baseline-filled" variant="filled" appearance="baseline" />
        <SelectRow id="dd-baseline-outlined" variant="outlined" appearance="baseline" />
        <TextFieldRow id="tf-filled" />
        <TextFieldRow id="tf-baseline-filled" appearance="baseline" />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <OptionFieldsDemo />
  </BaselineTheme>
))
