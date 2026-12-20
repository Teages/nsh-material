/**
 * The drawer's motion: the dismissible dock's open/close layout animation, the modal panel's slide
 * (one channel from off the leading edge), the overshoot stretch that keeps the scrim off the
 * panel's edge, and the exit bookkeeping that reports the unmount.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

import type { AnimatedNode, AnimatedValue, LayoutAnimationConfig } from 'nsh'
import type { createSpringFade } from '../../foundation/motion'
import type { BaseTheme } from '../../foundation/token/material-theme'

import { createAnimatedValue, effect, reduceMotion } from 'nsh'
import { counterStretched, createOverlayTimeline, springPresetFrom, springTo } from '../../foundation/motion'
import { springLayout } from '../../foundation/style'
import { springFrom } from '../../foundation/token/read'

/**
 * The dismissible dock's open/close layout animation (androidx
 * DismissibleNavigationDrawer, NavigationDrawer.kt:500-508): the page reflows on the spatial
 * spring — DefaultSpatial opening, FastEffects closing — and the rows that come and go with the
 * dock fade on FastEffects, like the rail's labels.
 */
export function drawerDismissibleLayout(md: BaseTheme, opening: boolean): LayoutAnimationConfig {
  const size = springLayout(springFrom(md, opening ? 'defaultSpatial' : 'fastEffects'))
  const fade = springLayout(springFrom(md, 'fastEffects'))
  return {
    duration: size.duration,
    update: { type: 'spring', springDamping: size.springDamping },
    create: {
      type: 'spring',
      springDamping: fade.springDamping,
      duration: fade.duration,
      property: 'opacity',
    },
    delete: {
      type: 'spring',
      springDamping: fade.springDamping,
      duration: fade.duration,
      property: 'opacity',
    },
  }
}

/** The modal panel's slide: one channel the enter, the drag and the exit all move. */
export interface DrawerSlide {
  /** The translation along x: `0` docked, `-width` parked off the leading edge. */
  readonly x: AnimatedValue
  /** Springs to the dock (DefaultSpatial; androidx's `openDrawerMotionSpec`). */
  enter: () => Promise<{ finished: boolean }>
  /**
   * Springs to the park (FastEffects, critically damped: androidx's `closeDrawerMotionSpec`),
   * from wherever the channel is — a drag, or a close mid-enter. A fling that dismissed the
   * drawer hands its release velocity to this spring.
   */
  exit: () => Promise<{ finished: boolean }>
  /** Springs back to the dock from a drag that did not dismiss, with its release velocity. */
  settle: (velocity?: number) => Promise<{ finished: boolean }>
  /** A dismissing fling's release velocity (points per second), for the exit it asks for. */
  fling: (velocity: number) => void
}

/**
 * The panel's slide over `channel`. The caller creates the channel parked (or already docked,
 * when the user asked for less motion: every target then lands at once through [[springTo]]).
 */
export function createDrawerSlide(
  channel: AnimatedValue,
  md: BaseTheme,
  width: number,
  reduced: () => boolean = reduceMotion,
): DrawerSlide {
  /** The release velocity of a dismissing fling: consumed by the one exit it asks for. */
  let fling: number | undefined
  const openSpring = (velocity?: number) => ({
    ...springPresetFrom(md, 'defaultSpatial'),
    ...(velocity === undefined
      ? {}
      : { velocity }),
  })
  const closeSpring = () => {
    const velocity = fling
    fling = undefined
    return velocity === undefined
      ? springPresetFrom(md, 'fastEffects')
      : {
          ...springPresetFrom(md, 'fastEffects'),
          velocity,
        }
  }
  return {
    x: channel,
    enter: () => springTo(channel, 0, openSpring(), reduced()),
    exit: () => springTo(channel, -width, closeSpring(), reduced()),
    // A settle keeps the drawer open: whatever fling asked otherwise is spent.
    settle: (velocity) => {
      fling = undefined
      return springTo(channel, 0, openSpring(velocity), reduced())
    },
    fling: (velocity) => {
      fling = velocity
    },
  }
}

/** The slide's channel, born parked off the leading edge — docked at once under reduced motion. */
export function createDrawerSlideChannel(width: number, reduced: boolean = reduceMotion()): AnimatedValue {
  return createAnimatedValue(reduced || width <= 0
    ? 0
    : -width)
}

/**
 * The panel's overshoot stretch and the content's counter-scale.
 *
 * androidx's horizontalScaleUp/Down (NavigationDrawer.kt:914-945): the settle spring overshoots
 * the open position, and a plain translate would leave a strip of scrim at the leading edge.
 * Stretch from the TRAILING edge and counter-scale the content (LTR only; a negative `x` is
 * clamped). The factors themselves are [[counterStretched]]'s, shared with the modal bottom
 * sheet.
 */
export function drawerStretchScale(slide: AnimatedNode, width: number) {
  if (width <= 0)
    return { surface: 1, content: 1 }
  const overflow = slide.interpolate({
    inputRange: [0, width],
    outputRange: [0, width],
  })
  return counterStretched(overflow, width)
}

/**
 * Binds the overlay timeline (foundation `createOverlayTimeline`): the scrim fade and the panel
 * slide, with only the latest exit unmounting. The first pass is the entrance (the overlay mounts
 * fresh per open).
 */
export function bindDrawerPanelExit(input: {
  panel: DrawerSlide
  scrim: ReturnType<typeof createSpringFade>
  /** Whether the drawer shows; `false` runs the exit. */
  open: () => boolean
  /** Reports the finished exit (the overlay unmounts then). */
  onExited: () => void
}): void {
  const { panel, scrim } = input
  const timeline = createOverlayTimeline({
    shown: input.open,
    // The fade re-targets an in-flight exit smoothly (one spring); the slide is one channel.
    show: () => {
      scrim.fadeIn()
      void panel.enter()
    },
    hide: () => [
      panel.exit(),
      scrim.fadeOut(),
    ],
    onExited: input.onExited,
  })
  effect(timeline.sync)
}
