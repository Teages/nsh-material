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
import type { IconSlot } from '../../foundation/icon-slot'

import { View } from 'nsh'
import { RenderIconSlot } from '../../foundation/icon-slot'

export interface LoadingSlotProps {
  /** The leading icon slot, whatever form it takes (a constructor or an element); omitted, the spinner stands alone. */
  icon: IconSlot | undefined
  /** The icon's size, colour and weight hint, as the resting leading slot gives them. */
  size: number
  color: string
  strokeWidth?: number
  spinner: JSX.Element
}

/**
 * NOTE: with an icon the slot keeps its width (the icon stays mounted, hidden,
 * and the spinner overlays it); without one the spinner widens the button.
 */
export function LoadingSlot(props: LoadingSlotProps) {
  if (!props.icon)
    return props.spinner
  return (
    <View style={{ position: 'relative', flexShrink: 0 }}>
      <View style={{ opacity: 0 }}>
        <RenderIconSlot
          slot={props.icon}
          size={props.size}
          color={props.color}
          strokeWidth={props.strokeWidth}
        />
      </View>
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
