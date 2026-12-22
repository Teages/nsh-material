/**
 * Test fixture for tests/components/top-app-bar/top-app-bar-scroll-value.test.tsx —
 * the polled `scrollValue` channel driving collapse and the on-scroll face for
 * both legacy `collapseOnScroll` and `scrollBehavior="exitUntilCollapsed"`.
 * The two bars share one AnimatedValue the caller updates from buttons, so the
 * test can advance the manual clock across several poll ticks and check that
 * the settled state does not oscillate.
 */

import { createAnimatedValue, mount, Text, View } from 'nsh'
import { TopAppBar } from '../../src/index'
import { BaselineTheme } from './test-theme'

const CONTROL_TEXT = { fontSize: 14, lineHeight: 20, color: '#000000' }

function ScrollValueApp() {
  const scrollValue = createAnimatedValue(0)
  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      <TopAppBar
        testID="sv-collapse"
        title="Collapse on scroll"
        size="medium"
        collapseOnScroll
        scrollBehavior="pinned"
        scrollValue={scrollValue}
      />
      <TopAppBar
        testID="sv-exit"
        title="Exit until collapsed"
        size="large"
        scrollBehavior="exitUntilCollapsed"
        scrollValue={scrollValue}
      />
      <View style={{ flexDirection: 'row', columnGap: 8 }}>
        <View
          role="button"
          testID="sv-high"
          onPress={() => scrollValue.set(200)}
          style={{ padding: 8, backgroundColor: '#eeeeee' }}
        >
          <Text style={CONTROL_TEXT}>Scroll 200</Text>
        </View>
        <View
          role="button"
          testID="sv-rest"
          onPress={() => scrollValue.set(0)}
          style={{ padding: 8, backgroundColor: '#eeeeee' }}
        >
          <Text style={CONTROL_TEXT}>Scroll 0</Text>
        </View>
      </View>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <ScrollValueApp />
  </BaselineTheme>
))
