/**
 * Menu's row layer: the interactive row's frame (role, accessible state, press target and
 * the per-state fill) with its leading slot, label column, selected check, trailing slot
 * and cascading submenu composed around it.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

import type { JSX } from 'nsh'
import type { IconName } from '../../foundation/icon'
import type { ListTokenContract } from '../list/tokens'
import type { MenusTokenContract, MenuTokenContract } from './tokens'
import type { MenuIcon, MenuItemProps } from './types'

import { cleanup, platform, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { noTransitionWhenReduced } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { springTransition } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { LIST_TOKENS } from '../list/tokens'
import { menuFocusIndicator } from './colors'
import { MenuContext, SubmenuScope } from './context'
import { createMenuItemGesture } from './gesture'
import { MenuItemContent } from './item-content'
import { createMenuItemModel } from './item-model'
import { MenuItemSubmenu } from './item-submenu'
import { MENU_TOKEN_NAME, MENU_TOKENS, MENUS_TOKEN_NAME, MENUS_TOKENS } from './tokens'

const IS_ANDROID = platform.os === 'android'

/** The submenu glyph: the house 24-grid directional arrow. */
const SUBMENU_ICON: IconName = 'arrow-forward'

/** Renders an icon slot: a name becomes a sized, coloured Icon; an element passes through. */
function renderIconSlot(spec: MenuIcon | undefined, size: number, color: string): JSX.Element | null {
  if (spec === undefined)
    return null
  return isIconSource(spec)
    ? <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
    : spec
}

export function MenuItem(props: MenuItemProps) {
  const md = useMaterialTheme()
  const ripple = createRipple()
  const tokens = useCompTokens<MenuTokenContract>(MENU_TOKEN_NAME, MENU_TOKENS)
  const menus = useCompTokens<MenusTokenContract>(MENUS_TOKEN_NAME, MENUS_TOKENS)
  const listTokens = useCompTokens<ListTokenContract>('list', LIST_TOKENS)
  const menuCtx = MenuContext()
  const parentToken = SubmenuScope()
  const model = createMenuItemModel(props, {
    md,
    tokens,
    menus,
    listTokens,
    menuCtx,
    parentToken,
  })
  const gesture = createMenuItemGesture(model, ripple)

  cleanup(model.unregister)

  return (
    <View
      {...gesture.handlers}
      ref={model.setRowNode}
      focusable={model.menuCtx.isStop(model.row)}
      role={model.role()}
      accessibilityLabel={model.accessibleLabel()}
      accessibilityState={model.accessibilityState()}
      testID={props.testID}
      disabled={props.disabled}
      onPress={props.disabled
        ? undefined
        : () => model.activate()}
      android={gesture.androidRipple()}
      class={props.class}
      style={[
        {
          position: 'relative',
          // The nested menu list-item row is deprecated, and the standalone list's
          // 56dp one-line height would redesign the baseline menu.
          minHeight: model.itemHeight(),
          flexDirection: 'row',
          alignItems: 'center',
          columnGap: model.rowGap(),
          paddingLeft: model.rowPadding(),
          paddingRight: model.rowPadding(),
          backgroundColor: model.colors().container ?? undefined,
          // Expressive selection shape morph: selected rows take the medium corner.
          borderRadius: model.expressive()
            ? cornerRadiusFrom(
                md,
                props.selected
                  ? menus.selectedItemShape()
                  : menus.itemShape(),
                model.itemHeight(),
              )
            : undefined,
          transitionProperty: model.expressive()
            ? 'backgroundColor, borderRadius'
            : 'backgroundColor',
          ...springTransition(springFrom(md, 'defaultEffects'), bezierFrom(md, 'standard')),
          ...noTransitionWhenReduced(),
          // The row clips its ink; while ITS submenu is open it must not clip the panel.
          overflow: model.submenuOpen()
            ? 'visible'
            : 'hidden',
        },
        props.style,
      ]}
      // The hover/focus layers are the hub's per-state rows composited over the rest fill.
      hoverStyle={{
        backgroundColor: model.colors().hoverBackground,
      }}
      // The focus state layer follows the keyboard focus (`focus:`); the ring is its
      // keyboard cue (`focus-visible:`), so a row the open pass focuses after a press
      // or a tap shows the layer and no ring.
      focusStyle={{
        backgroundColor: model.colors().focusBackground,
      }}
      focusVisibleStyle={menuFocusIndicator(tokens)}
    >
      {/* The pressed ink (non-Android), clipped by this row's frame; color =
          the state layer's content color. */}
      {IS_ANDROID
        ? null
        : ripple.ink(model.colors().pressed)}
      {props.leading !== undefined
        ? (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{ pointerEvents: 'none' }}
            >
              {props.leading}
            </View>
          )
        : renderIconSlot(
            props.icon,
            model.iconSize(),
            model.colors().leadingIcon,
          )}
      <MenuItemContent model={model} />
      {/* The selected row's trailing check; an explicit `trailingIcon` renders
          after it. */}
      {props.selected
        ? (
            <Icon
              name="check"
              size={model.iconSize()}
              color={model.colors().trailingIcon}
            />
          )
        : null}
      {props.trailing !== undefined
        ? (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{ pointerEvents: 'none' }}
            >
              {props.trailing}
            </View>
          )
        : renderIconSlot(
            props.trailingIcon,
            model.iconSize(),
            model.colors().trailingIcon,
          )}
      {/* The submenu indicator: a trailing chevron on a row whose `submenu`
          slot is set; a disabled row draws it in the disabled content color. */}
      {props.submenu != null
        ? (
            <Icon
              name={SUBMENU_ICON}
              size={model.iconSize()}
              color={props.disabled
                ? model.colors().trailingIcon
                : listTokens.listItem.trailingIcon.color()}
            />
          )
        : null}
      {props.submenu != null
        ? <MenuItemSubmenu model={model} />
        : null}
    </View>
  )
}
