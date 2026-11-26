/**
 * Pull-to-refresh's default indicator: the PullToRefreshDefaults strip that clips above the
 * content, the travelling 40dp box, its elevation layer and its content (the spinner while
 * refreshing, the pinned arrow otherwise).
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/pulltorefresh/PullToRefresh.kt
 *   (`IndicatorBox`: SpinnerContainerSize 40.dp, `translation distanceFraction × maxDistance −
 *   size.height`, the shadow only while `distanceFraction > 0` or refreshing)
 */

import type { PullToRefreshModel } from './model'

import { View } from 'nsh'
import { CircularProgress } from '../progress'
import { PullToRefreshArrow } from './arrow'
import { SPINNER_SIZE, SPINNER_STROKE } from './geometry'
import { pullIndicatorOffsets, pullIndicatorStripHeight } from './layout'

export function PullToRefreshDefaultIndicator(props: { model: PullToRefreshModel }) {
  const m = props.model
  /**
   * The default indicator's translation: `fraction × maxDistance − size`, clamped by
   * `interpolate`. While refreshing the box holds the threshold position.
   */
  const translateY = () => {
    const offsets = pullIndicatorOffsets({
      size: m.indicatorSize(),
      maxDistance: m.indicatorMaxDistance(),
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
  const shadowOpacity = () =>
    m.props.refreshing
      ? 1
      : m.pull.interpolate({
          inputRange: [0, 1],
          outputRange: [0, 1],
        })

  // The Material default indicator: the PullToRefreshDefaults box behind the content. The strip
  // clips above its top and extends past the travel distance so the Level2 shadow is not cut
  // off. Hidden from AT: the scroll's refresh action is the AT path.
  return (
    <View
      testID={m.props.testID !== undefined
        ? `${m.props.testID}-default-indicator`
        : undefined}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        pointerEvents: 'none',
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: pullIndicatorStripHeight(m.indicatorMaxDistance()),
        alignItems: 'center',
        overflow: 'hidden',
      }}
    >
      <View
        testID={m.props.testID !== undefined
          ? `${m.props.testID}-default-indicator-box`
          : undefined}
        style={{
          position: 'absolute',
          top: 0,
          width: m.indicatorSize(),
          height: m.indicatorSize(),
          transform: [
            {
              translateY: translateY(),
            },
          ],
        }}
      >
        {/* The elevation layer: a duplicate of the container under it so the Level2
            shadow can fade in without a transparent-box shadow. */}
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            borderRadius: m.indicatorRadius(),
            backgroundColor: m.indicatorContainerColor(),
            boxShadow: m.indicatorShadow() ?? undefined,
            opacity: shadowOpacity(),
          }}
        />
        <View
          testID={m.props.testID !== undefined
            ? `${m.props.testID}-default-indicator-content`
            : undefined}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            borderRadius: m.indicatorRadius(),
            backgroundColor: m.indicatorContainerColor(),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {m.props.refreshing
            ? (
                <CircularProgress
                  size={SPINNER_SIZE}
                  strokeWidth={SPINNER_STROKE}
                  color={m.indicatorColor()}
                />
              )
            : <PullToRefreshArrow model={m} />}
        </View>
      </View>
    </View>
  )
}
