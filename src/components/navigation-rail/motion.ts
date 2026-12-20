/**
 * The navigation rail's motion: the variant change's width layout animation, the overlay panel's
 * slide from the start edge (with the overshoot stretch that keeps the scrim off it), and the exit
 * bookkeeping that reports the unmount.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-rail/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationRail.kt,WideNavigationRail.kt,WideNavigationRailState.kt}
 */

import type { AnimatedNode, AnimatedValue, LayoutAnimationConfig } from 'nsh'
import type { createSpringFade } from '../../foundation/motion'
import type { BaseTheme } from '../../foundation/token/material-theme'

import { createAnimatedValue, effect, reduceMotion } from 'nsh'
import { counterStretched, createOverlayTimeline, springPresetFrom, springTo } from '../../foundation/motion'
import { springLayout } from '../../foundation/style'
import { springFrom } from '../../foundation/token/read'

/** The width is a layout frame (fast-spatial); the labels that come and go fade (fast-effects). */
export function railWidthLayout(md: BaseTheme): LayoutAnimationConfig {
  const size = springLayout(springFrom(md, 'fastSpatial'))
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

/** The overlay panel's slide: one channel the enter and the exit both move. */
export interface RailSlide {
  /** The translation along x: `0` docked at the start edge, `-width` parked off it. */
  readonly x: AnimatedValue
  /** Springs to the dock. */
  enter: () => Promise<{ finished: boolean }>
  /** Springs to the park, from wherever the channel is. */
  exit: () => Promise<{ finished: boolean }>
}

/**
 * The modal overlay's slide over `channel`.
 *
 * The token is verified against the pinned source: WideNavigationRail.kt:745 gives the modal
 * state `MotionSchemeKeyTokens.DefaultSpatial`, and WideNavigationRailState.kt:166-224 runs
 * `expand()` AND `collapse()` through `animateTo` on that one spec — so BOTH directions spring on
 * DefaultSpatial (the rail has no FastEffects close: that is the drawer's
 * `closeDrawerMotionSpec`, NavigationDrawer.kt:500-508). The rail's FastSpatial row (:339) is
 * its WIDTH morph, not this slide; the scrim's alpha rides DefaultEffects (:846), as the fade
 * here. Every target lands at once under reduced motion ([[springTo]]).
 */
export function createRailSlide(
  channel: AnimatedValue,
  md: BaseTheme,
  /** The park: the widest container row, so the panel leaves the screen whole. */
  width: number,
  reduced: () => boolean = reduceMotion,
): RailSlide {
  const spring = () => springPresetFrom(md, 'defaultSpatial')
  return {
    x: channel,
    enter: () => springTo(channel, 0, spring(), reduced()),
    exit: () => springTo(channel, -width, spring(), reduced()),
  }
}

/** The slide's channel, born parked off the start edge — docked at once under reduced motion. */
export function createRailSlideChannel(width: number, reduced: boolean = reduceMotion()): AnimatedValue {
  return createAnimatedValue(reduced || width <= 0
    ? 0
    : -width)
}

/**
 * The panel's overshoot stretch and the content's counter-scale (the drawer's rule,
 * NavigationDrawer.kt `horizontalScaleUp`/`horizontalScaleDown`, applied to the modal rail:
 * DefaultSpatial overshoots the dock, and a plain translate would uncover a strip of scrim at
 * the leading edge). Stretch from the TRAILING edge by the clamped overshoot and counter-scale
 * the content, so the rows keep their width (LTR only).
 */
export function railStretchScale(slide: AnimatedNode, width: number) {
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
 * slide, with only the latest exit unmounting. The first pass with the rail shown is the entrance
 * (the overlay mounts fresh per show, or with the rail already up).
 */
export function bindRailPanelExit(input: {
  panel: RailSlide
  scrim: ReturnType<typeof createSpringFade>
  /** The presentation phase: `true` shows the rail, `false` runs the exit. */
  shown: () => boolean
  /** Reports the finished exit (the presenter unmounts then). */
  onExited: () => void
}): void {
  const { panel, scrim } = input
  const timeline = createOverlayTimeline({
    shown: input.shown,
    // The fade re-targets an in-flight exit smoothly (one spring); a re-show mid-exit retargets
    // the slide's one channel from where it is.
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
