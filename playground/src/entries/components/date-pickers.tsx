/**
 * Date pickers — catalog entry. Covers the date input and the date range picker, which
 * §2.3 folds into this entry.
 *
 * `DatePicker` (docked grid with
 * min/max/disabledDates), `DatePickerDialog` (modal, draft + confirm),
 * `DatePickerInputDialog` (the modal date input — typed MM/DD/YYYY entry)
 * and `DateRangePicker` (start → end state machine) all render.
 */

import type { JSX } from 'nsh'
import type { Entry } from '../../model'

import {
  Button,
  DatePicker,
  DatePickerDialog,
  DatePickerInputDialog,
  DateRangePicker,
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
      >
        {props.children}
      </Text>
    </View>
  )
}

function DockedDatePickerDemo() {
  const md = useMaterialTheme()
  const date = signal<string | undefined>('2026-01-15')
  // guidelines.md: the docked picker is a field until it is focused, then
  // the calendar drops down. Padding keeps the level-3 shadow inside the
  // demo frame on a narrow viewport.
  const calendar = signal(false)
  return (
    <View class="flex-col gap-4 self-stretch">
      <View
        class="items-center self-stretch border"
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
          paddingTop: 24,
          paddingBottom: 24,
          overflow: 'visible',
        }}
      >
        <DatePicker
          value={date()}
          onChange={iso => date.set(iso)}
          min="2024-01-01"
          max="2030-12-31"
          calendar={calendar()}
          field={{
            label: 'Date',
            onFocusChange: (focused) => {
              if (focused)
                calendar.set(true)
            },
          }}
          testID="demo-datepicker"
        />
      </View>
      <Caption testID="demo-datepicker-value">Selected: {date() ?? 'none'}</Caption>
    </View>
  )
}

function ModalDatePickerDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  const date = signal<string | undefined>('2026-01-15')
  return (
    <View
      class="relative h-[560px] self-stretch overflow-hidden border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <View class="flex-1 items-center justify-center gap-3 px-4">
        <Text style={{
          ...typeStyleFrom(md, 'bodyMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          Committed: {date() ?? 'none'}
        </Text>
        <Button
          variant="tonal"
          label="Pick a date"
          onPress={() => open.set(true)}
          testID="demo-datepicker-dialog-open"
        />
      </View>
      <DatePickerDialog
        open={open()}
        onDismiss={() => open.set(false)}
        value={date()}
        onChange={iso => date.set(iso)}
        headline="Select date"
        confirm={{
          label: 'OK',
          onPress: () => open.set(false),
        }}
        testID="demo-datepicker-dialog"
      />
    </View>
  )
}

function ConstraintDatePickerDemo() {
  const md = useMaterialTheme()
  const date = signal<string | undefined>('2026-01-15')
  return (
    <View class="flex-col gap-4 self-stretch">
      <View
        class="items-center self-stretch border"
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
          paddingTop: 24,
          paddingBottom: 24,
          overflow: 'visible',
        }}
      >
        <DatePicker
          value={date()}
          onChange={iso => date.set(iso)}
          min="2026-01-10"
          max="2026-02-20"
          disabledDates={['2026-01-12', '2026-01-13']}
          testID="demo-datepicker-constraint"
        />
      </View>
      <Caption testID="demo-datepicker-constraint-caption">
        Selectable 2026-01-10 … 2026-02-20; 12 and 13 January are disabled. Selected:{' '}
        {date() ?? 'none'}
      </Caption>
    </View>
  )
}

function RangeDatePickerDemo() {
  const md = useMaterialTheme()
  const range = signal<{ start?: string, end?: string }>({
    start: '2026-01-05',
    end: '2026-01-10',
  })
  return (
    <View class="flex-col gap-4 self-stretch">
      <View
        class="items-center self-stretch py-4 border"
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
      >
        <DateRangePicker
          start={range().start}
          end={range().end}
          onChange={next => range.set(next)}
          testID="demo-daterange"
        />
      </View>
      <Caption testID="demo-daterange-value">
        Range: {range().start ?? '—'} → {range().end ?? '—'}
      </Caption>
    </View>
  )
}

function DateInputDialogDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  const date = signal<string | undefined>('2026-01-15')
  return (
    <View
      class="relative h-[560px] self-stretch overflow-hidden border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <View class="flex-1 items-center justify-center gap-3 px-4">
        <Text style={{
          ...typeStyleFrom(md, 'bodyMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          Committed: {date() ?? 'none'}
        </Text>
        <Button
          variant="tonal"
          label="Type a date"
          onPress={() => open.set(true)}
          testID="demo-dateinput-open"
        />
      </View>
      <DatePickerInputDialog
        open={open()}
        onDismiss={() => open.set(false)}
        value={date()}
        onChange={iso => date.set(iso)}
        min="2024-01-01"
        max="2030-12-31"
        disabledDates={['2026-01-12']}
        headline="Select date"
        confirm={{
          label: 'OK',
          onPress: () => open.set(false),
        }}
        testID="demo-dateinput"
      />
    </View>
  )
}

export const entry: Entry = {
  id: 'date-pickers',
  section: 'components',
  group: 'Selection',
  title: 'Date pickers',
  description: 'Date pickers let people select a date, or a range of dates.',
  spec: 'components/date-pickers',
  examples: [
    {
      id: 'docked',
      title: 'Docked',
      source: 'catalog',
      Demo: DockedDatePickerDemo,
    },
    {
      id: 'modal-dialog',
      title: 'Modal dialog',
      source: 'catalog',
      Demo: ModalDatePickerDemo,
    },
    {
      id: 'selectable-dates-constraint',
      title: 'Selectable-dates constraint',
      description: 'A calendar that limits which days can be picked.',
      source: 'catalog',
      Demo: ConstraintDatePickerDemo,
    },
    {
      id: 'date-input',
      title: 'Date input',
      description: 'The modal input variant, where a date is typed into text fields.',
      source: 'spec',
      Demo: DateInputDialogDemo,
    },
    {
      id: 'date-range',
      title: 'Date range',
      source: 'catalog',
      Demo: RangeDatePickerDemo,
    },
  ],
}
