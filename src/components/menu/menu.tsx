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

import { cleanup, effect, Keyboard, keymap, untracked } from 'nsh'
import { createMountLatch } from '../../foundation/motion'
import { suppressTooltips } from '../tooltip/open-tooltips'
import { MenuSurface } from './surface'

export function Menu(props: MenuProps) {
  // The panel mounts when opened and stays mounted until its exit animation finishes.
  const mount = createMountLatch(() => props.open)

  let returnOnExit = false
  const cancel = () => {
    Keyboard.dismiss()
    returnOnExit = props.returnFocus !== undefined
    props.onDismiss?.()
  }
  const exited = () => {
    mount.markExited()
    if (!returnOnExit)
      return
    returnOnExit = false
    setTimeout(() => {
      if (!props.open)
        props.returnFocus?.()
    }, 0)
  }

  // An open menu suppresses every non-controlled tooltip: they hide at once and ignore triggers
  // until the last open menu closes.
  effect(() => {
    if (!props.open)
      return
    const release = untracked(suppressTooltips)
    cleanup(() => untracked(release))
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
      cancel,
      { when: 'always' },
    )
    cleanup(unbind)
  })

  return (
    <If when={mount.mounted()}>
      <MenuSurface {...props} onExited={exited} onCancel={cancel} />
    </If>
  )
}
