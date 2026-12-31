/**
 * The top app bar's scroll input: the `scrollValue` poll that drives the scrolled fill and the
 * collapse, the caller-driven `scrollOffset` (pinned / enterAlways) and the scroll-linked
 * background pair.
 *
 * References:
 * - .agents/skills/material-design/references/components/app-bars/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   AppBar{,Small,Medium,Large,MediumFlexible,LargeFlexible}Tokens.kt
 */

import type { AnimatedNode } from 'nsh'
import type { ComponentTokenTree, StaticColor } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { TopAppBarModel } from './model'
import type { TopAppBarTokenContract } from './tokens'
import type { TopAppBarProps, TopAppBarSize } from './types'

import { cleanup, effect, LayoutAnimation } from 'nsh'
import { layoutAnimationAllowed } from '../../foundation/motion'
import { durationFrom } from '../../foundation/token/read'
import { appBarCollapsedFraction } from './geometry'

/** No source publishes a scroll distance; the legacy 8dp threshold. */
const ELEVATE_THRESHOLD = 8

/**
 * Whether a scroll offset turns on the on-scroll fill and elevation: a bar with no
 * `scrollBehavior` never leaves its rest face (androidx: a null behavior keeps
 * `overlappedFraction` at 0, so `containerColor(0)` stays the rest color — AppBar.kt ~2691);
 * `pinned` and `enterAlways` flip past the threshold.
 */
export function appBarTakesOnScroll(input: {
  offset: number
  behavior: TopAppBarProps['scrollBehavior']
}): boolean {
  if ((input.behavior ?? 'none') === 'none')
    return false
  return input.offset >= ELEVATE_THRESHOLD
}

/**
 * The set that collapses, or undefined: a medium/large bar with `collapseOnScroll` or the
 * `exitUntilCollapsed` scroll behavior does.
 */
export function collapsingSize(props: TopAppBarProps): TopAppBarSize | undefined {
  const collapsing = props.collapseOnScroll === true
    || (props.scrollBehavior ?? 'none') === 'exitUntilCollapsed'
  return collapsing && (props.size === 'medium' || props.size === 'large')
    ? props.size
    : undefined
}

/**
 * A scroll-linked color pair: sampled at MOUNT — an appearance switch mid-scroll keeps the
 * mounted pair until remount. A bar with no `scrollBehavior` keeps its rest face (androidx
 * AppBar.kt ~2691: a null behavior's `overlappedFraction` stays 0, so the scrolled color never
 * shows), so there is no pair to interpolate.
 */
export function appBarScrollInterpolate(
  props: Pick<TopAppBarProps, 'scrollValue' | 'scrollBehavior'>,
  from: StaticColor,
  to: StaticColor,
): AnimatedNode | undefined {
  return props.scrollValue && (props.scrollBehavior ?? 'none') !== 'none'
    ? props.scrollValue
        .diffClamp(0, ELEVATE_THRESHOLD)
        .interpolate({
          inputRange: [0, ELEVATE_THRESHOLD],
          outputRange: [from, to],
        })
    : undefined
}

/** Scroll-linked background: the app bar's rest container to its on-scroll container. */
export function topAppBarScrollBackground(
  props: TopAppBarProps,
  tokens: ComponentTokenTree<TopAppBarTokenContract>,
): AnimatedNode | undefined {
  return appBarScrollInterpolate(
    props,
    tokens.container.color(),
    tokens.onScroll.container.color(),
  )
}

/** Binds both scroll channels: the polled `scrollValue` and the caller's `scrollOffset`. */
export function bindTopAppBarScroll(model: TopAppBarModel, md: BaseTheme): void {
  /**
   * NOTE: `boxShadow` is outside the bindable set and `AnimatedValue` has no
   * change event, so this polls `getValue()` every `short2`. The caller-driven
   * `scrollOffset` channel is derived in the model; this poll only feeds the
   * polled channel's state from outside the effect's tracking scope.
   */
  effect(() => {
    const scrollValue = model.props.scrollValue
    if (!scrollValue)
      return
    let alive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const poll = async () => {
      // `alive` is flipped by the cleanup below, not inside the loop body.
      // eslint-disable-next-line no-unmodified-loop-condition
      while (alive) {
        const y = await scrollValue.getValue()
        if (!alive)
          return
        // A scalar offset owns both channels when both are present.
        if (model.props.scrollOffset === undefined) {
          model.polledElevated.set(appBarTakesOnScroll({
            offset: y,
            behavior: model.props.scrollBehavior,
          }))
          // Reads of `props.*` here run after the first await, outside the
          // effect's tracking scope, so a prop change is picked up per tick.
          model.polledCollapsedFraction.set(
            collapsingSize(model.props) === undefined
              ? 0
              : appBarCollapsedFraction(
                  y,
                  model.expandedBaseHeight(),
                  model.chromeHeight(),
                ),
          )
        }
        await new Promise<void>((resolve) => {
          timer = setTimeout(resolve, durationFrom(md, 'short2'))
        })
      }
    }
    void poll()
    cleanup(() => {
      alive = false
      clearTimeout(timer)
    })
  })

  // CSS cannot morph between the two title layers in one commit, so configure
  // the spring for the NEXT commit when the phase flips.
  let previousCollapsed = false
  effect(() => {
    const phase = model.collapsedFraction() >= 1
    if (phase === previousCollapsed)
      return
    previousCollapsed = phase
    if (layoutAnimationAllowed())
      LayoutAnimation.spring()
  })
}
