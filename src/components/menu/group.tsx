/**
 * The Expressive vertical menu's grouped surface container: each group renders as its own
 * rounded surface separated by the menu's transparent gap, with position-aware group and
 * item shapes.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SegmentedMenuTokens.kt
 */

import type { MenusTokenContract } from './tokens'
import type { MenuGroupPosition, MenuGroupProps } from './types'

import { cleanup, effect, signal, untracked, View } from 'nsh'
import { noTransitionWhenReduced } from '../../foundation/motion'
import { springTransition } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, springFrom } from '../../foundation/token/read'
import { MenuContext, MenuGroupContext, SubmenuScope } from './context'
import { menuGroupSurface } from './data'
import { menuGroupPosition, menuItemPosition } from './layout'
import { MENUS_TOKEN_NAME, MENUS_TOKENS } from './tokens'

/** AndroidX's selectable-item horizontal inset: the group's rows sit 4dp inside its surface. */
const GROUP_HORIZONTAL_INSET = 4

export function MenuGroup(props: MenuGroupProps) {
  const md = useMaterialTheme()
  const menus = useCompTokens<MenusTokenContract>(MENUS_TOKEN_NAME, MENUS_TOKENS)
  const menuCtx = MenuContext()
  const parentPanel = SubmenuScope()
  const slot = menuCtx.registerGroup(parentPanel)
  // Publish the group registration after the component bodies finish, outside the body
  // and the effect's tracking scope.
  effect(() => {
    untracked(slot.sync)
  })
  const hovered = signal(false)
  const hasBeenHovered = signal(false)
  const itemsVersion = signal(0)
  const items: object[] = []
  /** Whether a child row's body registered an item not yet published. */
  let itemsPending = false
  const registerItem = () => {
    const entry = {}
    items.push(entry)
    itemsPending = true
    return {
      sync: () => {
        if (!itemsPending)
          return
        itemsPending = false
        itemsVersion.update(n => n + 1)
      },
      position: () => {
        itemsVersion()
        return menuItemPosition(items.indexOf(entry), items.length)
      },
      unregister: () => {
        const at = items.indexOf(entry)
        if (at < 0)
          return
        items.splice(at, 1)
        itemsVersion.update(n => n + 1)
      },
    }
  }
  cleanup(() => {
    slot.unregister()
  })
  const expressive = () => menuCtx.variant() === 'expressive'
  const groupPosition = (): MenuGroupPosition => menuGroupPosition(slot.index(), slot.count())
  const groupInactive = () => hasBeenHovered() && !hovered()
  return (
    <MenuGroupContext.Provider value={{ registerItem, groupPosition, groupInactive }}>
      <View
        testID={props.testID}
        class={props.class}
        onMouseEnter={() => {
          hovered.set(true)
          hasBeenHovered.set(true)
        }}
        onMouseLeave={() => hovered.set(false)}
        style={[
          expressive()
            ? {
                marginTop: slot.index() > 0
                  ? menus.gap()
                  : undefined,
                paddingTop: menus.groupPadding(),
                paddingBottom: menus.groupPadding(),
                paddingLeft: GROUP_HORIZONTAL_INSET,
                paddingRight: GROUP_HORIZONTAL_INSET,
                flexDirection: 'column',
                alignItems: 'stretch',
                ...menuGroupSurface(md, menus, {
                  color: menuCtx.color(),
                  position: groupPosition(),
                  inactive: groupInactive(),
                }),
                transitionProperty: 'borderRadius',
                ...springTransition(springFrom(md, 'defaultEffects'), bezierFrom(md, 'standard')),
                ...noTransitionWhenReduced(),
              }
            : {},
          props.style,
        ]}
      >
        {props.children}
      </View>
    </MenuGroupContext.Provider>
  )
}
