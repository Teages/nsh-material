/**
 * MD3 pull-to-refresh: a wrapper over nsh's native `<Scroll>` refresh host (`refreshing` /
 * `onRefresh` / `refreshIndicator` / `pullValue`) with an optional caller-drawn indicator
 * overlay and refresh gating. m3.material.io has no page; androidx `PullToRefreshDefaults`.
 *
 * The family is split by layer: `types` (props), `geometry` (pure value math), `layout` (pure
 * placement math), `data` (resolvers over the token tree), `motion` (the arrow's AnimatedNode
 * chain and the alpha spring), `model` (the pull/alpha signals and the reads they combine with)
 * and one file per rendered layer (`scroll`, `indicator`, `arrow`, `slot`, `a11y`). This file
 * binds the context, composes those layers and preserves the family's public surface.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/pulltorefresh/PullToRefresh.kt
 *
 * Accessibility: the refresh gesture alone is unusable with a screen reader, so the scroll
 * carries a custom "refresh" action and a busy state while refreshing, and an invisible 1×1
 * progress status node exposes the in-flight refresh.
 *
 * The DEFAULT indicator is the M3 Expressive contained LoadingIndicator
 * (PullToRefreshDefaults.LoadingIndicator: 48dp primaryContainer box, onPrimaryContainer
 * indicator, Level0 elevation), driven by the pull progress and morphing continuously while
 * refreshing. `indicatorVariant: 'baseline'` opts into the androidx baseline circular chrome
 * (40dp surfaceContainerHigh box, Level2 elevation, pinned arc + spinner).
 */

import type { PullToRefreshTokenContract } from './tokens'
import type { PullToRefreshProps } from './types'

import { View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { PullToRefreshStatus } from './a11y'
import { PullToRefreshDefaultIndicator } from './indicator'
import { createPullToRefreshModel } from './model'
import { PullToRefreshScroll } from './scroll'
import { PullToRefreshCustomIndicator } from './slot'
import {
  PULL_TO_REFRESH_TOKEN_NAME,
  PULL_TO_REFRESH_TOKENS,
} from './tokens'

export {
  pullRefreshAlphaTarget,
  pullRefreshArrow,
  pullRefreshArrowFrame,
  pullRefreshProgress,
  pullRefreshScale,
} from './geometry'
export * from './tokens'
export type { PullToRefreshIndicatorVariant, PullToRefreshProps } from './types'

/** Pull-to-refresh over the native nsh scroll host. */
export function PullToRefresh(props: PullToRefreshProps) {
  // nsh looks a context up once: bind the tokens and the theme in the body (the defaults keep it rendering).
  const tokens = useCompTokens<PullToRefreshTokenContract>(
    PULL_TO_REFRESH_TOKEN_NAME,
    PULL_TO_REFRESH_TOKENS,
  )
  const md = useMaterialTheme()
  const model = createPullToRefreshModel(props, tokens, md)

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        { flexDirection: 'column', position: 'relative', flex: 1 },
        props.style,
      ]}
    >
      {!model.custom()
        ? <PullToRefreshDefaultIndicator model={model} />
        : null}
      <PullToRefreshScroll model={model} />
      {props.refreshing
        ? <PullToRefreshStatus model={model} />
        : null}
      {model.custom()
        ? <PullToRefreshCustomIndicator model={model} />
        : null}
    </View>
  )
}
