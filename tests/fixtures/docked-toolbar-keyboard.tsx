/**
 * The docked toolbar's keyboard walk: ONE bar and nothing else pressable, so
 * the first Tab lands on the run's single stop (the
 * date-picker-keyboard.tsx precedent). The bar holds three enabled actions
 * with a disabled one in the middle and an overflow, so the walk proves the
 * whole roving contract in one screen.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   accessibility.md §Keyboard navigation ("Tab or Arrows | Navigate between
 *   interactive elements", "Space or Enter | Activate the focused element")
 * - nsh's website/docs/accessibility.md
 *   (keyboard focus: a pressable view is a Tab stop; `focusable` overrides)
 */

import { mount, signal, Text, View } from 'nsh'
import { DockedToolbar } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

function DockedToolbarKeyboardApp() {
  const selected = signal('')
  const presses = signal(0)
  return (
    <View style={{
      flex: 1,
      backgroundColor: '#ffffff',
      padding: 8,
      rowGap: 8,
    }}
    >
      {/* Full width: the window decides how many actions fit. A wide window
          (>= ~370dp) shows all four; a narrow one overflows, so the trigger
          becomes the run's last roving item. */}
      <View style={{ width: '100%' }}>
        <DockedToolbar
          density="comfortable"
          items={[
            {
              id: 'one',
              accessibilityLabel: 'One',
              icon: testIcon('edit'),
            },
            // A decorative divider between groups: it must not become a roving
            // item (the arrow walk goes one → two across it).
            { id: 'gap', divider: true },
            // An EMPHASIZED action (the button family's IconButton) between two
            // standard cells: it is a roving item too, so the run stays one Tab
            // stop and the arrows cross the emphasis boundary.
            {
              id: 'two',
              accessibilityLabel: 'Two',
              icon: testIcon('image'),
              emphasis: 'filled',
            },
            {
              id: 'three',
              accessibilityLabel: 'Three',
              icon: testIcon('share'),
            },
            {
              id: 'four',
              accessibilityLabel: 'Four',
              icon: testIcon('star'),
            },
          ]}
          disabledIds={['three']}
          value={selected()}
          onChange={id => selected.set(id)}
          onItemPress={() => presses.update(n => n + 1)}
          testID="dtk"
        />
      </View>
      <Text testID="dtk-caption">{`Selected: ${selected() || '—'} · presses ${presses()}`}</Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <DockedToolbarKeyboardApp />
  </BaselineTheme>
))
