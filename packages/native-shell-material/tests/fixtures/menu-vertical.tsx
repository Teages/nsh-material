/**
 * Expressive vertical-menu fixture for tests/components/menu: the vibrant
 * vertical variant with a section label, grouped gap, supporting text, badge,
 * free leading/trailing slots and a selected shape row. Behaviour only; the
 * token declarations stay in src/components/menu/tokens.ts.
 */

import { mount, Scroll, signal, Text, View } from 'nsh'
import {
  Badge,
  Button,
  Menu,
  MenuGap,
  MenuItem,
  MenuSectionLabel,
} from '../../src/index'
import { BaselineTheme } from './test-theme'

function MenuVerticalScreen() {
  const open = signal(false)
  const picked = signal('none')
  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <Scroll style={{ flex: 1 }}>
        <View style={{ padding: 16 }}>
          <View style={{ height: 200 }} />
          <View class="relative" style={{ zIndex: 10 }}>
            <Button
              testID="dx-rich-open"
              label="Open expressive"
              onPress={() => open.set(true)}
            />
            <Menu
              open={open()}
              variant="expressive"
              color="vibrant"
              onDismiss={() => open.set(false)}
              testID="mx-rich"
            >
              <MenuSectionLabel
                testID="mx-rich-section"
                label="Formats"
                supportingText="Choose a format"
              />
              <MenuItem
                label="Rich"
                supportingText="With formatting"
                badge={<Badge count={2} />}
                badgeLabel="2"
                leading={<Text style={{ fontSize: 14, color: '#000000' }}>L</Text>}
                trailing={<Text style={{ fontSize: 14, color: '#000000' }}>T</Text>}
                selected
                testID="mx-rich-item"
                onPress={() => {
                  picked.set('rich')
                  open.set(false)
                }}
              />
              <MenuGap testID="mx-rich-gap" />
              <MenuItem
                label="Plain"
                supportingText="Without formatting"
                testID="mx-rich-plain"
                onPress={() => {
                  picked.set('plain')
                  open.set(false)
                }}
              />
            </Menu>
          </View>
          <Text testID="mx-rich-picked" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {`Picked: ${picked()}`}
          </Text>
        </View>
      </Scroll>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <MenuVerticalScreen />
  </BaselineTheme>
))
