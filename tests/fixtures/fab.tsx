/**
 * Test fixture for tests/components/fab/fab.test.tsx — the reduced-motion
 * policy's screen: the controlled expand/collapse and the AnimatedFab's shape
 * morph, both of which must still change state while their springs land at
 * once and the width/padding layout animation is skipped. Every other FAB prop
 * combination is `tests/components/fab/fab-playground.test.tsx`'s, driven
 * through the fab and extended-fab playgrounds. Lives in tests/fixtures/.
 */

import { mount, signal, Text, View } from 'nsh'
import { AnimatedFab, Fab } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

/**
 * The controlled expand/collapse: the FAB's own press flips `expanded`
 * (the androidx sample's behavior) and the side text reports the state.
 */
function ExpandCollapseRow() {
  const expanded = signal(true)
  return (
    <View style={{ flexDirection: 'row', columnGap: 8, alignItems: 'center' }}>
      <Fab
        size="small"
        icon={testIcon('add')}
        label="Send"
        expanded={expanded()}
        testID="f-expand-collapse"
        onPress={() => expanded.update(v => !v)}
      />
      <Text testID="c-expand-collapse" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {expanded()
          ? 'expanded'
          : 'collapsed'}
      </Text>
    </View>
  )
}

/**
 * The AnimatedFab: each press toggles the circle ↔ cookie silhouette and
 * counts (the count is the only headlessly readable effect).
 */
function AnimatedRow() {
  const pressed = signal(0)
  const cookie = signal(false)
  return (
    <View style={{ flexDirection: 'row', columnGap: 8, alignItems: 'center' }}>
      <AnimatedFab
        variant="primary"
        shape={cookie()
          ? 'cookie'
          : 'circle'}
        icon={testIcon('add')}
        accessibilityLabel="Animated FAB"
        testID="f-animated"
        onPress={() => {
          pressed.update(c => c + 1)
          cookie.update(v => !v)
        }}
      />
      <Text testID="c-animated" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {pressed()}
      </Text>
    </View>
  )
}

function FabDemoApp() {
  return (
    <View style={{ flexDirection: 'column', rowGap: 12, padding: 16 }}>
      <ExpandCollapseRow />
      <AnimatedRow />
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <FabDemoApp />
  </BaselineTheme>
))
