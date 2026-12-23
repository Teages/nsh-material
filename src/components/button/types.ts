/**
 * The button family's public surface types: `Button`'s variant/size/shape unions and props, and
 * `IconButton`'s variant/size/width unions and props.
 *
 * References:
 * - .agents/skills/material-design/references/components/buttons/{specs,guidelines}.md
 * - .agents/skills/material-design/references/components/icon-buttons/
 *   {guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{IconButton,ToggleButton}.kt
 */

import type { JSX, ViewRef } from 'nsh'
import type { IconSlot } from '../../foundation/icon-slot'

export type ButtonVariant = 'filled' | 'tonal' | 'outlined' | 'text' | 'elevated'
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'
export type ButtonShape = 'round' | 'square'
/**
 * An icon slot: an element rendered as given, or a constructor
 * `(props: IconProps) => JSX.Element` the button mounts with its reactive size,
 * colour and weight hint.
 */
export type ButtonIcon = IconSlot

export interface ButtonProps {
  /** The button's root view (focus it, measure it). */
  ref?: ViewRef | ((node: ViewRef) => void)
  /** Visual emphasis: "filled" (default) > "tonal" > "elevated" > "outlined" > "text". */
  variant?: ButtonVariant
  /** Expressive size: xs 32, sm 40 (default), md 56, lg 96, xl 136 high. */
  size?: ButtonSize
  /** Container silhouette: "round" (default, pill) or "square" (per-size corner). */
  shape?: ButtonShape
  /** Label text (rendered unless `children` is given). */
  label?: string
  /** Custom content; overrides `label` and the icon slots. */
  children?: JSX.Element
  /** Leading icon: a constructor (sized and coloured by the button) or an element. */
  icon?: ButtonIcon
  /**
   * The leading icon while selected. Omitted, `icon` is reused and a constructor
   * receives the heavier selected stroke; a caller element is used as-is.
   */
  selectedIcon?: ButtonIcon
  /** Trailing icon: a constructor (sized and coloured by the button) or an element. */
  trailingIcon?: ButtonIcon
  /** What screen readers read instead of the label; the only name a `children`-only button has. */
  accessibilityLabel?: string
  /** What activating it does, read after a pause (nsh's `accessibilityHint`). */
  accessibilityHint?: string
  /** Ignores presses and applies the disabled container/content tokens. */
  disabled?: boolean
  /** Swaps the leading slot to a spinner, gates presses and reports `busy`. */
  loading?: boolean
  /**
   * Toggle state. Passing it at all makes the button a toggle: it uses the
   * variant's toggle rows, inverts the resting shape and reports `pressed`.
   * A no-op on the text variant.
   */
  selected?: boolean
  /** Stretch to the parent's width instead of hugging the content. */
  fullWidth?: boolean
  onPress?: () => void
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

export type IconButtonVariant = 'standard' | 'filled' | 'tonal' | 'outlined' | 'tinted'

export type IconButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

/** The hub's width configurations; the container grows around the icon. */
export type IconButtonWidth = 'narrow' | 'default' | 'wide'

export interface IconButtonProps {
  /** The button's root view (focus it, measure it). */
  ref?: ViewRef | ((node: ViewRef) => void)
  /** Emphasis: "standard" (default), "filled", "tonal", "outlined" or "tinted". */
  variant?: IconButtonVariant
  /** Size: "xs" (32dp), "sm" (40dp, default), "md" (56dp), "lg" (96dp) or "xl" (136dp). */
  size?: IconButtonSize
  /** Container silhouette: "round" (default, circle) or "square" (per-size corner). */
  shape?: ButtonShape
  /** The container's horizontal padding around the icon. */
  width?: IconButtonWidth
  /** The icon: a constructor (sized and coloured by the button) or a caller element. */
  icon: ButtonIcon
  /**
   * The icon while selected. Omitted, `icon` is reused and a constructor receives
   * the heavier selected stroke; a caller element is used as-is.
   */
  selectedIcon?: ButtonIcon
  /** What screen readers read. Omitted, `tooltip` is the fallback name. */
  accessibilityLabel?: string
  /**
   * Toggle state. Passing it at all makes the button a toggle: it uses the
   * toggle rows, inverts the resting shape and reports `pressed`.
   */
  selected?: boolean
  /** Ignores presses and applies the disabled container/content tokens. */
  disabled?: boolean
  /**
   * Reports `expanded` (`aria-expanded`) for a surface this control opens. While it is
   * `true` the button also reveals no tooltip: the open surface owns the keyboard and the
   * focus, so neither a focus edge nor the focus the surface hands back as it closes pops a
   * pill that would take the next Escape.
   */
  expanded?: boolean
  /**
   * A hover/long-press tooltip; the wrapper is neutral (out of the a11y tree and
   * the Tab order), so this button stays the one element and the one stop.
   * `false` turns the tooltip off entirely — `accessibilityLabel` still names the button.
   */
  tooltip?: string | false
  /**
   * Whether the button is a keyboard focus stop; `false` lets an owner run the
   * stops itself (roving focus).
   */
  focusable?: boolean
  /** Run in ADDITION to the built-in focus state (roving-focus wiring). */
  onFocus?: () => void
  onBlur?: () => void
  onPress?: () => void
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}
