/**
 * The FAB family's shared interaction state: the hover/focus/press signals both FABs write, and
 * the row they resolve to.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/guidelines.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButton.kt
 */

import type { Signal } from 'nsh'
import { signal } from 'nsh'

/** The interaction row whose colour rows paint: press outranks hover, and hover outranks focus. */
export type FabInteraction = 'rest' | 'hovered' | 'focused' | 'pressed'

export interface FabInteractionState {
  hovered: Signal<boolean>
  focused: Signal<boolean>
  down: Signal<boolean>
  state: () => FabInteraction
}

export function createFabInteraction(): FabInteractionState {
  // nsh host state styles cannot restyle a child Icon/Text, so the handlers fold
  // hover/focus/press into signals.
  const hovered = signal(false)
  const focused = signal(false)
  const down = signal(false)
  return {
    hovered,
    focused,
    down,
    state: () =>
      down()
        ? 'pressed'
        : hovered()
          ? 'hovered'
          : focused()
            ? 'focused'
            : 'rest',
  }
}
