/**
 * SearchView's header action target: a 48dp round press host with the ripple and the hover/focus
 * state layers.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{SearchView,Scrim}Tokens.kt
 */

import type { ViewRef } from 'nsh'
import type { IconSource } from '../../foundation/icon'

import { computed, platform, View } from 'nsh'
import { Icon, iconData, iconName } from '../../foundation/icon'
import { createRipple } from '../../foundation/ripple'
import { withAlpha } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { stateLayerOpacityFrom } from '../../foundation/token/read'
import { searchActionTargetBox } from './layout'

// NOTE: Android already draws native press ink. Suppress the JS ink there to avoid a double ripple.
const IS_ANDROID = platform.os === 'android'

export function SearchActionTarget(props: {
  icon: IconSource
  iconSize: number
  color: string
  accessibilityLabel: string
  onPress?: () => void
  testID?: string
  ref?: (node: ViewRef) => void
}) {
  const md = useMaterialTheme()
  const ripple = createRipple()
  // TODO(nsh): Allocating layer colours inside bind getters can interrupt mount
  // — remove the caches when the getters can allocate without interrupting mount.
  const hoverBg = computed(() => withAlpha(props.color, stateLayerOpacityFrom(md, 'hover')))
  const focusBg = computed(() => withAlpha(props.color, stateLayerOpacityFrom(md, 'focus')))
  return (
    <View
      // TODO(nsh): A forwarded ref value can trigger a write to read-only props
      // — remove the callback guard when forwarding cannot write back to props.
      ref={node => props.ref?.(node)}
      role="button"
      accessibilityLabel={props.accessibilityLabel}
      onPress={props.onPress}
      testID={props.testID}
      {...ripple.touchProps}
      // NOTE: the native ripple still takes the opaque icon colour (a full-strength
      // splash) while the ported ink follows the pressed row.
      android={{
        ripple: { color: props.color, foreground: true },
      }}
      style={searchActionTargetBox()}
      hoverStyle={{
        backgroundColor: hoverBg(),
      }}
      focusStyle={{
        backgroundColor: focusBg(),
      }}
    >
      {IS_ANDROID
        ? null
        : ripple.ink({
            color: props.color,
            opacity: stateLayerOpacityFrom(md, 'pressed'),
          })}
      <Icon name={iconName(props.icon)} icon={iconData(props.icon)} size={props.iconSize} color={props.color} />
    </View>
  )
}
