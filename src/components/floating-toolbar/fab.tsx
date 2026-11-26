/**
 * The floating pill's paired-FAB layer: the caller's element beside the pill in both expansion states,
 * measured into the overflow budget with its gap.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingToolbar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/FloatingToolbarTokens.kt
 */

import type { JSX } from 'nsh'
import { View } from 'nsh'
import { floatingToolbarFabBox } from './layout'

/**
 * The FAB slot. The element sizes itself (androidx constrains the slot); its real
 * frame feeds the overflow budget in the pill's main axis.
 */
export function FloatingToolbarFab(props: {
  horizontal: () => boolean
  /** `floating.fab.betweenSpace`, read live so a theme override reaches the reserve. */
  betweenSpace: () => number
  onMeasure: (main: number) => void
  testID?: string
  children?: JSX.Element
}) {
  return (
    <View
      testID={props.testID}
      onLayout={({ bounds }) => props.onMeasure(
        (props.horizontal()
          ? bounds.size.width
          : bounds.size.height)
        // The gap is part of the FAB's reserved room (androidx's ToolbarToFabGap).
        + props.betweenSpace(),
      )}
      style={floatingToolbarFabBox()}
    >
      {props.children}
    </View>
  )
}
