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

import { Scroll, View, windowSize } from 'nsh'
import { MenuContext } from './context'
import { menuContainerSurface } from './data'
import { menuMaxHeight } from './geometry'
import { menuPanelBox, menuPanelOrigin, menuPanelPlacement } from './layout'

/**
 * The panel: the container rows, 112–280 wide, 8dp vertical content padding. A
 * grouped expressive menu is transparent and delegates its surfaces to `MenuGroup`s.
 * A scrolling menu caps its height and puts the entries in a real Scroll.
 */
export function MenuPanel(props: { model: MenuModel }) {
  const m = props.model
  const grouped = () => m.expressive() && m.menuContext.groupCount(null) > 0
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
            scrollable: m.props.scrollable,
            capHeight: m.props.scrollable
              ? (m.props.maxHeight ?? menuMaxHeight(windowSize().height))
              : 0,
          }),
          menuContainerSurface(m.md, m.tokens, m.menus, {
            expressive: m.expressive(),
            color: m.color(),
            grouped: grouped(),
          }),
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
        {m.props.scrollable
          ? (
              <Scroll scrollbar style={{ flexShrink: 1 }}>
                {m.props.children}
              </Scroll>
            )
          : (
              m.props.children
            )}
      </View>
    </MenuContext.Provider>
  )
}
