/**
 * Menu's panel layer: the container rows inside the surface's context provider, with the
 * container chrome, the in-place anchor placement and the scrollable entries.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

import type { MenuModel } from './model'

import { Scroll, View } from 'nsh'
import { noTransitionWhenReduced } from '../../foundation/motion'
import { springTransition } from '../../foundation/style'
import { bezierFrom, springFrom } from '../../foundation/token/read'
import { MenuContext } from './context'
import { menuContainerSurface } from './data'
import {
  menuPanelBox,
  menuPanelContentBox,
  menuPanelInactive,
  menuPanelOrigin,
  menuPanelPlacement,
} from './layout'

/**
 * The panel: the container rows, 112–280 wide, 8dp vertical content padding. A
 * grouped expressive menu is transparent and delegates its surfaces to `MenuGroup`s.
 * The entries sit in a Scroll only once they overflow the cap; a menu that fits is
 * unclipped, its groups' shadows at its edges included.
 */
export function MenuPanel(props: { model: MenuModel }) {
  const m = props.model
  const grouped = () => m.expressive() && m.menuContext.groupCount(null) > 0
  // The entries' box carries the panel's vertical padding, so its measured height is
  // the panel's own — what `scrolling` is decided on.
  const content = () => (
    <View
      onLayout={({ bounds }) => m.contentHeight.set(bounds.size.height)}
      style={menuPanelContentBox(grouped())}
    >
      {m.props.children}
    </View>
  )
  return (
    <MenuContext.Provider value={m.menuContext}>
      <View
        role={m.props.panelRole ?? 'menu'}
        accessibilityLabel={m.props.panelLabel}
        testID={m.props.testID}
        class={m.props.class}
        onLayout={m.props.onLayout}
        style={[
          menuPanelBox({
            clipped: m.submenuPath().length > 0,
            grouped: grouped(),
            scrollable: m.scrolling(),
            capHeight: m.scrolling()
              ? m.capHeight()
              : 0,
          }),
          menuContainerSurface(m.md, m.tokens, m.menus, {
            expressive: m.expressive(),
            color: m.color(),
            grouped: grouped(),
            inactive: menuPanelInactive(null, m.menuContext.path()),
          }),
          m.expressive() && !grouped()
            ? {
                transitionProperty: 'borderRadius',
                ...springTransition(springFrom(m.md, 'defaultEffects'), bezierFrom(m.md, 'standard')),
                ...noTransitionWhenReduced(),
              }
            : {},
          m.props.anchor
            ? {}
            : menuPanelPlacement(m.props.align, m.props.gap),
          m.panel.style,
          {
            transformOrigin: menuPanelOrigin(m.placed(), m.props.align),
          },
          m.props.style,
        ]}
      >
        {m.scrolling()
          ? (
              <Scroll
                scrollbar
                // A field's menu opens under a field that holds the keyboard: a row's tap is
                // handled, so the keyboard stays up instead of taking the tap.
                keyboardShouldPersistTaps="handled"
                style={{ flexShrink: 1, minHeight: 0 }}
              >
                {content()}
              </Scroll>
            )
          : content()}
      </View>
    </MenuContext.Provider>
  )
}
