/**
 * Segmented Button's public props and the state vocabulary its colour rows are read by.
 *
 * References:
 * - .agents/skills/material-design/references/components/segmented-buttons/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SegmentedButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   OutlinedSegmentedButtonTokens.kt
 */

import type { JSX } from 'nsh'

import type { IconSource } from '../../foundation/icon'

/** An icon slot: a name (sized + colored here) or a caller element (caller owns both). */
export type SegmentedButtonIcon = IconSource | JSX.Element

export interface SegmentedButtonOption {
  id: string
  label?: string
  /** What screen readers read for this segment (defaults to `label`); an ICON-ONLY segment needs one. */
  accessibilityLabel?: string
  /** Leading icon: a name (colored per state) or an element (caller owns its color); replaced by the check while selected. */
  icon?: SegmentedButtonIcon
  /** This segment ignores presses and shows the disabled tokens. */
  disabled?: boolean
}

export interface SegmentedButtonProps {
  /** The segments, in order. */
  options: SegmentedButtonOption[]
  /** Selected ids (one of them for single-select, any set with `multiple`). */
  value: string[]
  /** Allow several selected segments at once (default: pick exactly one). */
  multiple?: boolean
  /**
   * The group's name (e.g. "Sort by"), announced as the `radiogroup`'s or
   * `group`'s label. PLATFORM LIMIT(iOS): a labeled view is ONE element there and
   * `radiogroup` is not a container role, so a single-select group stays unnamed.
   */
  label?: string
  /** Called with the next selection after a press. */
  onChange?: (next: string[]) => void
  /** Extra classes, merged after the component's own (can override). */
  class?: string
  /** Extra style, merged over the component's own. */
  style?: any
  /** Test id of the group; each segment gets `<testID>-<id>`. */
  testID?: string
}

export interface SegmentedButtonLayer {
  color: string
  opacity: number
}

/** The live interaction whose label/icon rows paint. */
export type SegmentedButtonInteraction = 'rest' | 'hover' | 'focus' | 'pressed'
