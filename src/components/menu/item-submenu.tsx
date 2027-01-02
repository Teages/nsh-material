/**
 * MenuItem's cascading submenu layer: a panel at the row's trailing edge, mounted only
 * while its token is on the surface's open chain, with the same surface tokens as the
 * root panel.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

import type { MenuItemModel } from './item-model'

import { View } from 'nsh'
import { noTransitionWhenReduced } from '../../foundation/motion'
import { springTransition } from '../../foundation/style'
import { bezierFrom, springFrom } from '../../foundation/token/read'
import { MenuGroupContext, SubmenuScope } from './context'
import { menuContainerSurface } from './data'
import { menuPanelInactive, menuSubmenuBox } from './layout'

/**
 * The submenu surface, at the row's trailing edge, so it opens next to the parent item
 * without overlapping it. It paints above the parent panel (z 30) and follows the same
 * surface tokens.
 */
export function MenuItemSubmenu(props: { model: MenuItemModel }) {
  const m = props.model
  const grouped = () => m.expressive() && m.menuCtx.groupCount(m.token) > 0
  return (
    <If when={m.submenuOpen()}>
      <View
        role="menu"
        testID={m.props.submenuTestID ?? (m.props.testID
          ? `${m.props.testID}-submenu`
          : undefined)}
        onLayout={m.props.onSubmenuLayout}
        style={[
          menuSubmenuBox(m.menuCtx.path().length > 0, grouped()),
          menuContainerSurface(m.md, m.tokens, m.menus, {
            expressive: m.expressive(),
            color: m.color(),
            grouped: grouped(),
            inactive: menuPanelInactive(m.token, m.menuCtx.path()),
          }),
          m.expressive() && !grouped()
            ? {
                transitionProperty: 'borderRadius',
                ...springTransition(springFrom(m.md, 'defaultEffects'), bezierFrom(m.md, 'standard')),
                ...noTransitionWhenReduced(),
              }
            : {},
        ]}
      >
        <SubmenuScope.Provider value={m.token}>
          <MenuGroupContext.Provider value={null}>
            {m.props.submenu?.()}
          </MenuGroupContext.Provider>
        </SubmenuScope.Provider>
      </View>
    </If>
  )
}
