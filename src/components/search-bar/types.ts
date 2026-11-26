/**
 * Search bar's public props, its variant and the trailing-action descriptor.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SearchBarTokens.kt
 */

import type { InputRef, JSX } from 'nsh'
import type { IconSource } from '../../foundation/icon'

export type SearchBarVariant = 'contained' | 'divided'
/** A built-in icon name, caller-rendered element, or empty slot (`null`). */
export type SearchBarIcon = IconSource | JSX.Element | null

/** One extra trailing icon button with a 48dp target. */
export interface SearchBarTrailingAction {
  /** Built-in icon name or caller-rendered icon. */
  icon: Exclude<SearchBarIcon, null>
  /** Required spoken name because the action has no text label. */
  accessibilityLabel: string
  /** The press report (ignored while the bar or the action is disabled). */
  onPress?: () => void
  /** Reports `accessibilityState.disabled` and refuses the press. */
  disabled?: boolean
  /** Defaults to `${bar testID}-action-<index>`, indexed within `trailingActions`. */
  testID?: string
}

export interface SearchBarProps {
  /** The controlled query text. */
  value: string
  /** Called with the next text on every edit (and with "" on clear). */
  onChange?: (e: { value: string }) => void
  /** Hinted search text, also used as the default accessible name. */
  placeholder?: string
  /** `contained` (default, animated focus margins) or `divided` (flat margins). */
  variant?: SearchBarVariant
  /** Leading icon. Defaults to a decorative search glyph. Pass `null` to hide it. */
  leadingIcon?: SearchBarIcon
  /** Trailing icon. Omit for auto-clear on a nonempty query, or pass `null` to suppress auto-clear. */
  trailingIcon?: SearchBarIcon
  /** Called for built-in trailing icons. Caller-rendered icons handle their own presses. */
  onTrailingIconPress?: () => void
  /** Spoken name of the trailing button. Defaults to "Search action". */
  trailingIconLabel?: string
  /** Buttons after the trailing slot and before the avatar. Count auto-clear toward the two-icon limit. */
  trailingActions?: SearchBarTrailingAction[]
  /** Reports disabled, blocks query edits and trailing presses, and dims text and icons. */
  disabled?: boolean
  /** Receives the native input ref for programmatic focus. */
  inputRef?: (node: InputRef) => void
  /** Optional avatar content, clipped to a 30dp circle inside a 48dp slot. */
  avatar?: JSX.Element
  /** The return key ("search") submits the query. */
  onSubmit?: (query: string) => void
  /** Reports whether the input gained or lost focus. */
  onFocusChange?: (focused: boolean) => void
  /** Spoken name of the input. Defaults to the hinted search text. */
  accessibilityLabel?: string
  /** Clamp the pill to 360–720dp (default). Pass false to let the host size it. */
  constrainWidth?: boolean
  /** Layout classes applied to the measuring slot when width clamping is on. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}
