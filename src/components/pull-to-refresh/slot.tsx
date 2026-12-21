/**
 * Pull-to-refresh's caller-drawn indicator slot: the overlay that replaces the Material default
 * chrome and hands the pull value to `props.indicator`.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/pulltorefresh/PullToRefresh.kt
 */

import type { PullToRefreshModel } from './model'

import { View } from 'nsh'
import { pullIndicatorOffsets, pullIndicatorStripHeight } from './layout'

export function PullToRefreshCustomIndicator(props: { model: PullToRefreshModel }) {
  const m = props.model
  /**
   * The IndicatorBox equivalent for a caller-drawn indicator: the content sits at the bottom of a
   * threshold-tall band and translates from above the strip to the travel boundary, clipping at
   * the strip's top so it is hidden at rest and never covers the content while pulling.
   */
  const translateY = () => {
    const offsets = pullIndicatorOffsets({
      size: m.threshold(),
      travel: m.threshold(),
    })
    if (m.props.refreshing)
      return offsets.atThreshold
    return m.pull.interpolate({
      inputRange: [
        0,
        m.threshold(),
      ],
      outputRange: [offsets.rest, offsets.atThreshold],
    })
  }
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
        height: pullIndicatorStripHeight(m.threshold(), m.indicatorShadow()),
        alignItems: 'center',
        overflow: 'hidden',
      }}
    >
      <View
        testID={m.props.testID !== undefined
          ? `${m.props.testID}-indicator-box`
          : undefined}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: m.threshold(),
          alignItems: 'center',
          justifyContent: 'flex-end',
          transform: [
            {
              translateY: translateY(),
            },
          ],
        }}
      >
        {m.props.indicator?.(m.pull)}
      </View>
    </View>
  )
}
