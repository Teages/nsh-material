/**
 * Window size class fixture (tests/foundation/window-size-class.test.tsx): one screen
 * reading `useWindowSizeClass()` through the public barrel — the accessor the suite resizes
 * the window under. The width it reads is printed beside the class, so a class that did not
 * follow a resize cannot pass as a viewport that never changed.
 */

import { mount, Text, View, windowSize } from 'nsh'
import { useWindowSizeClass } from '../../src/index'

function WindowSizeClassApp() {
  // Called in a component body: the accessor lives with the screen and follows the window.
  const sizeClass = useWindowSizeClass()
  return (
    <View style={{ paddingTop: 24, paddingLeft: 24 }}>
      <Text testID="wsc-class" style={{ fontSize: 12, color: '#000000' }}>
        {sizeClass()}
      </Text>
      <Text testID="wsc-width" style={{ fontSize: 12, color: '#000000' }}>
        {`width:${Math.round(windowSize().width)}`}
      </Text>
    </View>
  )
}

mount(() => <WindowSizeClassApp />)
