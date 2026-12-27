/**
 * The search bar's trailing icon button: the auto-clear, the caller's `trailingIcon` and each
 * `trailingActions` row all render through it.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 */

import type { ViewStyle } from 'nsh'
import type { IconSlot } from '../../foundation/icon-slot'
import type { BaseTheme } from '../../foundation/token/material-theme'

import { View } from 'nsh'
import { RenderIconSlot } from '../../foundation/icon-slot'
import { createRipple } from '../../foundation/ripple'
import { hitSlopForTarget, withAlpha } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { stateLayerOpacityFrom } from '../../foundation/token/read'

/** NOTE: no search-bar `focus.indicator` row exists; the ring reads the sys rows. */
function searchBarTrailingFocusRing(md: BaseTheme): ViewStyle {
  const thickness = md.sys.state.focusIndicator.thickness()
  const offset = md.sys.state.focusIndicator.outerOffset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: md.sys.color.secondary(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

export interface SearchBarTrailingActionProps {
  /** The action's icon slot: a constructor is sized and coloured here, an element is placed as it is. */
  icon: IconSlot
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
      // A target under the 48dp minimum (the compact pill's) reaches it with invisible hit slop.
      hitSlop={hitSlopForTarget(props.target, props.target)}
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
        // NOTE: no `overflow: hidden` here — a host that clips cuts its own web
        // `hitSlop`; the ink draws in its own clipped overlay below.
      }}
      activeStyle={{
        backgroundColor: withAlpha(layer(), props.pressedOpacity),
      }}
      hoverStyle={{
        backgroundColor: withAlpha(layer(), props.hoverOpacity),
      }}
      // The focus layer and ring both follow `focus-visible:`: the focus a press
      // leaves behind draws neither.
      focusVisibleStyle={{
        backgroundColor: withAlpha(layer(), stateLayerOpacityFrom(md, 'focus')),
        ...searchBarTrailingFocusRing(md),
      }}
    >
      {ripple.ink({
        color: layer(),
        opacity: props.pressedOpacity,
      }, {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderRadius: props.target / 2,
        overflow: 'hidden',
        pointerEvents: 'none',
      })}
      <RenderIconSlot slot={props.icon} size={props.iconSize} color={layer()} />
    </View>
  )
}
