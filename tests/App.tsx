/**
 * The suite's app entry.
 *
 * `nsh test tests` and `nsh check tests` need an app around the test files (an
 * entry beside the manifest); no test opens this screen. The suites open their
 * own fixtures (`tests/fixtures/*.tsx`), each an app of its own.
 */

import { mount, Text, View } from 'nsh'
import { lightSys, materialRef, MaterialThemeProvider } from '../src'

function App() {
  return (
    <MaterialThemeProvider reference={materialRef} system={lightSys}>
      <View class="p-8">
        <Text>nsh-material test harness</Text>
      </View>
    </MaterialThemeProvider>
  )
}

mount(App)
