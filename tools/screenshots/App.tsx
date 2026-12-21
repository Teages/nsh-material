/**
 * The screenshots job's app entry.
 *
 * `nsh test tools/screenshots` needs an app around the test file (an entry
 * beside the manifest); the tests open the playgrounds themselves
 * (`../../playgrounds/<entry id>/App.tsx`).
 */

import { mount, Text, View } from 'nsh'
import { lightSys, materialRef, MaterialThemeProvider } from '../../src'

function App() {
  return (
    <MaterialThemeProvider reference={materialRef} system={lightSys}>
      <View class="p-8">
        <Text>nsh-material screenshots harness</Text>
      </View>
    </MaterialThemeProvider>
  )
}

mount(App)
