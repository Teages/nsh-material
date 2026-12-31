/**
 * The row's ONE sliding indicator motion: the bar's layout width, the x offset and the width scale,
 * and the effect that retargets both springs at the selected tab's measured track.
 *
 * References:
 * - .agents/skills/material-design/references/components/tabs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tab,TabRow}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Primary,Secondary}NavigationTabTokens.kt
 */

import type { BaseTheme } from '../../foundation/token/material-theme'
import type { TabsModel } from './model'
import { computed, createAnimatedValue, effect } from 'nsh'
import { springPresetFrom, springTo } from '../../foundation/motion'
import { indicatorTrack } from './geometry'

export function createTabIndicator(model: TabsModel, md: BaseTheme) {
  // The sliding bar's layout width. Width is not animatable, so this stays the first measured
  // length and `barScale` springs the visual width.
  const barWidth = computed<number>((prev) => {
    if (prev !== undefined && prev > 0)
      return prev
    const bounds = model.layouts()[model.props.value]
    if (bounds === undefined)
      return 0
    const { width } = indicatorTrack(model.variant(), bounds)
    return width > 0
      ? width
      : 0
  })
  // The one bar's x offset and width scale, animated on the UI thread.
  const x = createAnimatedValue(0)
  const barScale = createAnimatedValue(1)
  // Spring only after the first placement (no slide-in on mount).
  let placed = false
  // Layout width the scale is relative to, and the scale already requested.
  let widthBasis = 0
  let scaleTarget = 1

  // Slide the bar to the selected tab: its measured origin + the variant geometry. Position
  // springs on translateX; width is not animatable, so scaleX springs with the same preset.
  effect(() => {
    const bounds = model.layouts()[model.props.value]
    if (bounds === undefined)
      return
    const { x: target, width } = indicatorTrack(model.variant(), bounds)
    if (width <= 0)
      return
    const preset = springPresetFrom(md, 'defaultSpatial')
    if (!placed || widthBasis <= 0) {
      placed = true
      widthBasis = width
      scaleTarget = 1
      barScale.set(1)
      x.set(target)
      return
    }
    const nextScale = width / widthBasis
    if (nextScale !== scaleTarget) {
      scaleTarget = nextScale
      void springTo(barScale, nextScale, preset)
    }
    // Retargets a running spring (keeps its velocity).
    void springTo(x, target, preset)
  })

  return {
    barWidth,
    x,
    barScale,
  }
}

export type TabsIndicator = ReturnType<typeof createTabIndicator>
