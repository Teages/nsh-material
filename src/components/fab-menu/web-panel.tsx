/**
 * The FAB menu's web presentation: the baseline Menu anchored to the FAB, its off-screen label
 * measures and the panel-width overlay anchor.
 *
 * References:
 * - .agents/skills/material-design/references/components/fab-menu/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButtonMenu.kt
 */

import type { FabMenuModel } from './model'
import { Text, View } from 'nsh'
import { Menu, MenuItem } from '../menu'
import { FAB_MENU_WEB_GAP } from './geometry'
import { fabMenuWebAnchorStyle } from './layout'
import { createFabMenuWebPanelModel } from './web-panel-model'

export function FabMenuWebPanel(props: { model: FabMenuModel }) {
  const model = props.model
  const web = createFabMenuWebPanelModel(model.props, model.md)

  return (
    <>
      {/* Trailing-edge anchor for Menu's start-aligned overlay.
          Shares the FAB's box on the cross axis and the FAB's
          trailing edge; wider than the FAB so the panel, the same
          width, ends where the FAB ends. Hits fall through to the
          FAB. */}
      <View
        ref={web.menuAnchor}
        style={fabMenuWebAnchorStyle({
          width: web.width(),
          height: model.closed().height,
        })}
      />
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ position: 'absolute', opacity: 0, pointerEvents: 'none' }}
      >
        <Each of={model.props.items} key={item => item.id}>
          {item => (
            <Text
              style={{
                ...web.labelType(),
                position: 'absolute',
                left: 0,
                top: -1000,
              }}
              onLayout={({ bounds }) => {
                const width = bounds.size.width
                const id = item().id
                web.labelWidths.update((all) => {
                  if (all[id] === width)
                    return all
                  return { ...all, [id]: width }
                })
              }}
            >
              {item().label}
            </Text>
          )}
        </Each>
      </View>
      {/* The WEB presentation: the baseline Menu family anchored to the FAB, its rows
          the caller's items. Placed after the anchor View so `web.menuAnchor()` is set
          before an initially-open Menu mounts its Overlay. */}
      <Menu
        open={model.props.open && !model.props.disabled}
        variant="baseline"
        anchor={web.menuAnchor()}
        gap={FAB_MENU_WEB_GAP}
        onDismiss={() => model.props.onChange?.(false)}
        returnFocus={() => model.anchorHost.node?.focus()}
        dismissOnTab
        onLayout={model.props.onPanelLayout}
        testID={model.props.testID
          ? `${model.props.testID}-menu`
          : undefined}
        style={{
          width: web.width(),
        }}
      >
        <Each of={model.props.items} key={item => item.id}>
          {item => (
            <MenuItem
              label={item().label}
              icon={item().icon}
              disabled={model.itemDisabled(item().id)}
              onPress={() => model.select(item().id)}
              testID={model.props.testID
                ? `${model.props.testID}-item-${item().id}`
                : undefined}
            />
          )}
        </Each>
      </Menu>
    </>
  )
}
