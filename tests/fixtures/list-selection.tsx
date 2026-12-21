/**
 * Test fixture for tests/components/list/list.test.tsx — a selection-mode row without `onPress`:
 * it has no activation path, so it must get no radio role and no Tab stop; the next pressable
 * control is what Tab reaches.
 */

import { mount, signal, Text, View } from 'nsh'
import { List, ListItem } from '../../src/index'
import { BaselineTheme } from './test-theme'

const ROW_TEXT = { fontSize: 14, lineHeight: 20, color: '#000000' }

function SelectionNoPressApp() {
  const picked = signal('none')
  return (
    <View style={{
      flex: 1,
      backgroundColor: '#ffffff',
      padding: 16,
      rowGap: 8,
    }}
    >
      <List selectionMode="single" accessibilityLabel="Choose a plan">
        <ListItem headline="Basic" selected testID="sel-nopress" />
      </List>
      <View
        role="button"
        testID="sel-after"
        onPress={() => picked.set('after')}
        style={{ padding: 8 }}
      >
        <Text style={ROW_TEXT}>After</Text>
      </View>
      <Text testID="sel-picked" style={ROW_TEXT}>
        {`picked: ${picked()}`}
      </Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <SelectionNoPressApp />
  </BaselineTheme>
))
