/**
 * A pressable host that records whether each of its press-downs came from a pointer.
 */
import type { PressEvent } from 'nsh'
import { mount, signal, Text, View } from 'nsh'
import { isPointerPress } from '../../src/foundation/press'

function PressDemoApp() {
  const seen = signal('')
  const mark = (e: PressEvent) => {
    if (isPointerPress(e)) {
      seen.set(`${seen()}pointer;`)
      return
    }
    seen.set(`${seen()}none;`)
  }
  return (
    <View style={{ paddingTop: 24, paddingLeft: 24 }}>
      <View
        role="button"
        testID="press-host"
        style={{ width: 160, height: 56, backgroundColor: '#999999' }}
        onPressDown={mark}
        onPress={() => {}}
      />
      <Text testID="press-seen" style={{ fontSize: 12, color: '#000000' }}>
        {seen()}
      </Text>
    </View>
  )
}

mount(() => <PressDemoApp />)
