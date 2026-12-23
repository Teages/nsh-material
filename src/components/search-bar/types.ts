/**
 * Search bar's public props, its variant and the trailing-action descriptor.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SearchBarTokens.kt
 */

import type { InputRef, JSX, KeyEvent } from 'nsh'
import type { IconSlot } from '../../foundation/icon-slot'
import type { AnimatedColor, StaticColor } from '../../foundation/token/component-tokens'

export type SearchBarVariant = 'contained' | 'divided'
/** Horizontal alignment of the search bar inside an AppBarWithSearch's free span. */
export type SearchBarAlignment = 'start' | 'center' | 'end'
/** Width policy of the search bar inside an AppBarWithSearch. */
export type SearchBarWidthMode = 'bounded' | 'adaptive'
/**
 * `standard` (default): the 56dp bar. `compact`: the embedded pill — 40dp, level, flush in its host,
 * 20dp icons — for a top app bar's title slot or a toolbar.
 */
export type SearchBarDensity = 'standard' | 'compact'
/**
 * An icon slot: an element rendered as given, or a constructor the bar mounts with the slot's
 * reactive size and colour; `null` is the empty slot.
 */
export type SearchBarIcon = IconSlot | null

/** One extra trailing icon button with a 48dp target. */
export interface SearchBarTrailingAction {
  /** The action's icon slot: a constructor is sized and coloured by the bar, an element is placed as it is. */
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
  /**
   * `standard` (default) or `compact`. The compact pill keeps the contained bar's slot rhythm on its
   * smaller shell whatever the `variant`: no elevation, no margin (focus adds none), no morph.
   */
  density?: SearchBarDensity
  /** Leading icon. Defaults to a decorative search glyph. Pass `null` to hide it. */
  leadingIcon?: SearchBarIcon
  /** Trailing icon. Omit for auto-clear on a nonempty query, or pass `null` to suppress auto-clear. */
  trailingIcon?: SearchBarIcon
  /**
   * Called when the trailing icon is a constructor (the bar renders its button). A caller
   * element keeps its own press.
   */
  onTrailingIconPress?: () => void
  /** Spoken name of the trailing button. Defaults to "Search action". */
  trailingIconLabel?: string
  /** Buttons after the trailing slot and before the avatar. Count auto-clear toward the two-icon limit. */
  trailingActions?: SearchBarTrailingAction[]
  /** Reports disabled, blocks query edits and trailing presses, and dims text and icons. */
  disabled?: boolean
  /** Receives the native input ref for programmatic focus. */
  inputRef?: (node: InputRef) => void
  /**
   * Whether the built-in auto-clear button returns the focus to the input (default `true`), so
   * typing can continue after the press. Pass `false` to clear without raising a soft keyboard —
   * inside a mobile sheet, say.
   */
  focusOnClear?: boolean
  /** The field is focused when the bar appears. */
  autoFocus?: boolean
  /**
   * A hardware key went down on the focused field (desktop and web). The input keeps the keys that
   * edit it and reports only the rest — a function key, Tab, Escape.
   */
  onKeyDown?: (e: KeyEvent) => void
  /**
   * The input's own key channel, on every platform: `key` is the typed text, `Backspace`, `Enter`
   * or `Escape`, before the text changes.
   */
  onKeyPress?: (e: { key: string }) => void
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
  /** Overrides the pill's rest container colour (defaults to `container.color`). */
  containerColor?: AnimatedColor
  /** Overrides the query label/placeholder colour (defaults to the supporting-text row). */
  labelColor?: StaticColor
  /** Layout classes applied to the measuring slot when width clamping is on. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}
