/**
 * Time pickers — catalog entry.
 *
 * Every demo is REAL library
 * surface: `TimeInput` (the official text-input mode, standard and
 * vibrant), `TimePicker` (the clock dial, 24h and 12h, standard / vibrant /
 * uncontained), `SwitchableTimePicker` (dial ⇄ input with the official
 * keyboard/clock toggle), `TimeScroll` (the Expressive scrolling fields)
 * and `TimePickerDialog` (the input-mode modal). No demo-local picker
 * markup: each example only wraps a library component in the catalog's
 * section box and echoes the committed value.
 */

import type { JSX } from 'nsh'
import type { Entry } from '../../model'

import {
  Button,
  SwitchableTimePicker,
  TimeInput,
  TimePicker,
  TimePickerDialog,
  TimeScroll,
  typeStyleFrom,
  useMaterialTheme,
} from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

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

/**
 * The catalog's section box: every example sits in its own outlined
 * panel (the surrounding page does not draw one).
 */
function Panel(props: { testID: string, children?: JSX.Element }) {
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
      {props.children}
    </View>
  )
}

function TimeInputDemo() {
  const md = useMaterialTheme()
  const time = signal<string | undefined>('09:30')
  const time12 = signal<string | undefined>(undefined)
  const open = signal(false)
  const committed = signal<string | undefined>(undefined)
  return (
    <View class="flex-col gap-4 self-stretch">
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
        class="flex-col gap-2 self-stretch border p-4"
      >
        <TimeInput
          value={time()}
          onChange={next => time.set(next)}
          minuteStep={5}
          supportingText="24-hour clock · steppers move 5 minutes"
          testID="demo-timeinput"
        />
        <Caption testID="demo-timeinput-value">Time: {time() ?? 'none'}</Caption>
      </View>
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
        class="flex-col gap-2 self-stretch border p-4"
      >
        <TimeInput
          value={time12()}
          onChange={next => time12.set(next)}
          variant={12}
          label="Alarm"
          testID="demo-timeinput-12h"
        />
        <Caption testID="demo-timeinput-12h-value">Alarm: {time12() ?? 'none'}</Caption>
      </View>
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
        class="relative h-[440px] self-stretch overflow-hidden border"
      >
        <View class="flex-1 items-center justify-center gap-3 px-4">
          <Text style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >
            Committed: {committed() ?? 'none'}
          </Text>
          <Button
            variant="tonal"
            label="Pick a time"
            onPress={() => open.set(true)}
            testID="demo-timepicker-open"
          />
        </View>
        <TimePickerDialog
          open={open()}
          onDismiss={() => open.set(false)}
          value={committed()}
          onChange={next => committed.set(next)}
          headline="Select time"
          confirm={{
            label: 'OK',
            onPress: () => open.set(false),
          }}
          testID="demo-timepicker"
        />
      </View>
      <Caption testID="demo-timepicker-value">Committed: {committed() ?? 'none'}</Caption>
    </View>
  )
}

/** 'Dial' — the 24-hour clock face (hour ring + inner 13–23 ring). */
function DialDemo() {
  const time = signal<string | undefined>('09:30')
  const phase = signal('hour')
  return (
    <Panel testID="demo-dial">
      {/* No testID on the picker itself: the dial's numbers then carry the
       * documented ids verbatim (`dial-hour-7`, `dial-minute-45`, ...). */}
      <TimePicker
        value={time()}
        onChange={next => time.set(next)}
        onPhaseChange={next => phase.set(next)}
        autoSwitchToMinute
      />
      <Caption testID="demo-dial-value">
        Time: {time() ?? 'none'} · Phase: {phase()}
      </Caption>
    </Panel>
  )
}

/** 'Switchable' — one picker, dial ⇄ input via the official toggle. */
function SwitchableDemo() {
  const time = signal<string | undefined>('09:30')
  const mode = signal('dial')
  return (
    <Panel testID="demo-switchable">
      <SwitchableTimePicker
        testID="switchable"
        value={time()}
        onChange={next => time.set(next)}
        onModeChange={next => mode.set(next)}
        variant={12}
      />
      <Caption testID="demo-switchable-value">
        Time: {time() ?? 'none'} · Mode: {mode()}
      </Caption>
    </Panel>
  )
}

/** 'Vibrant' — the Expressive color/metric set on the dial. */
function VibrantDemo() {
  const time = signal<string | undefined>('18:45')
  return (
    <Panel testID="demo-vibrant">
      <TimePicker
        testID="vibrant"
        vibrant
        value={time()}
        onChange={next => time.set(next)}
      />
      <Caption testID="demo-vibrant-value">Time: {time() ?? 'none'}</Caption>
    </Panel>
  )
}

/** 'Vibrant input' — the same style on the text-input mode. */
function VibrantInputDemo() {
  const time = signal<string | undefined>('07:15')
  return (
    <Panel testID="demo-vibrant-input">
      <View class="flex-col gap-2">
        <TimeInput
          testID="vibrant-input"
          vibrant
          value={time()}
          onChange={next => time.set(next)}
          variant={12}
          label="Alarm"
        />
        <Caption testID="demo-vibrant-input-value">Time: {time() ?? 'none'}</Caption>
      </View>
    </Panel>
  )
}

/** 'Vibrant switchable' — vibrant colors across both modes. */
function VibrantSwitchableDemo() {
  const time = signal<string | undefined>('12:00')
  const mode = signal('dial')
  return (
    <Panel testID="demo-vibrant-switchable">
      <SwitchableTimePicker
        testID="vibrant-switchable"
        vibrant
        value={time()}
        onChange={next => time.set(next)}
        onModeChange={next => mode.set(next)}
      />
      <Caption testID="demo-vibrant-switchable-value">
        Time: {time() ?? 'none'} · Mode: {mode()}
      </Caption>
    </Panel>
  )
}

/** 'Vibrant scroll' — the Expressive scrolling hour/minute fields. */
function VibrantScrollDemo() {
  const time = signal<string | undefined>('08:20')
  return (
    <Panel testID="demo-vibrant-scroll">
      <TimeScroll
        testID="vibrant-scroll"
        value={time()}
        onChange={next => time.set(next)}
        variant={12}
        contained
      />
      <Caption testID="demo-vibrant-scroll-value">Time: {time() ?? 'none'}</Caption>
    </Panel>
  )
}

/** 'Uncontained' — no container fill, elevation, shape or padding. */
function UncontainedDemo() {
  const time = signal<string | undefined>('10:10')
  return (
    <Panel testID="demo-uncontained">
      <TimePicker
        testID="uncontained"
        contained={false}
        value={time()}
        onChange={next => time.set(next)}
      />
      <Caption testID="demo-uncontained-value">Time: {time() ?? 'none'}</Caption>
    </Panel>
  )
}

export const entry: Entry = {
  id: 'time-pickers',
  section: 'components',
  group: 'Selection',
  title: 'Time pickers',
  description: 'Time pickers let people select and set a time of day.',
  spec: 'components/time-pickers',
  examples: [
    {
      id: 'dial',
      title: 'Dial',
      description: 'The dial face, where the hour and minute are picked by hand.',
      source: 'spec',
      Demo: DialDemo,
    },
    {
      id: 'input',
      title: 'Input',
      source: 'catalog',
      Demo: TimeInputDemo,
    },
    {
      id: 'switchable',
      title: 'Switchable',
      description: 'One picker that toggles between the dial and the input.',
      source: 'catalog',
      Demo: SwitchableDemo,
    },
    {
      id: 'vibrant',
      title: 'Vibrant',
      description: 'The vibrant color style applied to the dial.',
      source: 'spec',
      Demo: VibrantDemo,
    },
    {
      id: 'vibrant-input',
      title: 'Vibrant input',
      description: 'The vibrant color style applied to the input.',
      source: 'spec',
      Demo: VibrantInputDemo,
    },
    {
      id: 'vibrant-switchable',
      title: 'Vibrant switchable',
      description: 'The vibrant color style, switching between dial and input.',
      source: 'spec',
      Demo: VibrantSwitchableDemo,
    },
    {
      id: 'vibrant-scroll',
      title: 'Vibrant scroll',
      description: 'The vibrant color style on a scrolling field.',
      source: 'spec',
      Demo: VibrantScrollDemo,
    },
    {
      id: 'uncontained',
      title: 'Uncontained',
      description: 'A picker without its container fill or surface.',
      source: 'spec',
      Demo: UncontainedDemo,
    },
  ],
}
