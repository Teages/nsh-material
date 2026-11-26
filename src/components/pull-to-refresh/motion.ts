/**
 * Pull-to-refresh's animated primitives: the pinned arrow's AnimatedNode chain (the JS-free mirror
 * of `pullRefreshArrow`) and the alpha spring that its threshold poll drives.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/pulltorefresh/PullToRefresh.kt
 *   (`ArrowValues`, `MaxAlpha` / `MinAlpha`)
 */

import type { AnimatedValue } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'

import { cleanup, createAnimatedValue, effect } from 'nsh'
import { springPresetFrom } from '../../foundation/motion'
import { MIN_ALPHA, pullRefreshAlphaTarget, SPINNER_STROKE } from './geometry'

/** The drawing nodes for the pulling arc + arrow head, so NO JS runs per frame. */
export function pullArrowNodes(pull: AnimatedValue, threshold: number) {
  const fraction = pull.div(threshold)
  const adjusted = fraction.interpolate({
    inputRange: [0.4, 1],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  })
  const tension = fraction.sub(1).interpolate({
    inputRange: [0, 2],
    outputRange: [0, 2],
    extrapolate: 'clamp',
  })
  const tensionPercent = tension.sub(tension.mul(tension).div(4))
  const rotation = adjusted.mul(0.4).add(tensionPercent).sub(0.25).mul(0.5)
  const degreesToRadians = Math.PI / 180
  const endAngle = rotation.add(adjusted.mul(0.8)).mul(360).mul(degreesToRadians)
  return {
    startAngle: rotation.mul(360).mul(degreesToRadians),
    endAngle,
    // DrawScope.rotate pivots at the canvas center; the head adds the END angle.
    outerRotation: rotation.mul(degreesToRadians),
    headRotation: rotation.mul(degreesToRadians)
      .add(endAngle)
      .sub(SPINNER_STROKE * degreesToRadians),
    scale: adjusted.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 1],
      extrapolate: 'clamp',
    }),
  }
}

/**
 * The arrow's alpha — the pinned target animated over the DefaultEffects spring. nsh has no
 * pull-threshold event, so a 16ms `getValue()` poll ONLY detects the target flip.
 */
export function createPullArrowAlpha(opts: {
  pull: AnimatedValue
  threshold: () => number
  md: BaseTheme
}): AnimatedValue {
  const { pull, threshold, md } = opts
  const alpha = createAnimatedValue(MIN_ALPHA)
  effect(() => {
    let alive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    let target = pullRefreshAlphaTarget(0, threshold())
    const poll = async () => {
      // eslint-disable-next-line no-unmodified-loop-condition
      while (alive) {
        const v = await pull.getValue()
        if (!alive)
          return
        const next = pullRefreshAlphaTarget(v, threshold())
        if (next !== target) {
          target = next
          void alpha.spring(next, springPresetFrom(md, 'defaultEffects'))
        }
        await new Promise<void>((resolve) => {
          timer = setTimeout(resolve, 16)
        })
      }
    }
    void poll()
    cleanup(() => {
      alive = false
      clearTimeout(timer)
    })
  })
  return alpha
}
