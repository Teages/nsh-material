/**
 * The scroll field's public props and its imperative handle.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/ScrollField.kt
 */

import type { JSX } from 'nsh'
import type { AnimatedColor } from '../../foundation/token/component-tokens'
import type { CornerToken, TypeRole, TypeSet } from '../../foundation/token/keys'

export interface ScrollFieldHandle {
  /** The committed option index. */
  selectedOption: () => number
  /** The option index the wheel is moving toward. */
  targetOption: () => number
  /** Requests a clamped option immediately via `onValueChange`. */
  scrollToOption: (option: number) => void
  /** Requests a clamped option on arrival. Resolves false if interrupted or disabled. */
  animateScrollToOption: (option: number) => Promise<boolean>
}

export interface ScrollFieldProps {
  /** Number of options (default 1). Ignored when `values` is given. */
  count?: number
  /** Option labels; also sets the count. */
  values?: readonly string[]
  /** Selected index (wrapped into 0..count-1). */
  value?: number
  /** Reports the requested selected index. */
  onValueChange?: (next: number) => void
  /** Receives the imperative handle, then `undefined` on unmount. */
  handleRef?: (handle: ScrollFieldHandle | undefined) => void
  /** Replaces the default Text row entirely. */
  renderItem?: (index: number, selected: boolean, enabled: boolean) => JSX.Element
  /** Formats the default Text row's label. */
  formatItem?: (index: number) => string
  /** Spoken value formatter (default: the label followed by its position in the range). */
  formatValueText?: (index: number, count: number, label: string) => string
  /** Slot height / distance between rows (default 52dp). */
  itemHeight?: number
  /** Visible box height (default 120dp). */
  height?: number
  /** Field width (default fills its parent). */
  width?: number | `${number}%` | 'auto'
  /** Container corner token (default `large`). */
  shape?: CornerToken
  containerColor?: AnimatedColor
  contentColor?: AnimatedColor
  selectedContentColor?: AnimatedColor
  disabledContainerColor?: AnimatedColor
  disabledContentColor?: AnimatedColor
  disabledSelectedContentColor?: AnimatedColor
  /** Unselected row type role (default `displayMedium`). */
  itemTypeRole?: TypeRole
  /** Selected row type role (default `displayLarge`). */
  selectedTypeRole?: TypeRole
  /** Selected row typescale set (default `emphasized`). */
  selectedTypeSet?: TypeSet
  disabled?: boolean
  /** Screen-reader name for the field’s range. */
  accessibilityLabel?: string
  testID?: string
  class?: string
  style?: any
}
