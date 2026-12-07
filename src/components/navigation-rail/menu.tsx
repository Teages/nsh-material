/**
 * The rail's built-in header menu affordance: a 48dp round button that reports the expansion
 * toggle (it never takes `variant` over).
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-rail/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationRail.kt,WideNavigationRail.kt}
 */

import type { ViewRef } from 'nsh'
import type { IconSource } from '../../foundation/icon'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { NavigationRailTokenContract } from './tokens'

import { View } from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { navigationRailItemColors } from './data'
import { navigationRailIconSlot } from './icons'

/** The built-in header menu affordance; it reports the toggle and never takes `variant` over. */
export function NavigationRailMenuButton(props: {
  menu: {
    label?: string
    icon?: IconSource
    expandedIcon?: IconSource
    onClick?: () => void
  }
  expanded: boolean
  tokens: ComponentTokenTree<NavigationRailTokenContract>
  testID?: string
  ref?: (node: ViewRef) => void
}) {
  const ripple = createRipple()
  const colors = () => navigationRailItemColors({ selected: false }, props.tokens)
  return (
    <View
      // Always a function: the compiler writes a non-function ref back into the
      // read-only `props`.
      ref={node => props.ref?.(node)}
      role="button"
      accessibilityLabel={props.menu.label ?? 'Menu'}
      accessibilityState={{ expanded: props.expanded }}
      onPress={ripple.wrapOnPress(() => props.menu.onClick?.())}
      testID={props.testID}
      {...ripple.touchProps}
      style={{
        width: 48,
        height: 48,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 24,
        overflow: 'hidden',
      }}
      hoverStyle={{ backgroundColor: colors().hoverBackground }}
      // The focus layer follows `focus-visible:` (the header menu publishes no
      // ring): the focus a press leaves behind draws no layer.
      focusVisibleStyle={{ backgroundColor: colors().focusBackground }}
    >
      {ripple.ink(colors().pressed)}
      {navigationRailIconSlot(
        props.expanded && props.menu.expandedIcon !== undefined
          ? props.menu.expandedIcon
          : (props.menu.icon ?? 'menu'),
        24,
        colors().icon,
      )}
    </View>
  )
}
