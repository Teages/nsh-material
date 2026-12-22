/**
 * The scroll field's public props and its imperative handle.
 *
 * References:
 * - .agents/skills/material-design/references/components/scroll-fields/
 *   {overview,guidelines,specs,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/ScrollField.kt
 */

import type { JSX } from 'nsh'
import type { SpringPreset } from '../../foundation/motion'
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

/** The size class of a field, by the digits it shows; each has its own minimum width (guidelines §Sizing). */
export type ScrollFieldDigits = 2 | 3 | 4

/**
 * How far a fast release carries the wheel (androidx `flingBehavior(state, maxFlingItems, …)`).
 */
export interface ScrollFieldFlingBehavior {
  /**
   * The most options a fling walks past the row the finger lets go over, on either side (at least
   * 1 for any carry; androidx's default is 1).
   */
  maxFlingItems: number
}

/** Whether the field is a wheel (`scroll`) or its paired text entry (`input`). */
export type ScrollFieldMode = 'scroll' | 'input'

export interface ScrollFieldProps {
  /** Number of options (default 1). Ignored when `values` is given. */
  count?: number
  /** Option labels; also sets the count. */
  values?: readonly string[]
  /** Selected index: wrapped into 0..count-1 while `looping`, clamped to the ends when it is not. */
  value?: number
  /** Reports the requested selected index. */
  onValueChange?: (next: number) => void
  /** Receives the imperative handle, then `undefined` on unmount. */
  handleRef?: (handle: ScrollFieldHandle | undefined) => void
  /**
   * Replaces the default Text row entirely. `selected` names the committed option; `selection`
   * (0..1) is how far the row sits toward the selected slot while the wheel travels, so a custom
   * row can interpolate along it as the default one does.
   */
  renderItem?: (index: number, selected: boolean, enabled: boolean, selection: number) => JSX.Element
  /** Formats the default Text row's label. */
  formatItem?: (index: number) => string
  /** Spoken value formatter (default: the label followed by its position in the range). */
  formatValueText?: (index: number, count: number, label: string) => string
  /** Slot height / distance between rows (default 52dp). */
  itemHeight?: number
  /**
   * Visible box height (default 200dp, `md.comp.scroll-field.container.height`). A shorter field
   * is floored at the 120dp `container.min-height`.
   */
  height?: number
  /**
   * Field width. Unset (or `"auto"`), the field hugs to its size's minimum width (`digits`: 100dp
   * for two digits); a number or percentage is the caller's custom size.
   */
  width?: number | `${number}%` | 'auto'
  /** The size class, by the digits shown (default 2): picks the minimum width the field hugs to. */
  digits?: ScrollFieldDigits
  /** Container corner token (default `large`). */
  shape?: CornerToken
  /**
   * The list loops past both ends (default true): the last option follows the first. `false` is a
   * finite list — a drag, a fling, a key or a request stops at its first or last option, and no
   * wrapped row shows beyond them.
   */
  looping?: boolean
  /**
   * The spring that carries the wheel to the option it selects (default: the spec's
   * `selection.transition`, `md.sys.motion.spring.fast.spatial` of the Standard motion scheme).
   */
  selectionAnimationSpec?: SpringPreset
  /**
   * How far a fast release carries the wheel. Unset, a release settles on the row the finger lets
   * go over — the wheel tracks the finger, so the release already names its row (androidx's pager
   * coasts first and lets its fling pick). `maxFlingItems` lets a fling walk on, up to that many
   * options past that row.
   */
  flingBehavior?: ScrollFieldFlingBehavior
  /**
   * The field's mode (default `scroll`): the wheel, or its paired text entry (`input`) for
   * keyboard users (guidelines §Support keyboard input). Given, the caller holds it — a change the
   * field asks for reaches `onModeChange` and the caller decides; unset, the field switches by
   * itself when `allowTextInput` lets Space/Enter swap the wheel for the entry.
   */
  mode?: ScrollFieldMode
  /**
   * Space/Enter on the focused wheel swaps it for the text entry (`input` mode). Without it the
   * key confirms the selection: a wheel still travelling lands on its target at once.
   */
  allowTextInput?: boolean
  /**
   * Reads the typed text as an option index (`null` names none). Default: a label, exactly or by
   * its first characters (case-insensitive), else the option's number. An index the list does not
   * hold is refused like `null`.
   */
  parseInput?: (text: string) => number | null
  /** Reports the mode the field switched to, or asks for when the caller holds `mode`. */
  onModeChange?: (mode: ScrollFieldMode) => void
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
