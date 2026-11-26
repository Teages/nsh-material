/**
 * The segmented button group's keyboard walk: three groups and nothing else
 * pressable, so Tab lands on each group's single stop in tree order (the
 * date-picker-keyboard.tsx / docked-toolbar-keyboard.tsx precedent). The
 * groups cover the initial-stop rule (the first enabled segment, selected or
 * not): a single-select group whose selection is the first segment, a
 * single-select group whose selection is the LAST segment (to prove the stop
 * is still the first), and a multi-select group. One segment in the first
 * group is disabled, so a Right/Left step must skip it.
 *
 * References:
 * - .agents/skills/material-design/references/components/segmented-buttons/
 *   accessibility.md ("For keyboard navigation, Tab navigates to the button,
 *   and arrow keys navigate between the individual segments")
 * - .agents/skills/nsh-development/source-code/website/docs/accessibility.md
 *   (a pressable view is a Tab stop; `focusable` overrides)
 */

import { mount, signal, Text, View } from 'nsh'
import { SegmentedButton } from '../../src/index'
import { BaselineTheme } from './test-theme'

function SegmentedKeyboardApp() {
  // Group 1: the first segment is the initial stop; the middle one is disabled.
  const pick = signal<string[]>(['days'])
  // Group 2: the selected segment is the last one — the stop is still the first.
  const last = signal<string[]>(['months'])
  // Group 3: multi-select — the stop is the first enabled segment.
  const filters = signal<string[]>([])
  return (
    <View style={{
      flex: 1,
      backgroundColor: '#ffffff',
      padding: 8,
      rowGap: 8,
    }}
    >
      <SegmentedButton
        options={[
          { id: 'days', label: 'Days' },
          { id: 'weeks', label: 'Weeks', disabled: true },
          { id: 'months', label: 'Months' },
        ]}
        value={pick()}
        label="Pick"
        onChange={next => pick.set(next)}
        testID="sbk-single"
      />
      <Text testID="sbk-pick">{`Pick: ${pick().join(',') || '—'}`}</Text>

      <SegmentedButton
        options={[
          { id: 'days', label: 'Days' },
          { id: 'weeks', label: 'Weeks' },
          { id: 'months', label: 'Months' },
        ]}
        value={last()}
        label="Last"
        onChange={next => last.set(next)}
        testID="sbk-last"
      />
      <Text testID="sbk-last-caption">{`Last: ${last().join(',') || '—'}`}</Text>

      <SegmentedButton
        options={[
          { id: 'low', label: 'Low' },
          { id: 'mid', label: 'Mid' },
          { id: 'high', label: 'High' },
        ]}
        value={filters()}
        multiple
        label="Filters"
        onChange={next => filters.set(next)}
        testID="sbk-multi"
      />
      <Text testID="sbk-filters">{`Filters: ${filters().join(',') || '—'}`}</Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <SegmentedKeyboardApp />
  </BaselineTheme>
))
