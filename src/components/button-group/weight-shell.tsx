/**
 * Button Group's weight shell: the padding-free flex share a segment and the overflow trigger ride
 * while the group is in a shell mode (a stretched connected row, or a vertical expand group).
 *
 * References:
 * - .agents/skills/material-design/references/components/button-groups/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/ButtonGroup.kt
 */

import type { JSX } from 'nsh'
import { View } from 'nsh'

/**
 * The weight shell: the spec weights ride a flexBasis-0 share, so it MUST stay free of padding and
 * border (the engine floors a flex item's basis at padding+border).
 */
export function ButtonGroupWeightShell(props: {
  /** The row's live flex weight (1 at rest). */
  grow: () => number
  /** The item's own minimum, so the shell does not floor at its content's. */
  minWidth?: number
  children: JSX.Element
}) {
  return (
    <View
      style={{
        flexBasis: 0,
        flexGrow: props.grow(),
        minWidth: props.minWidth,
        alignItems: 'stretch',
      }}
    >
      {props.children}
    </View>
  )
}
