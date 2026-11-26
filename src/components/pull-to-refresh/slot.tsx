/**
 * Pull-to-refresh's caller-drawn indicator slot: the overlay that replaces the Material default
 * chrome and hands the pull value to `props.indicator`.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/pulltorefresh/PullToRefresh.kt
 */

import type { PullToRefreshModel } from './model'

import { View } from 'nsh'

export function PullToRefreshCustomIndicator(props: { model: PullToRefreshModel }) {
  const m = props.model
  return (
    <View
      testID={m.props.testID !== undefined
        ? `${m.props.testID}-indicator`
        : undefined}
      style={{
        pointerEvents: 'none',
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: m.threshold(),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {m.props.indicator?.(m.pull)}
    </View>
  )
}
