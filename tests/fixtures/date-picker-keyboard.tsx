/**
 * Focus order for the date-picker keyboard table: one picker, so the Tab walk
 * starts on it (month button, year, previous, next, then the grid's single day
 * stop) instead of traversing the whole component catalog.
 * What the pickers' other prop combinations do is the playground's
 * (tests/components/date-picker/date-picker-playground.test.tsx).
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   accessibility.md §Keyboard navigation, §Labeling elements, §Use cases
 */

import { mount, Scroll, signal, Text, View } from 'nsh'
import { DatePicker, formatLongISO, isoOf, parseISODate } from '../../src/index'
import { BaselineTheme } from './test-theme'

function caption(label: string, value: string | undefined): string {
  const d = parseISODate(value ?? '')
  return d === null
    ? `${label}: none`
    : `${label}: ${isoOf(d)} · ${formatLongISO(isoOf(d))}`
}

function FixtureApp() {
  const gridValue = signal<string | undefined>('2025-06-15')

  return (
    <Scroll>
      <View class="flex-col gap-4 p-4">
        <DatePicker
          value={gridValue()}
          onChange={iso => gridValue.set(iso)}
          testID="fx-key-grid"
        />
        <Text testID="fx-key-grid-caption">{caption('Picked', gridValue())}</Text>
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <FixtureApp />
  </BaselineTheme>
))
