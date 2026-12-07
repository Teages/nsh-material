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

import { computed, View } from 'nsh'
import { Icon, iconData, iconName } from '../../foundation/icon'
import { createRipple } from '../../foundation/ripple'
import { withAlpha } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { stateLayerOpacityFrom } from '../../foundation/token/read'
import { searchActionTargetBox } from './layout'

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
      onPress={props.onPress === undefined
        ? undefined
        : ripple.wrapOnPress(props.onPress)}
      testID={props.testID}
      {...ripple.touchProps}
      style={searchActionTargetBox()}
      hoverStyle={{
        backgroundColor: hoverBg(),
      }}
      // The focus layer follows `focus-visible:` (the target publishes no ring):
      // the focus a press leaves behind draws no layer.
      focusVisibleStyle={{
        backgroundColor: focusBg(),
      }}
    >
      {ripple.ink({
        color: props.color,
        opacity: stateLayerOpacityFrom(md, 'pressed'),
      })}
      <Icon name={iconName(props.icon)} icon={iconData(props.icon)} size={props.iconSize} color={props.color} />
    </View>
  )
}
