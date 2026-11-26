/**
 * Button's loading slot: the spinner alone, or over the icon's kept width while the leading icon
 * stays mounted but hidden.
 *
 * References:
 * - .agents/skills/material-design/references/components/buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Filled,FilledTonal,Elevated,Outlined,Text}ButtonTokens.kt
 */

import type { JSX } from 'nsh'
import { View } from 'nsh'

/**
 * NOTE: with an icon the slot keeps its width (the icon stays mounted, hidden,
 * and the spinner overlays it); without one the spinner widens the button.
 */
export function LoadingSlot(props: { icon?: JSX.Element, spinner: JSX.Element }) {
  if (!props.icon)
    return props.spinner
  return (
    <View style={{ position: 'relative', flexShrink: 0 }}>
      <View style={{ opacity: 0 }}>{props.icon}</View>
      <View style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: 'center',
        justifyContent: 'center',
      }}
      >
        {props.spinner}
      </View>
    </View>
  )
}
