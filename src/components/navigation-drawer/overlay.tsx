/**
 * The modal navigation drawer's overlay: the dismissal scrim and the docked sheet, mounted fresh
 * per open so the panel always slides in, through its exit.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

import type { ViewRef } from 'nsh'
import type { NavigationDrawerTokenContract } from './tokens'
import type { NavigationDrawerProps } from './types'

import { signal, View } from 'nsh'
import { createSpringFade } from '../../foundation/motion'
import { withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { NavigationDrawerContent } from './content'
import { navigationDrawerEndRadius } from './data'
import { bindDrawerPanDismiss } from './gesture'
import {
  navigationDrawerContainerBox,
  navigationDrawerEndShape,
  navigationDrawerWidth,
} from './layout'
import {
  bindDrawerPanelExit,
  createDrawerSlide,
  createDrawerSlideChannel,
  drawerStretchScale,
} from './motion'
import { NAVIGATION_DRAWER_TOKEN_NAME, NAVIGATION_DRAWER_TOKENS } from './tokens'

/** The mounted overlay's props: the drawer's own plus the presenter's phase, dismissal path and the unmount report. */
export type NavigationDrawerOverlayProps = NavigationDrawerProps & {
  /** The presenter's one dismissal path (the scrim press takes it here). */
  dismiss: () => void
  /** The presentation phase (the presenter's `overlay()`): the modal variant AND open. */
  shown: boolean
  /** Reports the finished exit (the overlay unmounts then). */
  onExited: () => void
}

/** The modal overlay: scrim + docked sheet, mounted fresh per open (so it always slides in). */
export function NavigationDrawerOverlay(props: NavigationDrawerOverlayProps) {
  const tokens = useCompTokens<NavigationDrawerTokenContract>(
    NAVIGATION_DRAWER_TOKEN_NAME,
    NAVIGATION_DRAWER_TOKENS,
  )
  // The presenter's phase, not the caller's `open` alone: a sheet whose `variant` left "modal"
  // while it stayed open is no longer shown, and exits like a dismissed one.
  const shown = () => props.shown
  const w = navigationDrawerWidth(props.width ?? tokens.container.width(), tokens.container.width())
  const md = useMaterialTheme()
  // One opacity spring (the enter/exit screen pairings snap an opacity).
  const scrim = createSpringFade('defaultEffects', md)
  // The panel's ONE channel: born parked, slid in, dragged and slid out in place (androidx's
  // anchoredDraggable offset: DefaultSpatial opens, FastEffects closes).
  const panel = createDrawerSlide(createDrawerSlideChannel(w), md, w)
  /** The sheet's own node: the open pass's last fallback (a `children` body names no item). */
  const surfaceNode = signal<ViewRef | undefined>(undefined)
  const panEnd = bindDrawerPanDismiss({
    panel,
    width: w,
    open: shown,
    onDismiss: () => props.dismiss(),
  })

  bindDrawerPanelExit({
    panel,
    scrim,
    open: shown,
    onExited: () => props.onExited(),
  })

  // The stretch follows the same channel, so the DefaultSpatial overshoot widens the sheet
  // from its trailing edge instead of uncovering the scrim at the leading one.
  const stretch = drawerStretchScale(panel.x, w)

  return (
    <>
      <View
        // The scrim is the dismissal control for assistive tech too: nsh has neither
        // androidx's `dismiss` action nor a working `escape` action on iOS. Out of the Tab order.
        role={props.onDismiss ? 'button' : undefined}
        accessibilityLabel={props.onDismiss
          ? (props.dismissLabel ?? 'Dismiss navigation drawer')
          : undefined}
        accessibilityElementsHidden={!props.onDismiss || undefined}
        importantForAccessibility={props.onDismiss ? undefined : 'no-hide-descendants'}
        focusable={false}
        testID={props.testID
          ? `${props.testID}-scrim`
          : undefined}
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
            zIndex: 50,
            backgroundColor: withAlpha(tokens.scrim.color(), tokens.scrim.opacity()),
          },
          scrim.style,
        ]}
        onPress={props.dismiss}
      />
      <View
        ref={node => surfaceNode.set(node)}
        role="navigation"
        accessibilityLabel={props.label ?? 'Navigation menu'}
        testID={props.testID}
        // The sheet is a named CONTAINER, not a stop: it takes no presses, so neither Tab nor a
        // press makes it one (a pressable container would be ONE element on iOS and hide the
        // destinations), and it takes no `focusable` prop: `false` would keep a press inside from
        // taking the keyboard focus off a field.
        // Pan bound to the slide's own channel, so a grab mid-slide takes over from there; the
        // exit owns the channel once the sheet is no longer shown.
        pan={shown()
          ? { x: panel.x }
          : undefined}
        onPanEnd={panEnd}
        class={props.class}
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            zIndex: 50,
            ...navigationDrawerContainerBox(w),
            height: tokens.container.height(),
            flexDirection: 'column',
            backgroundColor: tokens.modal.container.color(),
            boxShadow: tokens.modal.container.elevation().boxShadow ?? undefined,
            ...navigationDrawerEndShape(navigationDrawerEndRadius(md, tokens)),
            overflow: 'hidden',
          },
          // The slide plus the overshoot stretch, from the trailing edge.
          {
            transformOrigin: 'right',
            transform: [
              { translateX: panel.x },
              { scaleX: stretch.surface },
            ],
          },
          props.style,
        ]}
      >
        {/* Counter-scaled to the stretch above so the rows keep their width. */}
        <View
          style={{
            flexDirection: 'column',
            flexGrow: 1,
            flexShrink: 1,
            transformOrigin: 'right',
            transform: [
              { scaleX: stretch.content },
            ],
          }}
        >
          <NavigationDrawerContent {...props} focusFirstOnMount surfaceNode={surfaceNode} />
        </View>
      </View>
    </>
  )
}
