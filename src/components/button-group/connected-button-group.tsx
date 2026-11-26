/**
 * `ConnectedButtonGroup`: the historical export, `ButtonGroup` with the variant pinned to
 * connected.
 *
 * References:
 * - .agents/skills/material-design/references/components/button-groups/{overview,specs}.md
 * - .agents/skills/material-implementation/source/androidx-material3/ButtonGroup.kt
 */

import type { ConnectedButtonGroupProps } from './types'
import { ButtonGroup } from './button-group'

/** The historical export: `ButtonGroup` with the variant pinned to connected. */
export function ConnectedButtonGroup(props: ConnectedButtonGroupProps) {
  return <ButtonGroup {...props} variant="connected" />
}
