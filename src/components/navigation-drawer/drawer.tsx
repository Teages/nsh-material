/**
 * The navigation drawer presenter: the docked inline sheet for the standard/dismissible variants,
 * or the modal overlay kept mounted through its exit.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

import type { NavigationDrawerProps } from './types'

import { effect, signal } from 'nsh'
import { NavigationDrawerContent } from './content'
import { NavigationDrawerDock } from './dock'
import { bindDrawerEscape } from './keys'
import { NavigationDrawerOverlay } from './overlay'

/**
 * The side sheet of destinations: modal (default), standard (permanent dock) or
 * dismissible (the dock while open).
 */
export function NavigationDrawer(props: NavigationDrawerProps) {
  const variant = () => props.variant ?? 'modal'
  const open = () => props.open ?? true
  const modal = () => variant() === 'modal'
  const docked = () => !modal() && (variant() === 'standard' || open())

  // The overlay stays mounted until its exit finishes (`onExited`).
  const mounted = signal(false)
  effect(() => {
    if (modal() && open())
      mounted.set(true)
  })

  // Escape walks the scrim-tap path.
  bindDrawerEscape({
    modal,
    open,
    onDismiss: () => props.onDismiss?.(),
  })

  return (
    <>
      <If when={docked()}>
        <NavigationDrawerDock {...props}>
          <NavigationDrawerContent {...props} />
        </NavigationDrawerDock>
      </If>
      <If when={modal()}>
        <If when={mounted()}>
          <NavigationDrawerOverlay {...props} onExited={() => mounted.set(false)}>
            <NavigationDrawerContent {...props} focusFirstOnMount />
          </NavigationDrawerOverlay>
        </If>
      </If>
    </>
  )
}
