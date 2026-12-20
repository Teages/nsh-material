/**
 * The navigation rail presenter: the inline surface, or the dismissible/responsive overlay mounted
 * through its exit.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-rail/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationRail.kt,WideNavigationRail.kt}
 */

import type { NavigationRailOrientation, NavigationRailProps } from './types'

import { effect, Keyboard, signal, windowSize } from 'nsh'
import { ModalSurface } from '../../foundation/modal-surface'
import { bindRailEscape } from './keys'
import { NavigationRailOverlay } from './overlay'
import { NavigationRailSurface } from './surface'

/**
 * The side navigation rail: collapsed, expanded or the dismissible/responsive
 * overlay. The inline presentations are ONE surface, so a variant change morphs
 * the width instead of swapping trees.
 */
export function NavigationRail(props: NavigationRailProps) {
  const responsive = props.responsive ?? false
  const dismissible = props.dismissible ?? false
  const open = () => props.open ?? dismissible

  // M3 window size classes (foundations/layout/breakpoints).
  const windowClass = (): 'compact' | 'medium' | 'expanded' => {
    const width = windowSize().width
    return width < 600
      ? 'compact'
      : width < 840
        ? 'medium'
        : 'expanded'
  }

  // The overlay presentation: an explicit dismissible modal, or the responsive compact class.
  const overlayEnabled = () => dismissible || (responsive && windowClass() === 'compact')
  const overlay = () => overlayEnabled() && open()
  const inline = () => !overlayEnabled() && (!responsive || windowClass() !== 'compact')
  const overlayMounted = signal(false)
  effect(() => {
    if (overlay())
      overlayMounted.set(true)
  })
  // One dismissal path for the scrim press AND the native modal's attempts.
  const dismiss = () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }
  bindRailEscape(overlay, dismiss)
  const expandedInline = () =>
    responsive
      ? windowClass() === 'expanded'
      : (props.variant ?? 'collapsed') === 'expanded'
  const inlineOrientation = (): NavigationRailOrientation | undefined => props.orientation

  return (
    <>
      {/* Kept mounted until its exit finishes (`onExited`), so a dismiss always
          animates out. */}
      <If when={overlayMounted()}>
        <ModalSurface
          open={overlayMounted()}
          onDismissAttempt={dismiss}
          placement="side-start"
        >
          <NavigationRailOverlay
            {...props}
            shown={overlay()}
            onExited={() => overlayMounted.set(false)}
          />
        </ModalSurface>
      </If>
      <If when={inline()}>
        <NavigationRailSurface
          rail={props}
          variant={expandedInline()
            ? 'expanded'
            : 'collapsed'}
          orientation={inlineOrientation()}
        />
      </If>
    </>
  )
}
