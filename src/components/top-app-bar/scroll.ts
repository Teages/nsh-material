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
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { TopAppBarModel } from './model'
import type { TopAppBarTokenContract } from './tokens'
import type { TopAppBarProps, TopAppBarSize } from './types'

import { cleanup, effect, LayoutAnimation } from 'nsh'
import { layoutAnimationAllowed } from '../../foundation/motion'
import { durationFrom } from '../../foundation/token/read'
import { appBarCollapsed, appBarOffsetFloor } from './geometry'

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

/** The set that collapses, or undefined: only a medium/large bar with `collapseOnScroll` does. */
function collapsingSize(props: TopAppBarProps): TopAppBarSize | undefined {
  return props.collapseOnScroll && (props.size === 'medium' || props.size === 'large')
    ? props.size
    : undefined
}

/**
 * Scroll-linked background: the color pair is sampled at MOUNT — an appearance switch mid-scroll
 * keeps the mounted pair until remount. A bar with no `scrollBehavior` keeps its rest face (androidx
 * AppBar.kt ~2691: a null behavior's `overlappedFraction` stays 0, so the scrolled color never
 * shows), so there is no pair to interpolate.
 */
export function topAppBarScrollBackground(
  props: TopAppBarProps,
  tokens: ComponentTokenTree<TopAppBarTokenContract>,
): AnimatedNode | undefined {
  return props.scrollValue && (props.scrollBehavior ?? 'none') !== 'none'
    ? props.scrollValue
        .diffClamp(0, ELEVATE_THRESHOLD)
        .interpolate({
          inputRange: [0, ELEVATE_THRESHOLD],
          outputRange: [
            tokens.container.color(),
            tokens.onScroll.container.color(),
          ],
        })
    : undefined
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
        model.elevated.set(appBarTakesOnScroll({
          offset: y,
          behavior: model.props.scrollBehavior,
        }))
        // Reads of `props.*` here run after the first await, outside the
        // effect's tracking scope, so a prop change is picked up per tick.
        const collapsing = collapsingSize(model.props)
        if (collapsing) {
          const next = appBarCollapsed(y, model.expandedHeightOf(collapsing), model.chromeHeight())
          if (next !== model.collapsed()) {
            // CSS cannot morph between the phases (height and title styles swap
            // in one commit), so configure the spring for the NEXT commit.
            if (layoutAnimationAllowed())
              LayoutAnimation.spring()
            model.collapsed.set(next)
          }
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
    // Pinned/none leaves the height alone; enterAlways adds the delta, clamped
    // to the bar's limit (AppBar.kt ~3347-3352 / ~3417-3431).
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
    if (offset === undefined)
      return
    model.elevated.set(appBarTakesOnScroll({ offset, behavior: model.props.scrollBehavior }))
    if ((model.props.scrollBehavior ?? 'none') === 'enterAlways')
      return
    const collapsing = collapsingSize(model.props)
    if (!collapsing)
      return
    const next = appBarCollapsed(offset, model.expandedHeightOf(collapsing), model.chromeHeight())
    if (next !== model.collapsed()) {
      if (layoutAnimationAllowed())
        LayoutAnimation.spring()
      model.collapsed.set(next)
    }
  })
}
