/**
 * One navigation rail destination: the pressable row (the group's single Tab stop, its selection
 * state and hover/focus layers, the ink) over the orientation's face.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-rail/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {NavigationRail.kt,WideNavigationRail.kt}
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {NavigationRailCollapsed,NavigationRailExpanded,NavigationRailVerticalItem,NavigationRailHorizontalItem}Tokens.kt
 */

import type { ViewRef } from 'nsh'
import type { NavigationRailModel } from './model'
import type { NavigationRailItem as NavigationRailDestination } from './types'

import { View } from 'nsh'
import { IS_ANDROID } from './constants'
import { NavigationRailItemHorizontal } from './item-horizontal'
import { createNavigationRailItemModel } from './item-model'
import { NavigationRailItemVertical } from './item-vertical'
import { navigationRailItemBox } from './layout'

/** androidx ColorScheme.kt:1544 DisabledAlpha — the token sets publish no disabled row. */
const DISABLED_OPACITY = 0.38

/** One destination row: its press and selection surface, and the icon/label face its orientation picks. */
export function NavigationRailItem(props: {
  item: () => NavigationRailDestination
  index: () => number
  model: NavigationRailModel
}) {
  const m = createNavigationRailItemModel(props.item, props.index, props.model)
  return (
    <View
      ref={(node: ViewRef) => {
        m.rovingItem.ref(node)
        props.model.itemNodes[props.index()] = node
        if (m.firstEnabled())
          props.model.rememberFirstItem(node)
      }}
      role="tab"
      accessibilityLabel={m.accessibilityName()}
      accessibilityState={{
        selected: m.selected(),
        disabled: m.disabled(),
      }}
      disabled={m.disabled()}
      focusable={props.model.roving.isStop(props.index())}
      testID={m.testID()}
      onPress={m.press}
      onFocus={m.rovingItem.onFocus}
      onBlur={() => {
        const from = props.index()
        const target = props.model.roving.active()
        // Pin the stop before the helper reads the blur as "focus left the group".
        if (target !== from)
          props.model.keyboardStop.set(target)
        m.rovingItem.onBlur()
        if (target === from)
          return
        // Web applies `focusable` one commit later, so a focus() in this turn
        // lands on a non-stop node and falls to the body; retry once it exists.
        setTimeout(() => {
          props.model.itemNodes[target]?.focus()
        }, 0)
      }}
      onTouchStart={(e) => {
        if (!m.disabled())
          m.ripple.touchProps.onTouchStart(e)
      }}
      onPressDown={(e) => {
        if (!m.disabled())
          m.ripple.touchProps.onPressDown(e)
      }}
      onPressUp={() => {
        if (!m.disabled())
          m.ripple.touchProps.onPressUp()
      }}
      onLayout={m.ripple.touchProps.onLayout}
      android={{
        ripple: {
          color: m.colors().ripple,
          foreground: true,
        },
      }}
      style={[
        navigationRailItemBox({
          horizontal: m.horizontal(),
          minHeight: m.rowHeight(),
          radius: m.rowRadius(),
          verticalSpace: m.rowVerticalSpace(),
          iconLabelSpace: m.iconLabelSpace(),
          leadingSpace: m.fullWidthLeading(),
          trailingSpace: m.fullWidthTrailing(),
        }),
        m.disabled()
          ? { opacity: DISABLED_OPACITY }
          : null,
      ]}
      hoverStyle={{
        backgroundColor: m.colors().hoverBackground,
      }}
      focusStyle={{
        backgroundColor: m.colors().focusBackground,
      }}
    >
      {IS_ANDROID
        ? null
        : m.ripple.ink(m.colors().stateLayer)}
      {m.horizontal()
        ? <NavigationRailItemHorizontal model={m} />
        : <NavigationRailItemVertical model={m} />}
    </View>
  )
}
