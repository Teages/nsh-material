/**
 * MenuItem's read model: the row's interaction signals, its handle in the surface's focus
 * model, the measurements and per-state colors it resolves, and the press/hover actions.
 * Every member is a closure — the row body runs once, so a style expression is where a
 * read becomes a dependency. Placement stays out: `./item` composes it.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

import type { ViewRef } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { ListTokenContract } from '../list/tokens'
import type { MenuContextValue, MenuFocusRow, MenuGroupContextValue } from './context'
import type { MenusTokenContract, MenuTokenContract } from './tokens'
import type { MenuItemInteraction, MenuItemProps } from './types'

import { effect, Keyboard, signal, untracked } from 'nsh'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { menuItemColors } from './colors'
import { expressiveMenuItemColors } from './colors-expressive'
import { menuShapeRadii } from './data'
import { menuItemRadii } from './layout'

/** The baseline measurement: rows keep 48dp (the standalone list's 56 is taller). */
const ITEM_HEIGHT = 48
/** The baseline icon measurement (leading/trailing slots, check, submenu glyph). */
const ITEM_ICON_SIZE = 24
const ITEM_PADDING_H = 12
const ITEM_GAP = 12

export function createMenuItemModel(
  props: MenuItemProps,
  input: {
    md: BaseTheme
    tokens: ComponentTokenTree<MenuTokenContract>
    menus: ComponentTokenTree<MenusTokenContract>
    listTokens: ComponentTokenTree<ListTokenContract>
    /** The surface's focus model, read in the item body and passed in. */
    menuCtx: MenuContextValue
    /** The token of the submenu panel this row sits in (null at the root panel). */
    parentToken: unknown
    /** The enclosing `MenuGroup`, if any, for positional item shapes. */
    groupCtx: MenuGroupContextValue | null
  },
) {
  const { md, tokens, menus, listTokens, menuCtx, parentToken, groupCtx } = input
  const expressive = () => menuCtx.variant() === 'expressive'
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)
  const interaction = (): MenuItemInteraction =>
    props.disabled
      ? 'rest'
      : pressed()
        ? 'pressed'
        : focused()
          ? 'focus'
          : hovered()
            ? 'hover'
            : 'rest'
  // This row's submenu identity on the menu-wide open path (one CHAIN of submenus).
  const token = {}
  const submenuOpen = () => menuCtx.path().includes(token)
  /** This row's view, for the surface's focus model; unregistered with the row. */
  const rowHost: { node: ViewRef | undefined } = { node: undefined }
  const setRowNode = (node: ViewRef) => {
    rowHost.node = node
  }
  // Latched in the body: reading `submenu` from an event handler would build it
  // outside the render pass, where no theme is in reach.
  const hasSubmenu = props.submenu != null
  // Filled in once `row` exists; the focus pass calls them after this render.
  const focusApi: { note: () => void, activate: () => void } = {
    note: () => {},
    activate: () => {},
  }
  const row: MenuFocusRow = {
    node: () => rowHost.node,
    label: () => props.label,
    disabled: () => props.disabled === true,
    hidden: () => parentToken != null && !menuCtx.path().includes(parentToken),
    hasSubmenu: () => hasSubmenu,
    openSubmenu: () => {
      if (props.disabled || !hasSubmenu)
        return
      menuCtx.openAt(token, parentToken)
      // The submenu's rows mount with its panel; the surface focuses the first of them.
      menuCtx.focusPanel(token)
    },
    noteFocus: () => focusApi.note(),
    activate: () => focusApi.activate(),
    token,
    panel: parentToken,
  }
  const rowRegistration = menuCtx.registerRow(row)
  const groupItem = groupCtx?.registerItem()
  // Body registrations are plain (tree order); publish them from an effect after the bodies
  // finish, outside the body and the effect's tracking scope.
  effect(() => {
    untracked(() => {
      rowRegistration.sync()
      groupItem?.sync()
    })
  })
  const unregister = () => {
    rowRegistration.unregister()
    groupItem?.unregister()
  }
  const color = () => menuCtx.color()
  const itemHeight = () => expressive()
    ? menus.itemHeight()
    : ITEM_HEIGHT
  const itemRadii = () => {
    if (!expressive())
      return {}
    if (groupItem && groupCtx) {
      return menuItemRadii(
        groupItem.position(),
        props.selected === true,
        menuShapeRadii(md, menus),
        groupCtx.groupPosition(),
        groupCtx.groupInactive(),
      )
    }
    return {
      borderRadius: cornerRadiusFrom(
        md,
        props.selected
          ? menus.selectedItemShape()
          : menus.itemShape(),
        itemHeight(),
      ),
    }
  }
  const iconSize = () => expressive()
    ? menus.iconSize()
    : ITEM_ICON_SIZE
  const rowPadding = () => expressive()
    ? menus.leadingSpace()
    : ITEM_PADDING_H
  const rowGap = () => expressive()
    ? menus.betweenSpace()
    : ITEM_GAP
  const colors = () =>
    expressive()
      ? expressiveMenuItemColors(
          menuCtx.color(),
          {
            selected: props.selected,
            disabled: props.disabled,
            interaction: interaction(),
          },
          menus,
        )
      : menuItemColors(
          {
            selected: props.selected,
            disabled: props.disabled,
            interaction: interaction(),
          },
          listTokens,
          tokens,
        )

  focusApi.note = () => {
    menuCtx.noteFocus(row)
    if (!props.disabled)
      focused.set(true)
  }
  focusApi.activate = () => {
    if (props.disabled)
      return
    Keyboard.dismiss()
    if (hasSubmenu) {
      if (submenuOpen())
        menuCtx.closeAll()
      else row.openSubmenu()
      return
    }
    menuCtx.closeAll()
    props.onPress?.()
  }

  /** The row's a11y role: a plain item, a checkbox or a radio per its selection mode. */
  const role = (): 'menuitem' | 'menuitemcheckbox' | 'menuitemradio' =>
    props.selected === undefined
      ? 'menuitem'
      : props.selectMode === 'multiple'
        ? 'menuitemcheckbox'
        : 'menuitemradio'

  const accessibilityState = () =>
    props.disabled || props.selected !== undefined || props.submenu != null
      ? {
          ...(props.disabled
            ? { disabled: true }
            : {}),
          // A menuitemradio/menuitemcheckbox reports `checked`; the plain
          // menuitem role takes neither checked nor selected (ARIA).
          ...(props.selected !== undefined
            ? { checked: props.selected === true }
            : {}),
          ...(props.submenu != null
            ? {
                expanded: submenuOpen(),
              }
            : {}),
        }
      : undefined

  /** One accessible name for the row; the supporting/badge text is composed here. */
  const accessibleLabel = () => [
    props.label,
    props.supportingText,
    props.badgeLabel,
  ].filter(Boolean).join(', ')

  /** Hover moves the chain's focus: a submenu row opens its panel, a plain row closes deeper child submenus while keeping its own panel open. */
  const hoverRow = () => {
    if (props.disabled)
      return
    if (hasSubmenu)
      menuCtx.openAt(token, parentToken)
    else menuCtx.closeChildrenOf(parentToken)
  }

  return {
    props,
    md,
    tokens,
    menus,
    listTokens,
    menuCtx,
    parentToken,
    expressive,
    hovered,
    focused,
    pressed,
    interaction,
    token,
    submenuOpen,
    hasSubmenu,
    row,
    setRowNode,
    unregister,
    color,
    itemHeight,
    iconSize,
    rowPadding,
    rowGap,
    colors,
    itemRadii,
    noteFocus: focusApi.note,
    activate: focusApi.activate,
    role,
    accessibilityState,
    accessibleLabel,
    hoverRow,
  }
}

export type MenuItemModel = ReturnType<typeof createMenuItemModel>
