/**
 * The dismissible modal overlay: the scrim and the expanded modal rail, mounted through its exit.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-rail/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationRail.kt,WideNavigationRail.kt}
 */

import type { NavigationRailTokenContract } from './tokens'
import type { NavigationRailProps } from './types'

import { computed, Keyboard, signal, View } from 'nsh'
import { createSpringFade } from '../../foundation/motion'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { RAIL_SCRIM_Z } from './constants'
import { bindRailPanelExit, createRailSlide, createRailSlideChannel, railStretchScale } from './motion'
import { NavigationRailSurface } from './surface'
import { NAVIGATION_RAIL_TOKEN_NAME, NAVIGATION_RAIL_TOKENS } from './tokens'

/** The dismissible modal overlay: scrim + the expanded modal rail, mounted through its exit. */
export function NavigationRailOverlay(props: NavigationRailProps & {
  /** The presentation phase (the presenter's `overlay()`); drives both motions. */
  shown: boolean
  /** Reports the finished exit (the presenter unmounts then). */
  onExited: () => void
}) {
  const tokens = useCompTokens<NavigationRailTokenContract>(
    NAVIGATION_RAIL_TOKEN_NAME,
    NAVIGATION_RAIL_TOKENS,
  )
  const md = useMaterialTheme()
  const scrim = createSpringFade('defaultEffects', md)
  // The widest container row parks the panel fully off the start edge.
  const w = tokens.expanded.container.width.maximum()
  // The panel's ONE channel: born parked, sprung in and out in place (DefaultSpatial both ways).
  const panel = createRailSlide(createRailSlideChannel(w), md, w)
  /** The panel's measured rest width: the stretch's extent (the park `w` only until measured). */
  const panelWidth = signal(0)

  bindRailPanelExit({
    panel,
    scrim,
    shown: () => props.shown,
    onExited: () => props.onExited(),
  })

  // The stretch follows the slide from the panel's trailing edge, so the DefaultSpatial
  // overshoot never uncovers the scrim at its leading one.
  const stretch = computed(() => railStretchScale(panel.x, panelWidth() || w))

  // Escape/back/swipe are the native modal layer's attempts; the overlay owns the scrim press.
  return (
    <>
      <View
        testID={props.testID
          ? `${props.testID}-scrim`
          : undefined}
        role={props.onDismiss
          ? 'button'
          : undefined}
        accessibilityLabel={props.onDismiss
          ? 'Dismiss navigation rail'
          : undefined}
        focusable={false}
        accessibilityElementsHidden={props.onDismiss
          ? undefined
          : true}
        importantForAccessibility={props.onDismiss
          ? undefined
          : 'no-hide-descendants'}
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
            zIndex: RAIL_SCRIM_Z,
            backgroundColor: tokens.scrim.color(),
          },
          scrim.style,
        ]}
        onPress={() => {
          Keyboard.dismiss()
          props.onDismiss?.()
        }}
      />
      <NavigationRailSurface
        rail={props}
        variant="expanded"
        modalSurface
        overlay
        panelStyle={{
          transformOrigin: 'right',
          transform: [
            { translateX: panel.x },
            { scaleX: stretch().surface },
          ],
        }}
        contentScale={() => stretch().content}
        onPanelLayout={({ bounds }) => {
          if (bounds.size.width !== panelWidth())
            panelWidth.set(bounds.size.width)
        }}
      />
    </>
  )
}
