/**
 * Fixture for the rich tooltip's description deduplication: an anchorLabel identical to the
 * tooltip text must not wire `accessibilityDescribedBy` (the pill itself still shows and
 * announces).
 */

import { mount, Text, View } from 'nsh'
import { RichTooltip } from '../../src/index'
import { BaselineTheme } from './test-theme'

const ROW_TEXT = { fontSize: 14, lineHeight: 20, color: '#000000' }

function RichTooltipDedupScreen() {
  return (
    <View style={{ padding: 24, rowGap: 12, backgroundColor: '#fffbfe' }}>
      <RichTooltip text="Archive status" anchorLabel="Archive status" testID="rt-equal">
        <View
          testID="rt-equal-anchor"
          style={{
            height: 48,
            width: 160,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#eeeeee',
          }}
        >
          <Text style={ROW_TEXT}>Equal anchor</Text>
        </View>
      </RichTooltip>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <RichTooltipDedupScreen />
  </BaselineTheme>
))
