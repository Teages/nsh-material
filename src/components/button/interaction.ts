/**
 * The interaction state both buttons share: the press/hover/focus signals, the interaction row they
 * resolve to and the ink layer frozen at each press.
 *
 * References:
 * - .agents/skills/material-design/references/components/buttons/specs.md
 * - .agents/skills/material-design/references/components/icon-buttons/guidelines.md
 * - .agents/skills/material-implementation/source/androidx-material3/Ripple.kt
 */

import type { Signal } from 'nsh'
import type { ButtonInteraction, ButtonStateLayer } from './colors'
import { signal } from 'nsh'

export interface InteractionState {
  hovered: Signal<boolean>
  focused: Signal<boolean>
  pressed: Signal<boolean>
  /** The interaction row whose colours paint: press outranks focus, focus outranks hover. */
  interaction: () => ButtonInteraction
}

/**
 * NOTE: nsh has no press-cancel callback; `onPressUp` is the press end
 * (release, move away or cancel), and leave/blur end the other two.
 */
export function createInteractionState(): InteractionState {
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)
  return {
    hovered,
    focused,
    pressed,
    interaction: () =>
      pressed()
        ? 'pressed'
        : focused()
          ? 'focused'
          : hovered()
            ? 'hovered'
            : 'rest',
  }
}

/**
 * The ink's frozen layer.
 *
 * NOTE: androidx evaluates the ripple colour once per press (Ripple.kt
 * `calculateColor`), and Android's native ripple keeps fading after release —
 * exactly when the toggle flip lands — so a live binding would recolour the
 * in-flight feedback. The ink takes the same frozen layer.
 */
export function createInkLayer(read: () => ButtonStateLayer) {
  const layer = signal<ButtonStateLayer>(read())
  return {
    layer,
    /** Freezes the live pressed row for the press that is starting. */
    capture: () => layer.set(read()),
  }
}
