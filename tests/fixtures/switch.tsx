/**
 * Test fixture for tests/components/switch/switch.test.tsx — what the switch
 * playground cannot hold: the caller's label on the switch's one control, the
 * keyboard focus cue (the ring draws and no halo, at the bar's first Tab stop)
 * and the second stop that moving the focus onto leaves, plus a drag followed
 * by a keyboard activation. The prop combinations are driven through the
 * playground (tests/components/switch/switch-playground.test.tsx).
 */

import { mount, Scroll, signal, Text, View } from 'nsh'
import { Switch } from '../../src/index'
import { BaselineTheme } from './test-theme'

/**
 * One switch wired to its own signal, with a prefixed state caption so
 * assertions cannot cross rows.
 */
function Row(props: { id: string, icons?: boolean }) {
  const on = signal(false)
  return (
    <View style={{ flexDirection: 'row', columnGap: 12, alignItems: 'center' }}>
      <Switch
        checked={on()}
        onChange={next => on.set(next)}
        icons={props.icons}
        accessibilityLabel={props.id}
        testID={`sw-${props.id}`}
      />
      <Text testID={`caption-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`${props.id}: ${on()
          ? 'on'
          : 'off'}`}
      </Text>
    </View>
  )
}

function SwitchDemoApp() {
  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 14, padding: 16 }}>
        {/* The first Tab stop, and the switch the caller names. */}
        <Row id="plain" />
        {/* The second stop: moving the focus on from the first. */}
        <Row id="icons" icons />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <SwitchDemoApp />
  </BaselineTheme>
))
