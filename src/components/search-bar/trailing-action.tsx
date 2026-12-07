/**
 * The search bar's trailing icon button: the auto-clear, the caller's `trailingIcon` and each
 * `trailingActions` row all render through it.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 */

import type { SearchBarIcon } from './types'

import { View } from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { withAlpha } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { stateLayerOpacityFrom } from '../../foundation/token/read'
import { renderIconSlot } from './icon-slot'

export interface SearchBarTrailingActionProps {
  icon: Exclude<SearchBarIcon, null>
  iconSize: number
  target: number
  color: () => string
  hoverOpacity: number
  pressedOpacity: number
  accessibilityLabel: string
  onPress?: () => void
  disabled?: boolean
  testID?: string
}

export function SearchBarTrailingAction(props: SearchBarTrailingActionProps) {
  const md = useMaterialTheme()
  const ripple = createRipple()
  const layer = props.color
  return (
    <View
      role="button"
      accessibilityLabel={props.accessibilityLabel}
      onPress={props.disabled || props.onPress === undefined
        ? undefined
        : ripple.wrapOnPress(props.onPress)}
      disabled={props.disabled}
      testID={props.testID}
      {...ripple.touchProps}
      style={{
        width: props.target,
        height: props.target,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: props.target / 2,
        // The round target clips the ink to its own circle.
        overflow: 'hidden',
      }}
      activeStyle={{
        backgroundColor: withAlpha(layer(), props.pressedOpacity),
      }}
      hoverStyle={{
        backgroundColor: withAlpha(layer(), props.hoverOpacity),
      }}
      focusStyle={{
        backgroundColor: withAlpha(layer(), stateLayerOpacityFrom(md, 'focus')),
      }}
    >
      {ripple.ink({
        color: layer(),
        opacity: props.pressedOpacity,
      })}
      {renderIconSlot(props.icon, props.iconSize, layer())}
    </View>
  )
}
