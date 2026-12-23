/**
 * The list's FLAT keyboard run over a multi-action row
 * (lists/accessibility.md §Multi-action lists: "Tab to the list item, which
 * focuses the first element … Move between between all focusable elements in
 * the list using the Up, Down, Left, and Right arrow keys … Activate a focused
 * element using Space or Enter").
 *
 * One list, one multi-action row and nothing else pressable, so the first Tab
 * lands on the run's first element (the mediocre fixture precedent:
 * date-picker-keyboard.tsx). The row's primary reports `picked: primary`, the
 * Archive action `picked: archive`, Delete `picked: delete`; Share is disabled
 * and must never take the focus.
 */

import { mount, signal, Text, View } from 'nsh'
import { List, ListItem } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

function MultiActionKeyboardApp() {
  const picked = signal('none')
  // The ACTIONS-ONLY row: no primary press, so its first ACTION is the row's
  // entry element in the flat run.
  const picked2 = signal('none')
  return (
    <View style={{
      flex: 1,
      backgroundColor: '#ffffff',
      padding: 8,
      rowGap: 8,
    }}
    >
      <List testID="fk">
        <ListItem
          headline="Quarterly report"
          supporting="Draft · 2 MB"
          onPress={() => picked.set('primary')}
          actions={[
            {
              accessibilityLabel: 'Archive report',
              content: testIcon('download'),
              onPress: () => picked.set('archive'),
            },
            {
              accessibilityLabel: 'Delete report',
              content: testIcon('delete'),
              onPress: () => picked.set('delete'),
            },
            {
              accessibilityLabel: 'Share report',
              content: testIcon('share'),
              disabled: true,
            },
          ]}
          testID="fk-row"
        />
      </List>
      <Text testID="fk-caption">{`picked: ${picked()}`}</Text>

      {/* The second list: a multi-action row WITHOUT a primary press — the
          flat run must still cover its actions (the brief's [row primary,
          ...actions] with the primary absent). */}
      <List testID="fk2">
        <ListItem
          headline="Shared photo"
          supporting="Actions only"
          actions={[
            {
              accessibilityLabel: 'Open photo',
              content: testIcon('image'),
              onPress: () => picked2.set('open'),
            },
            {
              accessibilityLabel: 'Delete photo',
              content: testIcon('delete'),
              onPress: () => picked2.set('delete'),
            },
          ]}
          testID="fk2-row"
        />
      </List>
      <Text testID="fk2-caption">{`picked2: ${picked2()}`}</Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <MultiActionKeyboardApp />
  </BaselineTheme>
))
