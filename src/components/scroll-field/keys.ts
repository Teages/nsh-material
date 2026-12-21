/**
 * Scroll field's keyboard and assistive-tech stepping: the one stepper behind the arrow keys, the
 * page and end keys and the field's a11y increment/decrement; the Space/Enter activation; and the
 * Escape that leaves the paired text entry. Keys bind app-globally, so only while the field holds
 * the focus (and only while it is a wheel: the text entry keeps its own keys).
 *
 * References:
 * - .agents/skills/material-design/references/components/scroll-fields/accessibility.md
 *   (§Keyboard navigation)
 * - .agents/skills/material-implementation/source/androidx-material3/ScrollField.kt
 */

import type { ScrollFieldInput } from './input'
import type { ScrollFieldModel } from './model'
import type { ScrollFieldWheel } from './wheel'

import { cleanup, effect, keymap } from 'nsh'
import { scrollFieldIndexOf, scrollFieldPageSize } from './geometry'

export function createScrollFieldSteppers(
  model: ScrollFieldModel,
  wheel: ScrollFieldWheel,
  input: ScrollFieldInput,
) {
  /** Whether the wheel takes a key now: enabled, and not swapped for the text entry. */
  const wheelReady = () => model.enabled() && model.mode() === 'scroll'

  /** While the wheel travels, the next step starts from the row it is heading to. */
  const stepBase = () => model.animating()
    ? model.targetOption()
    : model.index()

  /** Animates to `option`, wrapped while the list loops and stopped at its ends when it is finite. */
  const moveTo = (option: number) =>
    wheel.animateScrollToOption(scrollFieldIndexOf(option, model.count(), model.looping()))

  /** The one stepper behind the arrow keys and the a11y increment/decrement. */
  const step = (delta: number) => {
    if (!wheelReady())
      return
    void moveTo(stepBase() + delta)
  }

  /** PageUp/PageDown: one page of the field, the rows it shows whole less the selected one. */
  const page = (direction: -1 | 1) => {
    if (!wheelReady())
      return
    void moveTo(stepBase() + direction * scrollFieldPageSize(model.boxH(), model.itemH()))
  }

  /** Home/End: the list's first or last option (an androidx `selectedOption` request, clamped either way). */
  const jumpToEdge = (edge: 'first' | 'last') => {
    if (!wheelReady())
      return
    void moveTo(edge === 'first'
      ? 0
      : model.count() - 1)
  }

  /**
   * Space/Enter activates the field (accessibility §Keyboard navigation). With the paired text
   * entry allowed, activation swaps the wheel for it; otherwise it confirms the selection: a wheel
   * still travelling lands on its target at once, and a resting one has nothing to confirm.
   */
  const activate = () => {
    if (!wheelReady())
      return
    if (model.props.allowTextInput === true) {
      input.enter()
      return
    }
    if (model.animating())
      wheel.scrollToOption(model.targetOption())
  }

  return {
    step,
    page,
    jumpToEdge,
    activate,
    cancelEntry: input.cancel,
  }
}

export type ScrollFieldSteppers = ReturnType<typeof createScrollFieldSteppers>

/** Keys bind app-globally, so only while the field holds focus. */
export function bindScrollFieldKeys(model: ScrollFieldModel, steppers: ScrollFieldSteppers) {
  effect(() => {
    if (!model.focused() || model.props.disabled || model.mode() !== 'scroll')
      return
    // `repeat: true` lets a held arrow key walk the wheel.
    const unbind = keymap.bind(
      {
        up: () => steppers.step(-1),
        down: () => steppers.step(1),
        pageup: () => steppers.page(-1),
        pagedown: () => steppers.page(1),
        home: () => steppers.jumpToEdge('first'),
        end: () => steppers.jumpToEdge('last'),
      },
      { repeat: true },
    )
    // A plain Space or Enter would press the focused control; the wheel takes them first.
    const unbindActivation = keymap.bind(
      {
        'space': steppers.activate,
        'enter': steppers.activate,
        'shift+space': steppers.activate,
        'shift+enter': steppers.activate,
      },
      { forFocus: true },
    )
    cleanup(() => {
      unbind()
      unbindActivation()
    })
  })

  // The text entry keeps the keys that edit it; Escape is the one it leaves by (the default
  // `when` would drop it while an input holds the keyboard focus). It binds only while the entry
  // itself owns the focus, so another focused control keeps its Escape.
  effect(() => {
    if (model.mode() !== 'input' || model.props.disabled || !model.inputFocused())
      return
    const unbind = keymap.bind('escape', () => steppers.cancelEntry(), { when: 'always' })
    cleanup(unbind)
  })
}
