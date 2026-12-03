/**
 * Test fixture for tests/components/snackbar/snackbar-web-hit.test.tsx, the thing the playground
 * cannot hold: a real hit surface, because a step on a playground names the action and never asks
 * what a press outside its box reaches.
 *
 * A full-screen pressable area carries one open snackbar with an action and a dismiss affordance, so
 * every press outside the pill (or between its targets) has somewhere observable to land. The action
 * and the close are 48dp border boxes on every platform, the pill around them is not pressable.
 */

import { mount, signal, Text, View } from 'nsh'
import { Snackbar } from '../../src/index'
import { BaselineTheme } from './test-theme'

function HitProbe() {
  const action = signal(0)
  const dismiss = signal(0)
  const area = signal(0)

  return (
    <BaselineTheme>
      <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
        <View
          testID="area"
          onPress={() => area.update(n => n + 1)}
          style={{ flex: 1 }}
        />
        <Snackbar
          open
          message="Message archived"
          actionLabel="Undo"
          withDismissAction
          testID="sb"
          onAction={() => action.update(n => n + 1)}
          onDismiss={() => dismiss.update(n => n + 1)}
        />
        <View style={{ position: 'absolute', left: 16, top: 16 }}>
          <Text testID="counts" style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>
            {`action=${action()} dismiss=${dismiss()} area=${area()}`}
          </Text>
        </View>
      </View>
    </BaselineTheme>
  )
}

mount(() => <HitProbe />)
