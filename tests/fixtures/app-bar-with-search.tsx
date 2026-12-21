/**
 * Test fixture for tests/components/top-app-bar/app-bar-with-search.test.tsx —
 * what the playground cannot hold: the safe-area insets the single bar pads,
 * and the integrated SearchBar→SearchView flow with focus returning to the bar.
 * The prop combinations are driven through the app bar with search playground
 * (tests/components/top-app-bar/app-bar-with-search-playground.test.tsx).
 *
 * Plain column rows at the top of the screen with no outer padding, so the bar
 * edges sit against the window's own bounds and insets.
 */

import type { InputRef } from 'nsh'

import { mount, signal, View } from 'nsh'
import { AppBarWithSearch, SearchView } from '../../src/index'
import { BaselineTheme } from './test-theme'

/** Safe-area insets on the control bar, and none on the bars below it. */
function SafeAreaRows() {
  const query = signal('')
  return (
    <View style={{ flexDirection: 'column' }}>
      <AppBarWithSearch
        testID="ab-safe"
        leading="menu"
        actions={['search']}
        value=""
        placeholder="Search safe"
      />
      <AppBarWithSearch
        testID="ab-nosafe"
        insets="none"
        leading="menu"
        actions={['search']}
        value={query()}
        onChange={({ value }) => query.set(value)}
        placeholder="Search no safe"
      />
    </View>
  )
}

/** The integrated flow: the bar's action opens the view, both share the query, back returns focus. */
function FlowRow() {
  const query = signal('')
  const open = signal(false)
  const focused = signal(false)
  let barInput: InputRef | undefined
  return (
    <View style={{ flexDirection: 'column' }}>
      <AppBarWithSearch
        testID="ab-flow"
        value={query()}
        onChange={({ value }) => query.set(value)}
        placeholder="Search mail"
        actions={[
          {
            icon: 'search',
            accessibilityLabel: 'Open search view',
            onPress: () => open.set(true),
          },
        ]}
        inputRef={(node) => { barInput = node }}
        onFocusChange={f => focused.set(f)}
      />
      <SearchView
        testID="ab-flow-view"
        open={open()}
        onOpenChange={next => open.set(next)}
        query={query()}
        onChange={({ value }) => query.set(value)}
        placeholder="Search mail"
        resultItems={[
          { id: 'alpha', label: 'Alpha' },
        ]}
        returnFocus={() => barInput?.focus()}
      />
    </View>
  )
}

function AppBarWithSearchDemoApp() {
  return (
    <View style={{ flex: 1, flexDirection: 'column', backgroundColor: '#ffffff' }}>
      <SafeAreaRows />
      <FlowRow />
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <AppBarWithSearchDemoApp />
  </BaselineTheme>
))
