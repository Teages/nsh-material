/**
 * Slider's keyboard and assistive-tech stepping: the one stepper behind the arrow keys,
 * Home/End and the a11y increment/decrement, and the focused-only key binding.
 *
 * References:
 * - .agents/skills/material-design/references/components/sliders/accessibility.md
 * - .agents/skills/material-implementation/source/androidx-material3/Slider.kt
 */

import type { SliderModel } from './model'
import type { SliderEnd } from './types'

import { cleanup, effect, keymap } from 'nsh'
import { sliderClampStep, sliderPageDelta } from './geometry'

export function createSliderSteppers(model: SliderModel) {
  const { props } = model

  /** The one stepper behind the arrow keys, Home/End and the a11y increment/decrement. */
  const moveEnd = (end: SliderEnd, next: number) => {
    const [lo, hi] = model.endBounds(end)
    model.applyEnd(
      end,
      sliderClampStep(Math.min(hi, Math.max(lo, next)), model.range(), props.step),
    )
  }

  const stepEnd = (end: SliderEnd, delta: number) => {
    moveEnd(end, model.endValue(end) + delta * model.stepSize())
  }

  const pageEnd = (end: SliderEnd, sign: number) => {
    const { min, max } = model.range()
    moveEnd(end, model.endValue(end) + sign * sliderPageDelta(min, max, props.step))
  }

  return { moveEnd, stepEnd, pageEnd }
}

export type SliderSteppers = ReturnType<typeof createSliderSteppers>

/**
 * Keys bind app-globally, so only while focused; handlers read `props` at call time. The driven
 * end is the focused thumb (else the last one driven), and every step stays inside that end's own
 * bounds (Slider.kt:2891-3030).
 */
export function bindSliderKeys(model: SliderModel, steppers: SliderSteppers) {
  const { moveEnd, stepEnd, pageEnd } = steppers
  effect(() => {
    if (!model.focused() || model.props.disabled)
      return
    const driven = () => model.focusEnd() ?? model.activeEnd()
    const home = () => moveEnd(driven(), model.endBounds(driven())[0])
    const end = () => moveEnd(driven(), model.endBounds(driven())[1])
    const pageup = () => pageEnd(driven(), 1)
    const pagedown = () => pageEnd(driven(), -1)
    // The direction keys follow the slider's axis (androidx Slider.kt
    // `slideOnKeyEvents`: vertical uses Up/Down, horizontal Left/Right).
    const bindings: Record<string, () => void> = model.vertical()
      ? {
          up: () => stepEnd(driven(), 1),
          down: () => stepEnd(driven(), -1),
          home,
          end,
          pageup,
          pagedown,
        }
      : {
          left: () => stepEnd(driven(), -1),
          right: () => stepEnd(driven(), 1),
          home,
          end,
          pageup,
          pagedown,
        }
    // `repeat: true` lets a HELD key walk (off fires once until release).
    const unbind = keymap.bind(bindings, { repeat: true })
    // TODO(nsh): a press host is activated by Space/Enter with no pointer, so seeking would
    // land on min — `forFocus` consumes those keys until the activation source is reported.
    const unbindFocusKeys = keymap.bind(
      {
        'space': () => {
          // Consumed: a press with no pointer would seek to min.
        },
        'enter': () => {
          // Same press-activation path as Space.
        },
        // The same keys with Shift (the platform presses on those too).
        'shift+space': () => {},
        'shift+enter': () => {},
      },
      { repeat: true, forFocus: true },
    )
    cleanup(() => {
      unbind()
      unbindFocusKeys()
    })
  })
}
