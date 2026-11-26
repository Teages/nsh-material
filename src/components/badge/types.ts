/**
 * The Badge's public surface types: its props.
 *
 * References:
 * - .agents/skills/material-design/references/components/badges/{overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Badge.kt,tokens/BadgeTokens.kt}
 */

import type { JSX } from 'nsh'

export interface BadgeProps {
  /** Count shown in the pill, capped at "999+"; leave it (and `label`) out for a dot. */
  count?: number
  /** A short text label: makes the large pill on its own and wins over `count`; `dot` forces the dot. */
  label?: string
  /** Spoken when the badge is its own element (default: the content, or "New notification"). */
  accessibilityLabel?: string
  showZero?: boolean
  dot?: boolean
  /**
   * Pin to a host's anchor box though the element is built OUTSIDE it: nsh runs a component
   * when its element is built, before any slot's provider exists, so only a literal `<Badge/>`
   * inside `<BadgeSlot>` JSX finds the pin through context.
   */
  pin?: boolean
  children?: JSX.Element
  testID?: string
  class?: string
  style?: any
}
