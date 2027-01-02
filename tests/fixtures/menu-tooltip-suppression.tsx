/**
 * Fixture for the Menu ↔ Tooltip/RichTooltip suppression contract: two menus
 * (open/close independently for the overlapping ref-count) and plain/rich
 * hover triggers, laid out far enough apart that no open menu's outside-press
 * catcher covers the tooltip tiles.
 */

import { mount, signal, Text, View } from 'nsh'
import { Button, Menu, MenuItem, RichTooltip, Tooltip, useMaterialTheme } from '../../src/index'
import { BaselineTheme } from './test-theme'

function Tile(props: { id: string, glyph: string }) {
  const md = useMaterialTheme()
  return (
    <View
      testID={props.id}
      class="h-12 w-12 items-center justify-center"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        backgroundColor: md.sys.color.surfaceContainerHigh(),
      }}
    >
      <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>{props.glyph}</Text>
    </View>
  )
}

function SuppressionDemo() {
  const menuOneOpen = signal(false)
  const menuTwoOpen = signal(false)
  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff', padding: 16 }}>
      <View style={{ height: 170 }} />
      <View style={{ flexDirection: 'row', columnGap: 16, alignItems: 'center' }}>
        <Tooltip label="Plain tip" testID="tt-plain">
          <Tile id="tt-plain-tile" glyph="P" />
        </Tooltip>
        <RichTooltip trigger="hover" delay={400} text="Rich tip" testID="rt-hover">
          <Tile id="rt-hover-tile" glyph="R" />
        </RichTooltip>
        <Tooltip label="Other plain" testID="tt-other">
          <Tile id="tt-other-tile" glyph="O" />
        </Tooltip>
        <RichTooltip trigger="hover" delay={400} text="Other rich" testID="rt-other">
          <Tile id="rt-other-tile" glyph="O" />
        </RichTooltip>
        <View testID="tt-away" class="h-12 w-12 items-center justify-center">
          <Text style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>away</Text>
        </View>
      </View>
      <View style={{ height: 140 }} />
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        zIndex: menuOneOpen()
          ? 30
          : 10,
      }}
      >
        <View class="relative" style={{ zIndex: 10 }}>
          <Button
            variant="outlined"
            label="Menu one"
            testID="dx-menu1"
            onPress={() => menuOneOpen.set(true)}
          />
          <Menu
            open={menuOneOpen()}
            onDismiss={() => menuOneOpen.set(false)}
            panelLabel="Menu one"
            testID="mx-one"
          >
            <MenuItem
              label="Close one"
              testID="mx-one-item"
              onPress={() => menuOneOpen.set(false)}
            />
          </Menu>
        </View>
      </View>
      <View style={{ height: 156 }} />
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        zIndex: menuTwoOpen()
          ? 30
          : 10,
      }}
      >
        <View class="relative" style={{ zIndex: 10 }}>
          <Button
            variant="outlined"
            label="Menu two"
            testID="dx-menu2"
            onPress={() => menuTwoOpen.set(true)}
          />
          <Menu
            open={menuTwoOpen()}
            onDismiss={() => menuTwoOpen.set(false)}
            panelLabel="Menu two"
            testID="mx-two"
          >
            <MenuItem
              label="Close two"
              testID="mx-two-item"
              onPress={() => menuTwoOpen.set(false)}
            />
          </Menu>
        </View>
      </View>
      <View style={{ height: 120 }} />
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <SuppressionDemo />
  </BaselineTheme>
))
