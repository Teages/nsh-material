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

import { cleanup, effect, LayoutAnimation, untracked } from 'nsh'
import { layoutAnimationAllowed } from '../../foundation/motion'
import { durationFrom } from '../../foundation/token/read'
import { appBarCollapsedFraction, appBarOffsetFloor } from './geometry'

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
function collapsingSize(props: TopAppBarProps): TopAppBarSize | undefined {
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

/** Reads the collapse state without making the caller's effect depend on it. */
function currentCollapsedFraction(model: TopAppBarModel): number {
  return untracked(() => model.collapsedFraction())
}

/** Applies the continuous collapse fraction for a scroll offset (pinned at both ends). */
function applyCollapse(model: TopAppBarModel, offset: number): void {
  if (!collapsingSize(model.props)) {
    if (currentCollapsedFraction(model) !== 0)
      model.collapsedFraction.set(0)
    return
  }
  const next = appBarCollapsedFraction(
    offset,
    model.expandedBaseHeight(),
    model.chromeHeight(),
  )
  const previous = currentCollapsedFraction(model)
  if (next === previous)
    return
  // CSS cannot morph between the two title layers in one commit, so configure
  // the spring for the NEXT commit when the phase flips.
  if (layoutAnimationAllowed() && (next >= 1) !== (previous >= 1))
    LayoutAnimation.spring()
  model.collapsedFraction.set(next)
}

/** Binds both scroll channels: the polled `scrollValue` and the caller's `scrollOffset`. */
export function bindTopAppBarScroll(model: TopAppBarModel, md: BaseTheme): void {
  // `scrollOffset` wins over a `scrollValue` poll when both are present.
  let previousOffset = 0

  /**
   * NOTE: `boxShadow` is outside the bindable set and `AnimatedValue` has no
   * change event, so this polls `getValue()` every `short2`.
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
          model.elevated.set(appBarTakesOnScroll({
            offset: y,
            behavior: model.props.scrollBehavior,
          }))
          // Reads of `props.*` here run after the first await, outside the
          // effect's tracking scope, so a prop change is picked up per tick.
          applyCollapse(model, y)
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

  // ── The caller-driven offset (pinned / enterAlways) ─────────────────
  effect(() => {
    const offset = model.props.scrollOffset
    if (offset === undefined) {
      model.heightOffset.set(0)
      previousOffset = 0
      return
    }
    const delta = offset - previousOffset
    previousOffset = offset
    // Pinned/none/exitUntilCollapsed leaves the height alone; enterAlways adds
    // the delta, clamped to the bar's limit (AppBar.kt ~3347-3352 / ~3417-3431).
    if ((model.props.scrollBehavior ?? 'none') !== 'enterAlways') {
      model.heightOffset.set(0)
      return
    }
    const expanded = model.baseHeight() + model.secondRowExtra()
    // androidx limits the whole single-row bar but only the expanded section
    // of a two-row bar — the 64dp chrome row never leaves (AppBar.kt ~2915).
    const floor = appBarOffsetFloor({
      expanded,
      chrome: model.chromeHeight(),
      keepsChromeRow: model.keepsChromeRow(),
    })
    model.heightOffset.update(v => Math.min(0, Math.max(floor, v - delta)))
  })

  // The same threshold rules as the poll above; enterAlways owns the height.
  effect(() => {
    const offset = model.props.scrollOffset
    if (offset === undefined) {
      // The polled `scrollValue` channel owns the scroll state while present;
      // resetting here would fight it on every poll tick.
      if (model.props.scrollValue !== undefined)
        return
      model.elevated.set(false)
      if ((model.props.scrollBehavior ?? 'none') !== 'enterAlways')
        applyCollapse(model, 0)
      else if (currentCollapsedFraction(model) !== 0)
        model.collapsedFraction.set(0)
      return
    }
    model.elevated.set(appBarTakesOnScroll({ offset, behavior: model.props.scrollBehavior }))
    if ((model.props.scrollBehavior ?? 'none') === 'enterAlways') {
      if (currentCollapsedFraction(model) !== 0)
        model.collapsedFraction.set(0)
      return
    }
    applyCollapse(model, offset)
  })
}
