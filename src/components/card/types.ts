/**
 * The Card's public surface types: the variant, the actionable card's role, a caller-owned
 * accessibility action and the props.
 *
 * References:
 * - .agents/skills/material-design/references/components/cards/{specs,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Card.kt
 */

import type { JSX, PressEvent } from 'nsh'

export type CardVariant = 'elevated' | 'filled' | 'outlined'
/** The actionable card's role (default `"button"`; cards/accessibility.md §Labeling elements). */
export type CardRole = 'button' | 'link'

/**
 * One custom accessibility action on the actionable card: the caller's own name/label and its handler.
 *
 * TODO(nsh): nsh forwards `accessibilityActions` on iOS and Android only; macOS, Linux, GPUI and
 * the web drop them — remove when every platform maps them, and keep `onLongPress` or a visible
 * menu/button child as the alternative until then.
 */
export interface CardAccessibilityAction {
  /** The platform action name the handler matches (`onAccessibilityAction.actionName`). */
  name: string
  /** The spoken label for the action. */
  label?: string
  /** Runs when assistive tech invokes the action. */
  onPress: () => void
}

export interface CardProps {
  /** Visual treatment per the hub's three token sets (default "filled"). */
  variant?: CardVariant
  /**
   * Makes the card pressable (an implied button). The pressable card is one accessibility element
   * named by its content, so it must NOT contain buttons, links or other actionable content
   * (accessibility.md §Interaction & style: "An action shouldn't be placed on an actionable
   * surface.") — use a non-actionable card with the actions inside instead.
   */
  onPress?: (e?: PressEvent) => void
  /**
   * The actionable card's role, the caller's usage decision (default `"button"`). Ignored on a
   * static card, which stays role-less (accessibility.md §Labeling elements).
   */
  role?: CardRole
  /**
   * Long press on the actionable card — the single-pointer alternative for a drag/swipe
   * (cards/accessibility.md §Dragging and dismissing): the caller opens its own menu here and
   * keeps it off the card. Never fires `onPress` as well.
   */
  onLongPress?: (e?: PressEvent) => void
  /**
   * The same alternative actions from assistive tech (caller-owned names and labels); inert while
   * the card is disabled. Actionable cards only — give a static card a visible menu/button child.
   */
  actions?: CardAccessibilityAction[]
  /** Blocks presses and applies the variant's disabled rows. */
  disabled?: boolean
  /**
   * Caller-owned content; purely decorative media must be hidden from assistive tech by the caller
   * (accessibility.md §Labeling elements).
   */
  children?: JSX.Element
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}
