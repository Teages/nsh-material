/**
 * Test fixture for tests/components/divider/divider.test.tsx — the decorative
 * rule in its full-width, inset, middle-inset and vertical orientations,
 * between two focusable Buttons. The two probes let the suite prove the rules
 * add no role, label or Tab stop: Tab/Enter walks from "Before" straight to
 * "After" past every divider. The geometry/token declarations are covered by
 * the suite's pure helpers and the token core; painted pixels stay with
 * `tools/catalog-visual.mts`.
 */

import { mount, signal, Text, View } from 'nsh'
import { Button, Divider } from '../../src/index'
import { BaselineTheme } from './test-theme'

function DividerDemoApp() {
  const pressed = signal('none')
  return (
    <View style={{
      flex: 1,
      padding: 20,
      rowGap: 12,
      backgroundColor: '#fef7ff',
    }}
    >
      <Text
        testID="divider-pressed"
        style={{ fontSize: 14, lineHeight: 20, color: '#1d1b20' }}
      >
        {`Pressed: ${pressed()}`}
      </Text>
      <Button
        label="Before"
        onPress={() => pressed.set('before')}
        testID="divider-before"
      />
      <Divider testID="divider-full" />
      <Divider inset="start" testID="divider-start" />
      <Divider inset="both" testID="divider-both" />
      <View style={{
        height: 40,
        flexDirection: 'row',
        alignItems: 'stretch',
        columnGap: 12,
      }}
      >
        <Text style={{ fontSize: 14, lineHeight: 20, color: '#1d1b20' }}>Left</Text>
        <Divider orientation="vertical" testID="divider-vertical" />
        <Text style={{ fontSize: 14, lineHeight: 20, color: '#1d1b20' }}>Right</Text>
      </View>
      <Button
        label="After"
        onPress={() => pressed.set('after')}
        testID="divider-after"
      />
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <DividerDemoApp />
  </BaselineTheme>
))
