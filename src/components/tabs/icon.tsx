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
import type { TabIcon } from './types'
import { View } from 'nsh'
import { RenderIconSlot } from '../../foundation/icon-slot'
import { BadgeSlot } from '../badge'
import { iconFrameBox } from './layout'

/** The icon slot; stacked, a badge pins to the icon's top-trailing corner through BadgeSlot. */
export function TabIconSlot(props: {
  icon: TabIcon | undefined
  leading: boolean
  badge: JSX.Element | undefined
  size: number
  color: string
}): JSX.Element | null {
  return (
    <If when={props.icon !== undefined}>
      <If
        when={props.leading || props.badge === undefined}
        else={(
          <View style={iconFrameBox(props.size)}>
            <RenderIconSlot slot={props.icon} size={props.size} color={props.color} />
            <BadgeSlot>{props.badge}</BadgeSlot>
          </View>
        )}
      >
        <RenderIconSlot slot={props.icon} size={props.size} color={props.color} />
      </If>
    </If>
  )
}
