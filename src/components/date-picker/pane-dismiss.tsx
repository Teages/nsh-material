/**
 * DatePicker's pane-dismiss binding: an invisible view that closes an open month/year overlay on
 * Escape while it is mounted.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/accessibility.md (§Keyboard
 *   navigation)
 * - .agents/skills/material-implementation/source/androidx-material3/DatePicker.kt
 */

import { cleanup, effect, keymap, View } from 'nsh'

/** Escape binding for an open month/year pane (it mounts with the pane, so `keymap` runs it first). */
export function PaneDismiss(props: { onDismiss: () => void }) {
  effect(() => {
    const unbind = keymap.bind(
      'escape',
      () => props.onDismiss(),
      { when: 'always' },
    )
    cleanup(unbind)
  })
  return <View focusable={false} accessible={false} style={{ width: 0, height: 0 }} />
}
