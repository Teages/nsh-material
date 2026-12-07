/**
 * The anchor a `thumb` slot is placed at: the caller's element centred on the handle position,
 * with `pointerEvents: 'none'` so every tap-seek and drag stays on the root. The anchor is no
 * focus stop and draws no ring: the slot owns the whole thumb drawing, its keyboard focus ring
 * included, which is why nothing here mirrors the default handle's ring.
 *
 * NOTE: single mode's root is the Tab stop, so the anchor sits under `group/md-slider`,
 * and the slot can gate a keyboard-only ring with `group-focus-visible/md-slider:`;
 * range mode's root is not focusable and the anchor sits beside the thumb's a11y stop,
 * so `state.focused` is the slot's only focus channel there.
 *
 * References:
 * - .agents/skills/material-design/references/components/sliders/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Slider.kt
 */

import type { SliderModel } from './model'
import type { SliderEnd } from './types'

import { View } from 'nsh'
import { sliderAnchorBox } from './layout'

/**
 * NOTE: one tree — the orientation lives inside the style expressions, because a body-level branch
 * would freeze a mounted slot on its mount-time axis (components run once, styles re-evaluate).
 */
export function SliderThumbAnchor(props: { end: SliderEnd, model: SliderModel }) {
  const m = props.model
  const frac = () => m.fracOf(props.end)
  const anchor = () => sliderAnchorBox({
    vertical: m.vertical(),
    fraction: frac(),
    yFraction: m.yFracOf(props.end),
    width: m.restHandleWidth(),
    height: m.sizeRow().handle,
  })
  // The slot runs inside the JSX expression so its state snapshot is rebuilt per read change (an
  // <If> branch would build it once).
  return <View style={anchor()}>{m.props.thumb?.(m.slotState(frac()))}</View>
}
