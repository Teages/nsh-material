/**
 * Scroll field — catalog entry. Catalog-only: m3.material.io has no page for this
 * component (androidx ScrollField.kt is the specification), so `spec` is
 * empty. All three examples mount the real generic `ScrollField`: the
 * numeric wheel, hour/minute fields composed into a time-like picker
 * (TimeScroll itself remains demonstrated in the Time pickers entry) and
 * a value + unit pair. Captions echo the committed indices/values.
 */

import type { Entry } from '../../model'

import { ScrollField, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

function Caption(props: { testID?: string, children?: unknown }) {
  const md = useMaterialTheme()
  return (
    <View testID={props.testID}>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >{props.children as never}
      </Text>
    </View>
  )
}

function Panel(props: { testID: string, children?: unknown }) {
  const md = useMaterialTheme()
  return (
    <View
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
      testID={props.testID}
      class="flex-col items-center gap-3 self-stretch border p-4"
    >
      {props.children as never}
    </View>
  )
}

function BasicDemo() {
  const value = signal(3)
  return (
    <Panel testID="demo-scroll-field-basic">
      <ScrollField
        testID="demo-scroll-field-basic-wheel"
        count={10}
        value={value()}
        onValueChange={next => value.set(next)}
        width={120}
        accessibilityLabel="Number 0 to 9"
      />
      <Caption testID="demo-scroll-field-basic-caption">Selected: {value()}</Caption>
    </Panel>
  )
}

function TimeDemo() {
  const md = useMaterialTheme()
  const hour = signal(9)
  const minute = signal(30)
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    <Panel testID="demo-scroll-field-time">
      <View class="flex-row items-start gap-3">
        <ScrollField
          testID="demo-scroll-field-hour"
          count={24}
          value={hour()}
          onValueChange={next => hour.set(next)}
          formatItem={pad}
          width={92}
          accessibilityLabel="Hour 0 to 23"
        />
        <View class="pt-12">
          <Text style={{
            ...typeStyleFrom(md, 'headlineMedium'),
            color: md.sys.color.onSurface(),
          }}
          >:
          </Text>
        </View>
        <ScrollField
          testID="demo-scroll-field-minute"
          count={60}
          value={minute()}
          onValueChange={next => minute.set(next)}
          formatItem={pad}
          width={92}
          accessibilityLabel="Minute 0 to 59"
        />
      </View>
      <Caption testID="demo-scroll-field-time-caption">
        Time: {pad(hour())}:{pad(minute())}
      </Caption>
    </Panel>
  )
}

function UnitDemo() {
  const amount = signal(5)
  const unit = signal(1)
  const UNITS = ['mg', 'g', 'kg'] as const
  return (
    <Panel testID="demo-scroll-field-unit">
      <View class="flex-row items-start gap-3">
        <ScrollField
          testID="demo-scroll-field-amount"
          count={10}
          value={amount()}
          onValueChange={next => amount.set(next)}
          width={92}
          accessibilityLabel="Amount 0 to 9"
        />
        <ScrollField
          testID="demo-scroll-field-unit-wheel"
          values={UNITS}
          value={unit()}
          onValueChange={next => unit.set(next)}
          width={92}
          accessibilityLabel="Unit"
        />
      </View>
      <Caption testID="demo-scroll-field-unit-caption">
        Amount: {amount()} {UNITS[unit()] ?? '?'}
      </Caption>
    </Panel>
  )
}

export const entry: Entry = {
  id: 'scroll-field',
  section: 'components',
  group: 'Selection',
  title: 'Scroll field',
  description: 'Scroll fields let people pick a value from a scrolling list of options.',
  spec: '',
  catalogOnly: true,
  examples: [
    {
      id: 'basic',
      title: 'Basic',
      source: 'catalog',
      Demo: BasicDemo,
    },
    {
      id: 'time',
      title: 'Time',
      description: 'Hour and minute fields, scrolled one item at a time.',
      source: 'catalog',
      Demo: TimeDemo,
    },
    {
      id: 'unit',
      title: 'Unit',
      description: 'A value field paired with a field for its unit.',
      source: 'catalog',
      Demo: UnitDemo,
    },
  ],
}
