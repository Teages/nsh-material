/**
 * Focus order and the two date-entry modes: a minimal app for the date-picker
 * keyboard table, the month/year dropdowns, the modal edit switch and the
 * docked field. Kept separate from library.tsx so the Tab walk starts on the
 * picker instead of traversing the whole component catalog.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   accessibility.md §Keyboard navigation, §Labeling elements, §Use cases
 */

import { mount, Scroll, signal, Text, View } from 'nsh'
import { DatePicker, DatePickerDialog, formatLongISO, isoOf, parseISODate } from '../../src/index'
import { BaselineTheme } from './test-theme'

function caption(label: string, value: string | undefined): string {
  const d = parseISODate(value ?? '')
  return d === null
    ? `${label}: none`
    : `${label}: ${isoOf(d)} · ${formatLongISO(isoOf(d))}`
}

function FixtureApp() {
  const gridValue = signal<string | undefined>('2025-06-15')
  const fieldValue = signal<string | undefined>(undefined)
  const dialogOpen = signal(false)
  const dialogValue = signal<string | undefined>('2025-06-15')

  return (
    <Scroll>
      <View class="flex-col gap-4 p-4">
        <DatePicker
          value={gridValue()}
          onChange={iso => gridValue.set(iso)}
          testID="fx-key-grid"
        />
        <Text testID="fx-key-grid-caption">{caption('Picked', gridValue())}</Text>

        <DatePicker
          value={gridValue()}
          onChange={iso => gridValue.set(iso)}
          min="2025-03-10"
          max="2025-09-20"
          testID="fx-key-bounds"
        />

        <DatePicker
          value={fieldValue()}
          onChange={iso => fieldValue.set(iso)}
          field={{ label: 'Event date' }}
          testID="fx-key-field"
        />
        <Text testID="fx-key-field-caption">{caption('Field', fieldValue())}</Text>

        <View
          role="button"
          onPress={() => dialogOpen.set(true)}
          accessibilityLabel="Open date dialog"
          testID="fx-key-dialog-open"
        >
          <Text>Open</Text>
        </View>
        <DatePickerDialog
          open={dialogOpen()}
          onDismiss={() => dialogOpen.set(false)}
          value={dialogValue()}
          onChange={iso => dialogValue.set(iso)}
          min="2024-01-01"
          max="2026-12-31"
          headline="Select date"
          confirm={{
            label: 'OK',
            onPress: () => dialogOpen.set(false),
          }}
          testID="fx-key-dialog"
        />
        <Text testID="fx-key-dialog-caption">{caption('Committed', dialogValue())}</Text>
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <FixtureApp />
  </BaselineTheme>
))
