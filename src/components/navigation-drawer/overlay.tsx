/**
 * The modal navigation drawer's overlay: the dismissal scrim and the docked sheet, mounted fresh
 * per open so the panel always animates in, through its exit.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

import type { JSX } from 'nsh'
import type { NavigationDrawerTokenContract } from './tokens'
import type { NavigationDrawerProps } from './types'

import { Keyboard, View } from 'nsh'
import { createSpringFade } from '../../foundation/motion'
import { withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { navigationDrawerEndRadius } from './data'
import { bindDrawerPanDismiss } from './gesture'
import { navigationDrawerEndShape } from './layout'
import { bindDrawerPanelExit, createDrawerPanelMotion, drawerStretchScale } from './motion'
import { NAVIGATION_DRAWER_TOKEN_NAME, NAVIGATION_DRAWER_TOKENS } from './tokens'

/** The mounted overlay's props: the drawer's own (content via `children`) plus the unmount report. */
export type NavigationDrawerOverlayProps = NavigationDrawerProps & {
  children?: JSX.Element
  onExited: () => void
}

/** The modal overlay: scrim + docked sheet, mounted fresh per open (so it always animates in). */
export function NavigationDrawerOverlay(props: NavigationDrawerOverlayProps) {
  const tokens = useCompTokens<NavigationDrawerTokenContract>(
    NAVIGATION_DRAWER_TOKEN_NAME,
    NAVIGATION_DRAWER_TOKENS,
  )
  const open = () => props.open ?? true
  const w = props.width ?? tokens.container.width()
  const md = useMaterialTheme()
  // One opacity spring (the enter/exit screen pairings snap an opacity).
  const scrim = createSpringFade('defaultEffects', md)
  const panel = createDrawerPanelMotion(md, w)
  const panEnd = bindDrawerPanDismiss({
    panel,
    width: w,
    md,
    onDismiss: () => props.onDismiss?.(),
  })

  bindDrawerPanelExit({
    panel,
    scrim,
    md,
    width: w,
    open,
    onExited: () => props.onExited(),
  })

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
        onPress={() => {
          Keyboard.dismiss()
          props.onDismiss?.()
        }}
      />
      <View
        role="navigation"
        accessibilityLabel={props.label ?? 'Navigation menu'}
        testID={props.testID}
        // Pan bound to the slide's own channel, so a grab mid-slide takes over from there.
        pan={{ x: panel.translateX }}
        onPanEnd={panEnd}
        class={props.class}
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            zIndex: 50,
            width: w,
            height: tokens.container.height(),
            flexDirection: 'column',
            backgroundColor: tokens.modal.container.color(),
            boxShadow: tokens.modal.container.elevation().boxShadow ?? undefined,
            ...navigationDrawerEndShape(navigationDrawerEndRadius(md, tokens)),
            overflow: 'hidden',
          },
          // The motion's channels plus the overshoot stretch.
          {
            opacity: panel.style.opacity,
            transformOrigin: 'right',
            transform: [
              ...panel.style.transform,
              { scaleX: drawerStretchScale(panel, w).surface },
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
              { scaleX: drawerStretchScale(panel, w).content },
            ],
          }}
        >
          {props.children}
        </View>
      </View>
    </>
  )
}
