/**
 * Slider's range accessibility: one `adjustable` element per thumb over the track, named by the
 * caller label plus its end, and reporting the range that thumb may still move inside.
 *
 * References:
 * - .agents/skills/material-design/references/components/sliders/accessibility.md
 * - .agents/skills/material-implementation/source/androidx-material3/Slider.kt
 */

import type { SliderSteppers } from './keys'
import type { SliderModel } from './model'
import type { SliderEnd } from './types'

import { View } from 'nsh'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { sliderClampValue } from './geometry'
import { sliderFocusRing, sliderHandleRingFrame } from './layout'

/**
 * The range thumbs' assistive-tech box: 44pt is iOS's minimum accessible target
 * (the frame VoiceOver reports), and the root's `hitSlop` already lifts the 44dp
 * handle row to 48 on Android. The hub publishes no thumb hit box (house measure).
 */
const THUMB_A11Y_TARGET = 44

/**
 * A thumb's accessible name: the caller label plus ", start"/", end" (androidx names them
 * SliderRangeStart/End, whose strings are not vendored); the comma keeps a label that
 * already says "range" from reading twice.
 */
function thumbLabel(label: string | undefined, end: SliderEnd): string {
  const part = end === 0
    ? 'start'
    : 'end'
  return label
    ? `${label}, ${part}`
    : (end === 0
        ? 'Start'
        : 'End')
}

/**
 * A thumb's value: its range ends at the other thumb (Slider.kt start `min..value2`, end
 * `value..max`). In the CROSSED state that pair would name a value the thumb does not
 * hold, so the whole track and the real now are reported instead.
 */
function thumbValue(end: SliderEnd, model: SliderModel): { min: number, max: number, now: number } {
  const range = model.range()
  const { min, max } = range
  const [lo, hi] = model.endBounds(end)
  const now = sliderClampValue(model.endValue(end), range)
  if (now < lo || now > hi)
    return { min, max, now }
  return { min: lo, max: hi, now }
}

/**
 * A thumb's a11y layer: a transparent 44dp box (the a11y frame and the Tab stop) over the
 * 4dp handle, carrying the default handle's keyboard focus ring; `pointerEvents: 'box-none'`
 * keeps every tap-seek and drag on the root.
 */
export function SliderThumbA11y(props: {
  end: SliderEnd
  model: SliderModel
  steppers: SliderSteppers
}) {
  const m = props.model
  const md = useMaterialTheme()
  const frac = () => m.fracOf(props.end)
  // A disabled slider cannot be focused.
  const ring = () => (m.props.disabled
    ? null
    : sliderFocusRing(md))
  return (
    <View
      role="adjustable"
      // The default handle's ring is this box's child: the box is the range's focus stop, so it
      // is the `group` its `focus-visible` class reads.
      class="group/md-slider-thumb"
      testID={m.props.testID
        ? `${m.props.testID}-thumb-${props.end === 0
          ? 'start'
          : 'end'}`
        : undefined}
      accessibilityLabel={thumbLabel(m.props.accessibilityLabel, props.end)}
      accessibilityValue={thumbValue(props.end, m)}
      // Both platforms only dispatch increment/decrement when DECLARED.
      accessibilityActions={[
        { name: 'increment' },
        { name: 'decrement' },
      ]}
      onAccessibilityAction={(e) => {
        if (m.props.disabled)
          return
        if (e.actionName === 'increment')
          props.steppers.stepEnd(props.end, 1)
        else if (e.actionName === 'decrement')
          props.steppers.stepEnd(props.end, -1)
      }}
      disabled={m.props.disabled}
      focusable
      onFocus={() => {
        m.focusEnd.set(props.end)
        m.activeEnd.set(props.end)
        m.focused.set(true)
      }}
      onBlur={() => {
        // A sibling focus fires this blur too: only clear when THIS thumb still owns the focus.
        if (m.focusEnd() === props.end) {
          m.focusEnd.set(null)
          m.focused.set(false)
        }
      }}
      style={{
        pointerEvents: 'box-none',
        position: 'absolute',
        top: 0,
        height: m.sizeRow().handle,
        width: THUMB_A11Y_TARGET,
        left: `${frac() * 100}%`,
        marginLeft: -THUMB_A11Y_TARGET / 2,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* A default handle's ring, on the resting bar's cross-section. A caller's `thumb` slot draws
          the whole thumb, its keyboard focus ring included, so no ring is painted inside the slot:
          M3 specs a ring for the default handle only. The slot also sits beside this box rather
          than inside it, out of `group/md-slider-thumb`'s reach, so `state.focused` is its only
          focus channel here and a pointer focus reads the same as a keyboard one.
          Decorative: the box itself reports the value. */}
      {m.props.thumb === undefined
        ? (
            <View
              accessibilityElementsHidden
              class={ring() !== null
                ? 'outline-none group-focus-visible/md-slider-thumb:outline-solid'
                : 'outline-none'}
              style={[
                sliderHandleRingFrame({
                  vertical: false,
                  width: m.restHandleWidth(),
                  height: m.sizeRow().handle,
                  radius: cornerRadiusFrom(md, m.handleShape(), m.restHandleWidth()),
                }),
                ring() ?? {},
              ]}
            />
          )
        : null}
    </View>
  )
}
