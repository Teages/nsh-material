/**
 * Test fixture for tests/components/button/button.test.tsx — what the buttons
 * playground cannot hold: a counter for keyboard activation, the toggle's
 * caller-supplied selected icon, and a width-bounded label. The prop
 * combinations are driven through the playground
 * (tests/components/button/button-playground.test.tsx).
 */

import { mount, Scroll, signal, Text, View } from 'nsh'
import { Button } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

/**
 * A width-bounded button (its parent is 150 wide): a hugging wrapper's `onLayout`
 * reads the button's real frame into the caption (the headless API has no
 * view-frame read) — past the 40dp rest row when the label wraps, 150x40 when
 * it is clipped.
 */
function WrapProbe(props: { onPress?: () => void }) {
  const frame = signal('')
  return (
    <View style={{ width: 150, rowGap: 4 }}>
      <View
        onLayout={({ bounds: b }) => frame.set(`${Math.round(b.size.width)}x${Math.round(b.size.height)}`)}
      >
        <Button
          label="A long label that has to wrap inside a narrow parent"
          fullWidth
          testID="b-wrap"
          onPress={props.onPress}
        />
      </View>
      <Text testID="c-wrap-frame" style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>
        {frame()}
      </Text>
    </View>
  )
}

function ButtonDemoApp() {
  const count = signal(0)
  const selected = signal(false)
  const bump = () => count.update(c => c + 1)

  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 12, padding: 16 }}>
        <Button label="First" testID="b-first" onPress={bump} />

        {/* Toggle icon slot: the selected state paints the caller's asset. */}
        <Button
          label="Save"
          icon={testIcon('favorite')}
          selected={selected()}
          selectedIcon={<Text testID="b-selected-icon">filled</Text>}
          testID="b-toggle-icon"
          onPress={() => selected.update(v => !v)}
        />

        {/* Width-bounded: the label wraps and the container grows */}
        <WrapProbe onPress={bump} />

        <Text testID="c-count" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {count()}
        </Text>
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <ButtonDemoApp />
  </BaselineTheme>
))
