/**
 * Pull-to-refresh's accessibility status: the invisible 1×1 progressbar node that exposes the
 * in-flight refresh (the default chrome is hidden from AT, the scroll's action is the trigger).
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/pulltorefresh/PullToRefresh.kt
 */

import type { PullToRefreshModel } from './model'

import { View } from 'nsh'

export function PullToRefreshStatus(props: { model: PullToRefreshModel }) {
  const m = props.model
  return (
    <View
      testID={m.props.testID !== undefined
        ? `${m.props.testID}-status`
        : undefined}
      accessible
      role="progressbar"
      accessibilityLabel={m.refreshLabel()}
      accessibilityState={{ busy: true }}
      style={{
        pointerEvents: 'none',
        position: 'absolute',
        top: 0,
        left: 0,
        width: 1,
        height: 1,
      }}
    />
  )
}
