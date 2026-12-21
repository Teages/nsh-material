/**
 * The scroll field's paired text entry (guidelines §Support keyboard input; accessibility §Include
 * both swipe & text input options): the option a typed text names, the commit that lands it on the
 * wheel, the fallback that restores the committed option when it names none, and the two switches
 * between the wheel and the entry. A caller places its own toggle beside the field (the scroll
 * time picker builds one in); Space/Enter on the focused wheel is the keyboard's way in.
 *
 * References:
 * - .agents/skills/material-design/references/components/scroll-fields/guidelines.md (§Input behavior)
 * - .agents/skills/material-design/references/components/scroll-fields/accessibility.md
 * - .agents/skills/material-implementation/source/androidx-material3/TimeInput.kt (the revert rule)
 */

import type { ScrollFieldModel } from './model'
import type { ScrollFieldWheel } from './wheel'

/**
 * The default reader of a typed text: a label exactly, else the option's number, else a label by
 * its first characters (guidelines: "the selection should auto-complete based on the initial
 * character entered"), all case-insensitive. `null` names no option; an index the list does not
 * hold is read as typed, for the entry to refuse (see [[createScrollFieldInput]]).
 */
export function scrollFieldParseInput(
  text: string,
  labelAt: (index: number) => string,
  count: number,
): number | null {
  const typed = text.trim()
  if (typed === '')
    return null
  const needle = typed.toLowerCase()
  const n = Number.isFinite(count)
    ? Math.max(1, Math.floor(count))
    : 1
  let byPrefix = -1
  for (let i = 0; i < n; i++) {
    const label = labelAt(i).toLowerCase()
    if (label === needle)
      return i
    if (byPrefix < 0 && label.startsWith(needle))
      byPrefix = i
  }
  // The option's number: a whole number, however it is padded ("07" is 7).
  if (/^[+-]?\d+$/.test(typed)) {
    const value = Number(typed)
    if (Number.isSafeInteger(value))
      return value
  }
  return byPrefix >= 0
    ? byPrefix
    : null
}

export function createScrollFieldInput(model: ScrollFieldModel, wheel: ScrollFieldWheel) {
  /** The typed text as an option the list holds: `null` when it names none, or none in range. */
  const optionFor = (text: string): number | null => {
    const custom = model.props.parseInput
    const parsed = custom !== undefined
      ? custom(text)
      : scrollFieldParseInput(text, model.labelAt, model.count())
    if (parsed === null || parsed === undefined || !Number.isFinite(parsed))
      return null
    const n = model.count()
    // A fraction names no option; an index past the ends is neither wrapped nor clamped into one.
    return parsed >= 0 && parsed < n && Math.floor(parsed) === parsed
      ? parsed
      : null
  }

  /** The user edited the text (the entry's `onChange`). */
  const edit = (text: string) => {
    if (model.enabled() && model.mode() === 'input')
      model.typedText.set(text)
  }

  /**
   * Commits the typed text: an option the list holds lands on the wheel at once through
   * `onValueChange`; anything else falls back to the committed option's label and reports
   * nothing. Either way the entry then shows the committed option's label — the one asked for
   * once the caller takes it, the one held if the caller refuses.
   */
  const commit = (): boolean => {
    if (!model.enabled() || model.mode() !== 'input')
      return false
    const next = optionFor(model.inputText())
    // Text that names no option restores the committed option's label.
    if (next === null) {
      model.showCommitted()
      return false
    }
    // Another option lands on the wheel first, so the label the entry takes is the one committed.
    if (next !== model.index())
      wheel.scrollToOption(next)
    model.showCommitted()
    return true
  }

  /** Swaps the wheel for the text entry, showing the committed option's label, selected. */
  const enter = () => {
    if (!model.enabled())
      return
    model.showCommitted()
    model.setMode('input')
  }

  /**
   * Leaves the text entry as the keyboard cancels it: what was typed is dropped and the wheel
   * takes the focus back.
   */
  const cancel = () => {
    if (model.mode() !== 'input')
      return
    model.showCommitted()
    model.setMode('scroll')
    // The entry still holds the focus until it unmounts with the mode.
    setTimeout(() => model.focusField(), 0)
  }

  return {
    optionFor,
    edit,
    commit,
    enter,
    cancel,
  }
}

export type ScrollFieldInput = ReturnType<typeof createScrollFieldInput>
