/**
 * The tab's icon slot: an icon name (sized + colored by the tab) or a caller element, and the stacked
 * tab's badge pinned to the icon's top-trailing corner.
 *
 * References:
 * - .agents/skills/material-design/references/components/tabs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tab,TabRow}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Primary,Secondary}NavigationTabTokens.kt
 */

import type { JSX } from 'nsh'
import type { TabIcon, TabItem } from './types'
import { View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { BadgeSlot } from '../badge'
import { iconFrameBox } from './layout'

/** Renders an icon slot per the icon contract (name → sized + colored; element → untouched). */
function renderIconSlot(
  spec: TabIcon | undefined,
  size: number,
  color: string,
): JSX.Element | null {
  if (spec === undefined)
    return null
  return isIconSource(spec)
    ? (
        <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
      )
    : (
        spec
      )
}

/** The icon slot; stacked, a badge pins to the icon's top-trailing corner through BadgeSlot. */
export function renderTabIcon(input: {
  tab: TabItem
  leading: boolean
  size: number
  color: string
}): JSX.Element | null {
  const icon = renderIconSlot(input.tab.icon, input.size, input.color)
  if (icon === null)
    return null
  if (input.leading)
    return icon
  if (input.tab.badge === undefined)
    return icon
  return (
    <View style={iconFrameBox(input.size)}>
      {icon}
      <BadgeSlot>{input.tab.badge}</BadgeSlot>
    </View>
  )
}
