/**
 * Test fixture for tests/components/radio/radio.test.tsx — what the
 * radio-button playground cannot hold: the roving-focus keyboard, which starts
 * from the first Tab (the playground's bar takes it), and one disabled option
 * among enabled siblings inside the same group. Each group carries a value
 * caption and a change COUNTER — the counter pins the no-deselect rule. The
 * prop combinations are driven through the playground
 * (tests/components/radio/radio-playground.test.tsx).
 */

import type { RadioGroupOption } from '../../src/index'

import { mount, Scroll, signal, Text, View } from 'nsh'
import { RadioGroup } from '../../src/index'
import { BaselineTheme } from './test-theme'

/** The demo options: two selectable + one per-option disabled row. */
const PLAN_OPTIONS: RadioGroupOption[] = [
  { id: 'home', label: 'Home' },
  { id: 'office', label: 'Office' },
  { id: 'off', label: 'Not applicable', disabled: true },
]

/**
 * One group with a value caption and a change COUNTER — the counter
 * pins the no-deselect rule (re-pressing the selected row must not
 * increment it).
 */
function GroupRow(props: { id: string, options?: RadioGroupOption[], initial?: string }) {
  const value = signal(props.initial ?? 'home')
  const picks = signal(0)
  return (
    <View style={{ flexDirection: 'column', rowGap: 4 }}>
      <RadioGroup
        options={props.options ?? PLAN_OPTIONS}
        value={value()}
        onChange={(id) => {
          value.set(id)
          picks.update(n => n + 1)
        }}
        testID={`rg-${props.id}`}
      />
      <Text testID={`value-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`${props.id} value: ${value()}`}
      </Text>
      <Text testID={`picks-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`${props.id} picks: ${picks()}`}
      </Text>
    </View>
  )
}

function RadioDemoApp() {
  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 14, padding: 16 }}>
        {/* The keyboard's first group: the arrows move focus and select, wrap
            past the disabled row, and reach the enabled ends. */}
        <GroupRow id="main" />

        {/* A group mounted pre-selected (the dot must not play the entrance)
            and the second Tab stop: the whole group is ONE stop. */}
        <GroupRow id="preset" initial="office" options={[PLAN_OPTIONS[0], PLAN_OPTIONS[1]]} />

        {/* The arrows are scoped to the FOCUSED group; this one keeps its own
            value while the first moves. */}
        <GroupRow id="gated" />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <RadioDemoApp />
  </BaselineTheme>
))
