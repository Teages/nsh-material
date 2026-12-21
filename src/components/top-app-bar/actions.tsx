/**
 * The top app bar's trailing actions region: the actions that fit, each its own 48dp button (a
 * descriptor keeps its badge), and the overflow button that opens the rest.
 *
 * References:
 * - .agents/skills/material-design/references/components/app-bars/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   AppBar{,Small,Medium,Large,MediumFlexible,LargeFlexible}Tokens.kt
 */

import type { JSX } from 'nsh'
import type { TopAppBarModel } from './model'
import type { TopAppBarActionItem } from './types'

import { View } from 'nsh'
import { Icon, isIconSource } from '../../foundation/icon'
import { BadgeSlot } from '../badge'
import { AppBarIconButton } from './icon-button'
import { renderAppBarIcon } from './icon-slot'
import { OverflowActions } from './overflow'
import { isActionDescriptor } from './types'

/** A name or descriptor renders the bar's own button; a badge's subtree is hidden from AT. */
function renderAction(m: TopAppBarModel, action: TopAppBarActionItem, index: number): JSX.Element {
  if (!isActionDescriptor(action)) {
    if (!isIconSource(action))
      return action
    const icon = renderAppBarIcon(action, m.trailingIconColor(), m.chromeIconSize())
    if (icon === null)
      return <View />
    return (
      <AppBarIconButton
        icon={icon}
        accessibilityLabel={m.actionSpokenName(action, index)}
        onPress={() => m.props.onActionPress?.(index)}
        testID={m.props.testID
          ? `${m.props.testID}-action-${index}`
          : undefined}
      />
    )
  }
  const icon = () => renderAppBarIcon(action.icon, m.trailingIconColor(), m.chromeIconSize())
  const badgedIcon = () => {
    if (action.badge === undefined)
      return icon()
    return (
      <View
        style={{
          position: 'relative',
          width: m.chromeIconSize(),
          height: m.chromeIconSize(),
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {icon()}
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <BadgeSlot>{action.badge}</BadgeSlot>
        </View>
      </View>
    )
  }
  const control = badgedIcon()
  if (control === null)
    return <View />
  return (
    <AppBarIconButton
      icon={control}
      accessibilityLabel={m.actionSpokenName(action, index)}
      disabled={action.disabled}
      onPress={action.onPress}
      testID={action.testID
        ?? (m.props.testID
          ? `${m.props.testID}-action-${index}`
          : undefined)}
    />
  )
}

/** The region, wrapped in one row (a render helper: the row re-runs with the measured count). */
export function renderTopAppBarActions(m: TopAppBarModel): JSX.Element {
  return (
    <View
      onLayout={m.props.centerAligned
        ? ({ bounds }) => {
            const next = Math.ceil(bounds.size.width)
            if (next !== m.actionsWidth())
              m.actionsWidth.set(next)
          }
        : undefined}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: m.iconButtonSpace(),
      }}
    >
      {m.actionList().slice(0, m.visibleActionCount()).map((action, index) => {
        const slot = renderAction(m, action, index)
        return (
          <View
            style={{ flexDirection: 'row', alignItems: 'center' }}
            onLayout={
              m.props.adaptiveActions
                ? ({ bounds }) => m.recordActionWidth(index, bounds.size.width)
                : undefined
            }
          >
            {slot}
          </View>
        )
      })}
      {m.actionList().length - m.visibleActionCount() > 0
        ? (
            <OverflowActions
              testID={m.props.testID}
              overflowOpen={m.overflowOpen}
              list={m.actionList()}
              count={m.visibleActionCount()}
              actionLabel={m.actionLabel}
              onActionPress={m.props.onActionPress}
              icon={(
                <Icon
                  name="more-vert"
                  size={m.chromeIconSize()}
                  color={m.trailingIconColor()}
                />
              )}
            />
          )
        : null}
    </View>
  )
}
