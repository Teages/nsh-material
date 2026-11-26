/**
 * Chip's keyboard input: the app-wide remove binding an input chip holds while it is focused.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { ChipModel } from './model'

import { cleanup, effect, keymap } from 'nsh'

export function bindChipKeys(model: ChipModel) {
  /**
   * chips/accessibility.md: "Backspace or Delete | Removes currently focused input chip". A chip body
   * is a View and nsh has no per-view key handler (`onKeyPress` is Input-only), so the key path is the
   * app-wide `keymap`, bound only while THIS chip holds the focus — and `when` keeps the keys off an
   * editing field (KeyBindingOptions.when). `repeat: false` = one removal per press.
   */
  effect(() => {
    if (!model.focused()
      || model.variant() !== 'input'
      || model.props.onDelete === undefined
      || model.props.disabled === true) {
      return
    }
    const remove = () => model.props.onDelete?.()
    const unbind = keymap.bind(
      { backspace: remove, delete: remove },
      { repeat: false },
    )
    cleanup(unbind)
  })
}
