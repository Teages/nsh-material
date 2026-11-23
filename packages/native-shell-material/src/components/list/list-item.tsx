/**
 * ListItem's root layer: the row's frame, its role/state/anchor surface and the interaction styles
 * that carry the expressive shape ladder. The body it wraps is `./item-body` (or
 * `./item-multi-body` when the row splits into one element per action).
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {ListItem,ListItemDefaults,SwipeToDismissBox}.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/ListTokens.kt
 */

import type { ListTokenContract } from './tokens'
import type { ListItemProps } from './types'

import { View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { listFocusIndicator } from './colors'
import { listContext } from './context'
import { listItemHeight, shapeTransition } from './data'
import { ListItemBody } from './item-body'
import { ListItemMultiBody } from './item-multi-body'
import { createListItemModel } from './model'
import { LIST_TOKEN_NAME, LIST_TOKENS } from './tokens'

/**
 * One row of a list: leading slot, overline/headline/supporting column and
 * trailing slots. A row with `onPress` is a button.
 */
export function ListItem(props: ListItemProps) {
  const md = useMaterialTheme()
  const tokens = useCompTokens<ListTokenContract>(LIST_TOKEN_NAME, LIST_TOKENS)
  // The list's shared contract; a standalone row gets `undefined` and keeps its own behavior.
  const list = listContext()
  const m = createListItemModel(props, { tokens, md, list })

  return (
    <View
      testID={m.props.testID}
      // In the multi-action form the CONTAINER is not an element: it takes no press and carries
      // no name (a labelled or pressable container would swallow the actions inside it).
      role={m.multiAction()
        ? undefined
        : m.rowRole()}
      disabled={m.props.disabled}
      onPress={m.multiAction()
        ? undefined
        : m.props.onPress}
      onLongPress={m.multiAction()
        ? undefined
        : m.props.onLongPress}
      accessibilityLabel={m.multiAction()
        ? undefined
        : m.accessibilityName()}
      accessibilityState={m.multiAction()
        ? undefined
        : m.rowState()}
      focusable={m.multiAction()
        ? undefined
        : m.keyRow()
          ? m.focusStop()
          : false}
      ref={m.onRef}
      onTouchStart={m.keyRow() && !m.multiAction()
        ? (e) => {
            if (!m.props.disabled)
              m.ripple.touchProps.onTouchStart(e)
          }
        : undefined}
      onMouseEnter={() => {
        if (m.interactive())
          m.hovered.set(true)
      }}
      onMouseLeave={() => {
        m.hovered.set(false)
      }}
      onFocus={() => {
        if (m.keyRow() && m.props.disabled !== true)
          m.focused.set(true)
        if (m.rowIndex() >= 0) {
          m.list?.enter()
          m.rovingItem()?.onFocus()
        }
      }}
      onBlur={() => {
        m.focused.set(false)
        const index = m.rowIndex()
        if (index >= 0) {
          m.rovingItem()?.onBlur()
          m.list?.leave(index)
        }
      }}
      onPressDown={m.keyRow() && !m.multiAction()
        ? (e) => {
            if (!m.props.disabled) {
              m.pressed.set(true)
              m.ripple.touchProps.onPressDown(e)
            }
          }
        : undefined}
      onPressUp={m.keyRow() && !m.multiAction()
        ? () => {
            m.pressed.set(false)
            m.ripple.touchProps.onPressUp()
          }
        : undefined}
      onLayout={m.multiAction()
        ? undefined
        : m.ripple.touchProps.onLayout}
      android={
        m.props.onPress !== undefined && !m.multiAction()
          ? {
              ripple: { color: m.colors().ripple, foreground: true },
            }
          : undefined
      }
      class={m.props.class}
      style={[
        {
          flexDirection: 'row',
          // The hub measurements: everything centers vertically except at the three-line height.
          alignItems: m.lines() === 3
            ? 'flex-start'
            : 'center',
          minHeight: listItemHeight(m.lines(), tokens),
          // md.comp.list.list-item.{leading,trailing,top,bottom,between}-space
          paddingLeft: tokens.listItem.leadingSpace(),
          paddingRight: tokens.listItem.trailingSpace(),
          paddingTop: tokens.listItem.topSpace(),
          paddingBottom: tokens.listItem.bottomSpace(),
          columnGap: tokens.listItem.betweenSpace(),
          borderRadius: m.showFocus()
            ? m.radiusFocus()
            : m.radiusRest(),
          backgroundColor: m.showFocus()
            ? m.colors().focusBackground
            : m.colors().container,
          // A dragged row reads its own elevation row (md.sys.elevation.level4).
          boxShadow: (m.dragged()
            ? tokens.listItem.dragged.container.elevation()
            : tokens.listItem.container.elevation()).boxShadow ?? undefined,
          // A lifted row paints above its neighbours so the level-4 shadow is not covered.
          zIndex: m.dragged()
            ? 1
            : 0,
          ...shapeTransition(md),
          // The row's own frame clips its pressed ink; a dragged row leaves it open for the shadow.
          overflow: m.dragged()
            ? 'visible'
            : 'hidden',
        },
        m.props.style,
      ]}
      // The shape ladder rides the interaction styles; pressed has NO background — the ink IS
      // the pressed feedback.
      hoverStyle={
        m.props.onPress && !m.multiAction()
          ? {
              backgroundColor: m.colors().hoverBackground,
              borderRadius: m.radiusHover(),
            }
          : undefined
      }
      focusStyle={
        m.props.onPress && !m.multiAction()
          ? {
              backgroundColor: m.colors().focusBackground,
              borderRadius: m.radiusFocus(),
            }
          : undefined
      }
      focusVisibleStyle={listFocusIndicator(tokens)}
      activeStyle={m.props.onPress && !m.multiAction()
        ? {
            borderRadius: m.radiusPressed(),
          }
        : undefined}
    >
      {m.multiAction()
        ? <ListItemMultiBody model={m} />
        : <ListItemBody model={m} />}
    </View>
  )
}
