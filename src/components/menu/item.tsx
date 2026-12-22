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

import type { ListTokenContract } from '../list/tokens'
import type { MenusTokenContract, MenuTokenContract } from './tokens'
import type { MenuItemProps } from './types'

import { cleanup, View } from 'nsh'
import { RenderIconSlot } from '../../foundation/icon-slot'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { noTransitionWhenReduced } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { springTransition } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, springFrom } from '../../foundation/token/read'
import { LIST_TOKENS } from '../list/tokens'
import { menuFocusIndicator } from './colors'
import { MenuContext, MenuGroupContext, SubmenuScope } from './context'
import { createMenuItemGesture } from './gesture'
import { MenuItemContent } from './item-content'
import { createMenuItemModel } from './item-model'
import { MenuItemSubmenu } from './item-submenu'
import { MENU_TOKEN_NAME, MENU_TOKENS, MENUS_TOKEN_NAME, MENUS_TOKENS } from './tokens'

export function MenuItem(props: MenuItemProps) {
  const md = useMaterialTheme()
  // Press feedback only: a focus change does not paint the ink.
  const ripple = createRipple()
  const tokens = useCompTokens<MenuTokenContract>(MENU_TOKEN_NAME, MENU_TOKENS)
  const menus = useCompTokens<MenusTokenContract>(MENUS_TOKEN_NAME, MENUS_TOKENS)
  const listTokens = useCompTokens<ListTokenContract>('list', LIST_TOKENS)
  const menuCtx = MenuContext()
  const parentToken = SubmenuScope()
  const groupCtx = MenuGroupContext()
  const model = createMenuItemModel(props, {
    md,
    tokens,
    menus,
    listTokens,
    menuCtx,
    parentToken,
    groupCtx,
  })
  const gesture = createMenuItemGesture(model, ripple)

  cleanup(model.unregister)

  return (
    <View
      {...gesture}
      ref={model.setRowNode}
      focusable={model.menuCtx.isStop(model.row)}
      role={model.role()}
      accessibilityLabel={model.accessibleLabel()}
      accessibilityState={model.accessibilityState()}
      testID={props.testID}
      disabled={props.disabled}
      onPress={props.disabled
        ? undefined
        : ripple.wrapOnPress(() => model.activate())}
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
          // Expressive shape morph: grouped rows follow their first/middle/last slot;
          // selected rows take the medium corner.
          ...model.itemRadii(),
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
      // The focus layer and ring both follow `focus-visible:`. A pointer open
      // still places focus on the first enabled row without drawing either cue.
      focusVisibleStyle={{
        backgroundColor: model.colors().focusBackground,
        ...menuFocusIndicator(tokens),
      }}
    >
      {ripple.ink(model.colors().pressed)}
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
        : <RenderIconSlot slot={props.icon} size={model.iconSize()} color={model.colors().leadingIcon} />}
      <MenuItemContent model={model} />
      {/* The selected row's trailing check; an explicit `trailingIcon` renders
          after it. */}
      {props.selected
        ? (
            <InternalGlyph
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
        : <RenderIconSlot slot={props.trailingIcon} size={model.iconSize()} color={model.colors().trailingIcon} />}
      {/* The submenu indicator: a trailing chevron on a row whose `submenu`
          slot is set; a disabled row draws it in the disabled content color. */}
      {props.submenu != null
        ? (
            <InternalGlyph
              name="arrow-forward"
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
