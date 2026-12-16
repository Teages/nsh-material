/**
 * Test fixture for tests/components/list/list-swipe-threshold.test.tsx — the swipe's custom
 * `threshold`: a function of the row's laid-out width, and a number. Lives in tests/fixtures/.
 *
 * Each row is pressable, so a press proves it is back at rest after a drag that sprang home (a row
 * still displaced off its frame is not hit-testable). A dismissal reports which row left.
 */

import { mount, signal, Text, View } from 'nsh'
import { List, ListItem, SwipeToDismiss } from '../../src/index'
import { BaselineTheme } from './test-theme'

const ROW_TEXT = { fontSize: 14, lineHeight: 20, color: '#000000' }

function SwipeThresholdApp() {
  const rows = signal(['default', 'wide', 'never'])
  const dismissed = signal('none')
  const taps = signal<string[]>([])
  return (
    <View style={{
      flex: 1,
      backgroundColor: '#ffffff',
      padding: 16,
      rowGap: 8,
    }}
    >
      <Text testID="sw-status" style={ROW_TEXT}>
        {`${dismissed()} dismissed · ${rows().length} left`}
      </Text>
      <List variant="segmented" testID="list-swipe">
        <Each of={rows()} key={id => id}>
          {id => (
            <SwipeToDismiss
              testID={`sw-${id()}`}
              // `wide` dismisses only past nine tenths of its own width; `never`, past a travel no
              // drag reaches; `default` keeps the component's.
              threshold={id() === 'wide'
                ? width => width * 0.9
                : id() === 'never'
                  ? 100000
                  : undefined}
              onDismiss={(direction) => {
                dismissed.set(`${id()} ${direction}`)
                rows.update(all => all.filter(other => other !== id()))
              }}
            >
              <ListItem
                headline={`Swipe ${id()}`}
                onPress={() => taps.update(all => [
                  ...all,
                  id(),
                ])}
                testID={`sw-row-${id()}`}
              />
            </SwipeToDismiss>
          )}
        </Each>
      </List>
      <Text testID="sw-taps" style={ROW_TEXT}>
        {taps().length
          ? taps().join('|')
          : 'no taps'}
      </Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <SwipeThresholdApp />
  </BaselineTheme>
))
