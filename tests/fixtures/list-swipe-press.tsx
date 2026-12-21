/**
 * Test fixture for tests/components/list/list.test.tsx — a swipe row whose row listens to both
 * press and long press: a slow horizontal drag below the pan threshold must cancel the row's
 * press/long press instead of firing `onLongPress` first.
 */

import { mount, signal, Text, View } from 'nsh'
import { List, ListItem, SwipeToDismiss } from '../../src/index'
import { BaselineTheme } from './test-theme'

const ROW_TEXT = { fontSize: 14, lineHeight: 20, color: '#000000' }

function SwipePressApp() {
  const log = signal('none')
  return (
    <View style={{
      flex: 1,
      backgroundColor: '#ffffff',
      padding: 16,
      rowGap: 8,
    }}
    >
      <List variant="segmented">
        <SwipeToDismiss
          testID="sp-wrap"
          background={(
            <View testID="sp-bg" style={{ width: 20, height: 20 }} />
          )}
          onDismiss={() => log.set('dismissed')}
        >
          <ListItem
            headline="Slow swipe"
            onPress={() => log.set('press')}
            onLongPress={() => log.set('longpress')}
            testID="sp-row"
          />
        </SwipeToDismiss>
      </List>
      <Text testID="sp-log" style={ROW_TEXT}>
        {`log: ${log()}`}
      </Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <SwipePressApp />
  </BaselineTheme>
))
