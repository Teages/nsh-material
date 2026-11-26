/**
 * The docked run's attached FAB layer: the caller's element in a fixed-width wrapper, off the run by
 * the floating set's `fab.betweenSpace`, reporting its real frame.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 *   (FlexibleBottomAppBar, BottomAppBarDefaults)
 */

import type { Bounds, JSX } from 'nsh'
import { View } from 'nsh'
import { dockedToolbarFabBox } from './layout'

export function DockedToolbarFab(props: {
  side: 'start' | 'end'
  /** `floating.fab.betweenSpace`, read live so a theme override reaches the wrapper. */
  betweenSpace: () => number
  onLayout: (e: { bounds: Bounds }) => void
  children?: JSX.Element
}) {
  return (
    <View
      style={dockedToolbarFabBox({
        side: props.side,
        betweenSpace: props.betweenSpace(),
      })}
      onLayout={props.onLayout}
    >
      {props.children}
    </View>
  )
}
