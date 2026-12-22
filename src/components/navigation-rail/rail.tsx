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
  const hideOnCollapse = props.hideOnCollapse ?? true
  // ModalWideNavigationRail's hideOnCollapse=false: the collapsed rail stays
  // inline (preserving the host's layout) while the expanded rail is a modal
  // overlay. The default hideOnCollapse=true keeps the dismissible modal that
  // hides completely when collapsed.
  const persistentCollapsed = () => dismissible && !hideOnCollapse
  // Existing dismissible modals start open; persistent-collapsed starts inline
  // collapsed (androidx ModalWideNavigationRail's default state).
  const open = () => props.open ?? (dismissible && hideOnCollapse)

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
  const overlayMounted = signal(false)
  effect(() => {
    if (overlay())
      overlayMounted.set(true)
  })
  // The inline rail: responsive medium/expanded or non-responsive inline
  // presentations, plus the persistent collapsed rail of hideOnCollapse=false.
  const inline = () =>
    persistentCollapsed() || (!overlayEnabled() && (!responsive || windowClass() !== 'compact'))
  // While the expanded modal covers its persistent collapsed rail, keep the
  // collapsed rail's footprint (so the content does not reflow) but drop its
  // content, role, test id and frame report (androidx renders content only
  // while collapsed).
  const inlinePlaceholder = () => persistentCollapsed() && (overlay() || overlayMounted())
  // One dismissal path for the scrim press AND the native modal's attempts.
  const dismiss = () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }
  bindRailEscape(overlay, dismiss)
  const expandedInline = () =>
    persistentCollapsed()
      ? false
      : responsive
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
          placeholder={inlinePlaceholder()}
        />
      </If>
    </>
  )
}
