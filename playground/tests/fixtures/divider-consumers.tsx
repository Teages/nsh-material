/**
 * Focused fixture for the standalone-divider migration: a registered
 * `comp.divider` override (a conspicuous color + 5pt thickness) must reach
 * the REAL rules embedded by Menu, Dialog, FullScreenDialog and the
 * NavigationDrawer. Each component reports its actual Divider frame through
 * the Divider `onLayout` channel, so the assertions read rendered layout,
 * not a resolver mirror.
 *
 * The standalone components' own token sets are registered normally; only
 * `divider` is overridden, proving the embedding renderers consume
 * `md.comp.divider.color/thickness` rather than a deleted nested row.
 */

import type { DialogTokenContract, DividerTokenContract, FullScreenDialogTokenContract, MenuTokenContract, NavigationDrawerTokenContract } from '@teages/native-shell-material'

import { Button, darkSys, defineMaterialTheme, Dialog, DIALOG_TOKENS, DIVIDER_TOKENS, FULL_SCREEN_DIALOG_TOKENS, FullScreenDialog, lightSys, materialRef, Menu, MENU_TOKENS, MenuDivider, MenuItem, NAVIGATION_DRAWER_TOKENS, NavigationDrawer } from '@teages/native-shell-material'
import { colorScheme, mount, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const app = defineMaterialTheme<{
  divider: DividerTokenContract
  dialog: DialogTokenContract
  fullScreenDialog: FullScreenDialogTokenContract
  menu: MenuTokenContract
  navigationDrawer: NavigationDrawerTokenContract
}>({
  comp: {
    divider: DIVIDER_TOKENS,
    dialog: DIALOG_TOKENS,
    fullScreenDialog: FULL_SCREEN_DIALOG_TOKENS,
    menu: MENU_TOKENS,
    navigationDrawer: NAVIGATION_DRAWER_TOKENS,
  },
})

export const DIVIDER_COLOR = '#ff0000ff'
export const DIVIDER_THICKNESS = 5

function Demo() {
  const menuHeight = signal(0)
  const drawerHeight = signal(0)
  const dialogHeight = signal(0)
  const fullHeight = signal(0)
  const dialogOpen = signal(false)
  const fullOpen = signal(false)
  const variant = signal(0)
  const thickness = () => (variant() === 0
    ? DIVIDER_THICKNESS
    : 2)
  const color = () => (variant() === 0
    ? DIVIDER_COLOR
    : '#0000ffff')
  const toggle = () => variant.update(v => 1 - v)
  return (
    <app.Provider
      reference={materialRef}
      system={colorScheme() === 'dark'
        ? darkSys
        : lightSys}
      components={{
        divider: {
          color: color(),
          thickness: thickness(),
        },
      }}
    >
      <View style={{ flex: 1, backgroundColor: '#ffffffff' }}>
        <Text testID="d-menu-height">{`menu-${menuHeight()}`}</Text>
        <Text testID="d-drawer-height">{`drawer-${drawerHeight()}`}</Text>
        {/* The menu is anchored (non-modal); the drawer is the inline
            standard variant, so both dividers mount at once. */}
        <View class="relative">
          <Menu open testID="d-menu" onDismiss={() => {}}>
            <MenuItem label="One" testID="d-item" />
            <MenuDivider
              testID="d-menu-divider"
              onLayout={bounds => menuHeight.set(bounds.size.height)}
            />
          </Menu>
        </View>
        <View style={{ height: 240 }}>
          <NavigationDrawer
            variant="standard"
            open
            value="a"
            testID="d-drawer"
            items={[
              { id: 'a', label: 'A' },
              {
                kind: 'divider',
                testID: 'd-drawer-divider',
                onLayout: bounds => drawerHeight.set(bounds.size.height),
              },
              { id: 'b', label: 'B' },
            ]}
          />
        </View>
        <Button label="Toggle divider" testID="d-toggle" onPress={toggle} />
        <Button label="Open dialog" testID="d-open" onPress={() => dialogOpen.set(true)} />
        <Button label="Open full" testID="d-open-full" onPress={() => fullOpen.set(true)} />
        <Dialog
          open={dialogOpen()}
          onDismiss={() => dialogOpen.set(false)}
          divider
          form={<Button label="Toggle divider" testID="d-toggle-dialog" onPress={toggle} />}
          confirm={{
            label: 'OK',
            onPress: () => dialogOpen.set(false),
          }}
          testID="d-dialog"
          onDividerLayout={bounds => dialogHeight.set(bounds.size.height)}
        >
          <Text testID="d-dialog-height">{`dialog-${dialogHeight()}`}</Text>
        </Dialog>
        <FullScreenDialog
          open={fullOpen()}
          onDismiss={() => fullOpen.set(false)}
          divider
          testID="d-full"
          onDividerLayout={bounds => fullHeight.set(bounds.size.height)}
        >
          <Text testID="d-full-height">{`full-${fullHeight()}`}</Text>
          <Button label="Toggle divider" testID="d-toggle-full" onPress={toggle} />
        </FullScreenDialog>
      </View>
    </app.Provider>
  )
}

mount(() => (
  <BaselineTheme>
    <Demo />
  </BaselineTheme>
))
