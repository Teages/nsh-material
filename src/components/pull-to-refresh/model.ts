/**
 * Pull-to-refresh's reactive read model: the pull value and the arrow's alpha (the signals the
 * native scroll and the drawing layer share), plus the reads over props and tokens they are
 * combined with. Every member is a closure over the SAME props object — the component body runs
 * once, so a style expression is where a read becomes a dependency. Placement math stays out: the
 * render layers call `./layout` with these reads.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/pulltorefresh/PullToRefresh.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { PullToRefreshTokenContract } from './tokens'
import type { PullToRefreshIndicatorVariant, PullToRefreshProps } from './types'

import { announce, createAnimatedValue } from 'nsh'
import {
  pullRefreshIndicatorRadius,
  pullRefreshIndicatorShadow,
  pullRefreshLoadingIndicatorRadius,
  pullRefreshLoadingIndicatorShadow,
} from './data'
import { createPullArrowAlpha } from './motion'

export function createPullToRefreshModel(
  props: PullToRefreshProps,
  tokens: ComponentTokenTree<PullToRefreshTokenContract>,
  md: BaseTheme,
) {
  // nsh looks a context up once: the caller binds the token tree and the theme in the component
  // body, so the model takes them as arguments rather than looking anything up itself.
  const pull = createAnimatedValue(0)
  const threshold = () => {
    const fallback = tokens.threshold()
    const t = props.threshold ?? fallback
    return Number.isFinite(t) && t > 0
      ? t
      : fallback
  }

  const indicatorVariant = (): PullToRefreshIndicatorVariant =>
    props.indicatorVariant ?? 'expressive'

  const indicatorSize = () => tokens.indicator.size()
  const indicatorRadius = () => pullRefreshIndicatorRadius(tokens, md, indicatorSize())
  const indicatorColor = () => tokens.indicator.color()
  const indicatorContainerColor = () => tokens.indicator.container.color()
  const indicatorShadow = () => pullRefreshIndicatorShadow(tokens)

  const loadingIndicatorSize = () => tokens.loadingIndicator.size()
  const loadingIndicatorRadius = () =>
    pullRefreshLoadingIndicatorRadius(tokens, md, loadingIndicatorSize())
  const loadingIndicatorColor = () => tokens.loadingIndicator.color()
  const loadingIndicatorContainerColor = () =>
    tokens.loadingIndicator.container.color()
  const loadingIndicatorShadow = () => pullRefreshLoadingIndicatorShadow(tokens)

  /** The arrow's alpha, owned here because the arrow unmounts between refreshes. */
  const alpha = createPullArrowAlpha({ pull, threshold, md })

  const custom = () => props.indicator !== undefined
  const refreshLabel = () => props.refreshLabel ?? 'Refreshing'
  const refreshActionLabel = () => props.refreshActionLabel ?? 'Refresh'
  const canRefresh = () => props.onRefresh !== undefined
    && props.disabled !== true
    && props.refreshing !== true

  const handleRefresh = () => {
    if (props.disabled === true || props.refreshing === true)
      return
    announce(refreshLabel())
    props.onRefresh?.()
  }

  return {
    props,
    pull,
    alpha,
    threshold,
    indicatorVariant,
    indicatorSize,
    indicatorRadius,
    indicatorColor,
    indicatorContainerColor,
    indicatorShadow,
    loadingIndicatorSize,
    loadingIndicatorRadius,
    loadingIndicatorColor,
    loadingIndicatorContainerColor,
    loadingIndicatorShadow,
    custom,
    refreshLabel,
    refreshActionLabel,
    canRefresh,
    handleRefresh,
  }
}

export type PullToRefreshModel = ReturnType<typeof createPullToRefreshModel>
