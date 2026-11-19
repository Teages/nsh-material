/**
 * One navigation drawer destination: the pressable row — the group's single Tab stop, its selection
 * and hover/focus/pressed state, the ripple — over the icon/label/badge content face.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

import type { NavigationDrawerModel } from './model'
import type { NavigationDrawerEntry } from './types'

import { platform, View } from 'nsh'
import { blend, springTransition, withAlpha } from '../../foundation/style'
import { bezierFrom, springFrom } from '../../foundation/token/read'
import { navigationDrawerFocusCue } from './data'
import { NavigationDrawerDestinationContent } from './destination-content'
import { createNavigationDrawerDestinationModel } from './destination-model'
import { navigationDrawerDestinationBox } from './layout'

/** Android draws the native ripple; other platforms render the ported ink. */
const IS_ANDROID = platform.os === 'android'

/** One destination row: its press and selection surface, and the icon/label/badge face. */
export function NavigationDrawerDestination(props: {
  entry: () => NavigationDrawerEntry
  model: NavigationDrawerModel
}) {
  const m = createNavigationDrawerDestinationModel(props.entry, props.model)
  return (
    <View
      ref={(node) => {
        m.rovingItem.ref(node)
        props.model.itemNodes[m.itemIndex()] = node
      }}
      role="tab"
      disabled={m.disabled()}
      // One Tab stop for the group; the others leave the Tab order.
      focusable={props.model.roving.isStop(m.itemIndex())}
      accessibilityLabel={m.accessibilityName()}
      accessibilityState={m.disabled()
        ? {
            selected: m.selected(),
            disabled: true,
          }
        : {
            selected: m.selected(),
          }}
      testID={m.testID()}
      onPress={m.disabled()
        ? undefined
        : m.press}
      onTouchStart={(e) => {
        if (!m.disabled())
          m.ripple.touchProps.onTouchStart(e)
      }}
      onMouseEnter={() => {
        if (!m.disabled())
          m.setInteraction({ hover: true })
      }}
      onMouseLeave={() => {
        m.setInteraction({ hover: false })
      }}
      onFocus={() => {
        m.setInteraction({ focus: true })
        m.rovingItem.onFocus()
      }}
      onBlur={() => {
        m.setInteraction({ focus: false })
        m.rovingItem.onBlur()
      }}
      onPressDown={(e) => {
        if (m.disabled())
          return
        m.ripple.touchProps.onPressDown(e)
        m.setInteraction({ pressed: true })
      }}
      onPressUp={() => {
        m.ripple.touchProps.onPressUp()
        m.setInteraction({ pressed: false })
      }}
      onLayout={m.ripple.touchProps.onLayout}
      android={{
        ripple: {
          // The pressed layer at its own opacity row, in both selection states.
          color: withAlpha(m.colors().pressed, m.model.tokens.pressed.stateLayer.opacity()),
          foreground: true,
        },
      }}
      style={[
        navigationDrawerDestinationBox({
          minHeight: m.rowMinHeight(),
          radius: m.rowRadius(),
        }),
        {
          backgroundColor: m.selected()
            ? m.colors().indicator
            : withAlpha(m.colors().indicator, 0),
          transitionProperty: 'backgroundColor',
          ...springTransition(springFrom(m.model.md, 'defaultEffects'), bezierFrom(m.model.md, 'standard')),
        },
      ]}
      hoverStyle={{
        // Each selection keeps its own layer color; the opacity row is shared.
        backgroundColor: m.selected()
          ? blend(
              m.colors().indicator,
              m.colors().hover,
              m.model.tokens.hover.stateLayer.opacity(),
            )
          : withAlpha(m.colors().hover, m.model.tokens.hover.stateLayer.opacity()),
      }}
      focusStyle={{
        backgroundColor: m.selected()
          ? blend(
              m.colors().indicator,
              m.colors().focus,
              m.model.tokens.focus.stateLayer.opacity(),
            )
          : withAlpha(m.colors().focus, m.model.tokens.focus.stateLayer.opacity()),
      }}
      // The KEYBOARD cue only: the open pass may move the focus after a tap.
      focusVisibleStyle={navigationDrawerFocusCue(m.model.tokens)}
    >
      {IS_ANDROID
        ? null
        : m.ripple.ink(m.colors().pressed)}
      {/* The disabled content dims; the selected indicator behind it stays undimmed. */}
      <NavigationDrawerDestinationContent model={m} />
    </View>
  )
}
