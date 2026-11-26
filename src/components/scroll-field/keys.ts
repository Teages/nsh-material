/**
 * Scroll field's keyboard and assistive-tech stepping: the one stepper behind the arrow keys and the
 * field's a11y increment/decrement, and the focused-only key binding.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/ScrollField.kt
 */

import type { ScrollFieldModel } from './model'
import type { ScrollFieldWheel } from './wheel'

import { cleanup, effect, keymap } from 'nsh'
import { normalizeScrollFieldIndex } from './geometry'

export function createScrollFieldSteppers(model: ScrollFieldModel, wheel: ScrollFieldWheel) {
  /** The one stepper behind the arrow keys and the a11y increment/decrement. */
  const step = (delta: number) => {
    if (!model.enabled())
      return
    // While the wheel travels, the next step starts from the row it is heading to.
    const base = model.animating()
      ? model.targetOption()
      : model.index()
    void wheel.animateScrollToOption(
      normalizeScrollFieldIndex(base + delta, model.count()),
    )
  }

  return { step }
}

export type ScrollFieldSteppers = ReturnType<typeof createScrollFieldSteppers>

/** Keys bind app-globally, so only while the field holds focus. */
export function bindScrollFieldKeys(model: ScrollFieldModel, steppers: ScrollFieldSteppers) {
  effect(() => {
    if (!model.focused() || model.props.disabled)
      return
    // `repeat: true` lets a held arrow key walk the wheel.
    const unbind = keymap.bind(
      {
        up: () => steppers.step(-1),
        down: () => steppers.step(1),
      },
      { repeat: true },
    )
    cleanup(unbind)
  })
}
