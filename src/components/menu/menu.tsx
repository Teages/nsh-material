/**
 * Menu's mount wrapper: keeps the panel mounted from the first open until its exit
 * animation finishes, and binds Escape while the panel sits in place.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

import type { MenuProps } from './types'

import { cleanup, effect, Keyboard, keymap, signal } from 'nsh'
import { MenuSurface } from './surface'

export function Menu(props: MenuProps) {
  // The panel mounts when opened and stays mounted until its exit animation finishes.
  const mounted = signal(false)
  effect(() => {
    if (props.open)
      mounted.set(true)
  })

  // Escape closes while open. The anchored mode does not bind here: the panel's Overlay
  // takes Escape and the Android back button through `onCancel`, routed to the TOP
  // overlay first. `when: "always"` because the default would drop Escape while a
  // surface under the menu holds the focus.
  effect(() => {
    if (!props.open || props.anchor != null)
      return
    const unbind = keymap.bind(
      'escape',
      () => {
        Keyboard.dismiss()
        props.onDismiss?.()
      },
      { when: 'always' },
    )
    cleanup(unbind)
  })

  return (
    <If when={mounted()}>
      <MenuSurface {...props} onExited={() => mounted.set(false)} />
    </If>
  )
}
