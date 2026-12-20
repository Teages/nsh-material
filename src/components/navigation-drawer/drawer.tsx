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

import { effect, Keyboard, LayoutAnimation, signal } from 'nsh'
import { ModalSurface } from '../../foundation/modal-surface'
import { layoutAnimationAllowed } from '../../foundation/motion'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { NavigationDrawerContent } from './content'
import { NavigationDrawerDock } from './dock'
import { bindDrawerEscape } from './keys'
import { drawerDismissibleLayout } from './motion'
import { NavigationDrawerOverlay } from './overlay'

/**
 * The side sheet of destinations: modal (default), standard (permanent dock) or
 * dismissible (the dock while open).
 */
export function NavigationDrawer(props: NavigationDrawerProps) {
  const md = useMaterialTheme()
  const variant = () => props.variant ?? 'modal'
  const open = () => props.open ?? true
  const modal = () => variant() === 'modal'
  const docked = () => !modal() && (variant() === 'standard' || open())
  // The overlay's phase is the modal variant AND open (the rail's `overlay()`): a sheet whose
  // `variant` leaves "modal" while it stays open is shown no more, and exits like a dismissed one.
  const overlay = () => modal() && open()

  // The dismissible dock's open/close edge animates the page's reflow (androidx
  // DismissibleNavigationDrawer: DefaultSpatial opens, FastEffects closes). Announced from an
  // effect, so it leads the commit of the flip itself; the dock's first value is its mount.
  let announcedDock: boolean | undefined
  effect(() => {
    if (variant() !== 'dismissible') {
      announcedDock = undefined
      return
    }
    const next = open()
    if (announcedDock !== undefined && announcedDock !== next && layoutAnimationAllowed())
      LayoutAnimation.configureNext(drawerDismissibleLayout(md, next))
    announcedDock = next
  })

  // The overlay stays mounted until its exit finishes (`onExited`).
  const mounted = signal(false)
  effect(() => {
    if (overlay())
      mounted.set(true)
  })

  // One dismissal path for the scrim press AND the native modal's attempts (Escape, the
  // system back, the iOS sheet swipe): the family closes by unmounting after its own exit.
  const dismiss = () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }
  bindDrawerEscape(overlay, dismiss)

  return (
    <>
      <If when={docked()}>
        <NavigationDrawerDock {...props}>
          <NavigationDrawerContent {...props} />
        </NavigationDrawerDock>
      </If>
      {/* Kept mounted until its exit finishes (`onExited`), so a dismiss always
          animates out. */}
      <If when={mounted()}>
        <ModalSurface
          open={mounted()}
          onDismissAttempt={dismiss}
          placement="side-start"
        >
          <NavigationDrawerOverlay
            {...props}
            dismiss={dismiss}
            shown={overlay()}
            onExited={() => mounted.set(false)}
          />
        </ModalSurface>
      </If>
    </>
  )
}
