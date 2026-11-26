/**
 * The date RANGE picker's focus order and its modal surface: an inline grid
 * (header, month/year dropdowns, one-Tab-stop keyboard grid) plus the modal
 * dialog with its mode switch, two manual-entry fields, confirm and dismiss.
 * Kept out of library.tsx so the Tab walk starts on the picker instead of
 * traversing the whole component catalog (the date-picker-keyboard.tsx
 * precedent).
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {DateRangePicker,DateRangeInput}.kt
 */

import { mount, Scroll, signal, Text, View } from 'nsh'
import { DateRangePicker, DateRangePickerDialog } from '../../src/index'
import { BaselineTheme } from './test-theme'

/**
 * A controller button (a Tab stop before the picker's own stops is NOT
 * wanted: the keyboard walk starts on the picker, so controllers sit AFTER
 * it in tree order and the tests address them by id).
 */

function caption(label: string, start: string | undefined, end: string | undefined): string {
  return `${label}: ${start ?? 'none'} → ${end ?? 'none'}`
}

function FixtureApp() {
  const rangeStart = signal<string | undefined>(undefined)
  const rangeEnd = signal<string | undefined>(undefined)
  const boundsStart = signal<string | undefined>(undefined)
  const boundsEnd = signal<string | undefined>(undefined)
  const dialogOpen = signal(false)
  const dialogStart = signal<string | undefined>('2025-06-10')
  const dialogEnd = signal<string | undefined>('2025-06-20')
  const dialogCommits = signal(0)

  return (
    <Scroll>
      <View class="flex-col gap-4 p-4">
        {/* The inline grid: header, dropdowns, the one grid Tab stop. */}
        <DateRangePicker
          start={rangeStart()}
          end={rangeEnd()}
          onChange={({ start, end }) => {
            rangeStart.set(start)
            rangeEnd.set(end)
          }}
          headline="Trip dates"
          testID="fx-range-inline"
        />
        <Text testID="fx-range-inline-caption">
          {caption('Inline', rangeStart(), rangeEnd())}
        </Text>

        {/* The in-place menu panel hangs up to 320dp below its nav row; the
            spacer keeps the next picker's controls outside that panel so a
            press on a menu row lands on the row the panel draws (the harness
            presses by geometry). */}
        <View style={{ height: 340 }} />

        {/* A bounded inline grid: the month menu must disable the months
            outside [min, max]'s window. */}
        <DateRangePicker
          start={boundsStart()}
          end={boundsEnd()}
          onChange={({ start, end }) => {
            boundsStart.set(start)
            boundsEnd.set(end)
          }}
          min="2025-04-10"
          max="2025-08-20"
          header={false}
          testID="fx-range-bounds"
        />
        <Text testID="fx-range-bounds-caption">
          {caption('Bounds', boundsStart(), boundsEnd())}
        </Text>

        {/* The modal dialog with confirm + dismiss. */}
        <View
          role="button"
          testID="fx-range-open"
          onPress={() => dialogOpen.set(true)}
          style={{ padding: 8, backgroundColor: '#eeeeee' }}
        >
          <Text>Open range dialog</Text>
        </View>
        <Text testID="fx-range-dialog-caption">
          {caption('Dialog', dialogStart(), dialogEnd())}
        </Text>
        <Text testID="fx-range-commits">{`Commits: ${dialogCommits()}`}</Text>
        <DateRangePickerDialog
          open={dialogOpen()}
          onDismiss={() => dialogOpen.set(false)}
          start={dialogStart()}
          end={dialogEnd()}
          min="2025-06-01"
          max="2025-09-30"
          headline="Trip dates"
          confirm={{
            label: 'OK',
            onPress: () => {
              dialogCommits.set(dialogCommits() + 1)
              dialogOpen.set(false)
            },
          }}
          dismiss={{ label: 'Cancel' }}
          onChange={({ start, end }) => {
            dialogStart.set(start)
            dialogEnd.set(end)
          }}
          testID="fx-range-dialog"
        />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <FixtureApp />
  </BaselineTheme>
))
