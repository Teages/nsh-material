/**
 * Pull-to-refresh's built-in indicators: the M3 Expressive contained LoadingIndicator
 * (`PullToRefreshDefaults.LoadingIndicator`, the default) and the baseline
 * circular-arc/spinner indicator (`PullToRefreshDefaults.Indicator`, opt-in via
 * `indicatorVariant: 'baseline'`). Both use the same clipping strip and travel geometry.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/pulltorefresh/PullToRefresh.kt
 *   (`IndicatorBox`: SpinnerContainerSize 40.dp, `translation distanceFraction × maxDistance −
 *   size.height`, the shadow only while `distanceFraction > 0` or refreshing;
 *   `PullToRefreshDefaults.LoadingIndicator`: LoaderIndicatorWidth/Height 48.dp, contained
 *   LoadingIndicator driven by progress while pulling and the indeterminate morph while
 *   refreshing, with the extra rotation past distanceFraction 1)
 */

import type { PullToRefreshModel } from './model'

import { View } from 'nsh'
import { ContainedLoadingIndicator } from '../loading-indicator'
import { CircularProgress } from '../progress'
import { PullToRefreshArrow } from './arrow'
import { SPINNER_SIZE, SPINNER_STROKE } from './geometry'
import { pullIndicatorOffsets, pullIndicatorStripHeight } from './layout'

export function PullToRefreshDefaultIndicator(props: { model: PullToRefreshModel }) {
  const m = props.model
  return (
    <If
      when={m.indicatorVariant() === 'baseline'}
      else={<PullToRefreshLoadingIndicator model={m} />}
    >
      <PullToRefreshBaselineIndicator model={m} />
    </If>
  )
}

/** The androidx baseline indicator: the 40dp surfaceContainerHigh box with Level2 elevation. */
function PullToRefreshBaselineIndicator(props: { model: PullToRefreshModel }) {
  const m = props.model
  /**
   * The default indicator's translation: `fraction × maxDistance − size`, clamped by
   * `interpolate`. While refreshing the box holds the threshold position.
   */
  const translateY = () => {
    const offsets = pullIndicatorOffsets({
      size: m.indicatorSize(),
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
  const shadowOpacity = () =>
    m.props.refreshing
      ? 1
      : m.pull.interpolate({
          inputRange: [0, 1],
          outputRange: [0, 1],
        })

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
        height: pullIndicatorStripHeight(m.threshold(), m.indicatorShadow()),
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

/**
 * The M3 Expressive indicator: the 48dp contained LoadingIndicator. Before the release it
 * morphs from the pull progress (a native node, no JS per frame) and keeps rotating while the
 * pull overshoots the threshold; while refreshing it runs the indeterminate morph loop.
 */
function PullToRefreshLoadingIndicator(props: { model: PullToRefreshModel }) {
  const m = props.model
  const size = () => m.loadingIndicatorSize()
  const translateY = () => {
    const offsets = pullIndicatorOffsets({
      size: size(),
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
  const progress = () => m.pull.div(m.threshold())
  // AndroidX's drawWithContent rotation past distanceFraction 1: continues the
  // determinate indicator's own −180°·progress turn while overscrolling.
  const overshootRotation = () =>
    progress().sub(1).interpolate({
      inputRange: [0, 1],
      outputRange: [0, -180],
      extrapolateLeft: 'clamp',
      extrapolateRight: 'extend',
    })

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
        height: pullIndicatorStripHeight(m.threshold(), m.loadingIndicatorShadow()),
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
          width: size(),
          height: size(),
          transform: [
            {
              translateY: translateY(),
            },
          ],
        }}
      >
        <If when={m.loadingIndicatorShadow() !== null}>
          <View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              borderRadius: m.loadingIndicatorRadius(),
              backgroundColor: m.loadingIndicatorContainerColor(),
              boxShadow: m.loadingIndicatorShadow() ?? undefined,
            }}
          />
        </If>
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
            alignItems: 'center',
            justifyContent: 'center',
            transform: [
              {
                rotate: overshootRotation(),
              },
            ],
          }}
        >
          {m.props.refreshing
            ? (
                <ContainedLoadingIndicator
                  size={size()}
                  color={m.loadingIndicatorColor()}
                  containerColor={m.loadingIndicatorContainerColor()}
                />
              )
            : (
                <ContainedLoadingIndicator
                  size={size()}
                  color={m.loadingIndicatorColor()}
                  containerColor={m.loadingIndicatorContainerColor()}
                  progress={progress()}
                />
              )}
        </View>
      </View>
    </View>
  )
}
