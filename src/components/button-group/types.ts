/**
 * Button Group's public surface types: the option/overflow descriptors, the size, shape and variant
 * axes and the group's props.
 *
 * References:
 * - .agents/skills/material-design/references/components/button-groups/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-design/references/components/buttons/specs.md
 * - .agents/skills/material-design/references/components/segmented-buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/ButtonGroup.kt
 */

import type { JSX, ViewRef } from 'nsh'
import type { IconSource } from '../../foundation/icon'

export type ButtonGroupSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'
/** The two published shapes (specs.md "Default shape | Round, square"). */
export type ButtonGroupShape = 'round' | 'square'
/** The two published variants (overview: "Two variants: standard and connected"). */
export type ButtonGroupVariant = 'connected' | 'standard'
/** An icon slot: a name (sized + colored here) or a caller element (caller owns both). */
export type ButtonGroupIcon = IconSource | JSX.Element

export interface ButtonGroupOption {
  id: string
  label?: string
  /** The name an icon-only or `content` segment carries instead of visible text (icon-buttons/accessibility.md). */
  accessibilityLabel?: string
  /** The action's icon: a name (colored per the selection and disabled states) or an element (caller owns its color). */
  icon?: ButtonGroupIcon
  /** Custom item (androidx `ButtonGroupScope.customItem`): a caller element as the segment's ENTIRE content. */
  content?: JSX.Element
  /** This segment ignores presses and shows the disabled tokens. */
  disabled?: boolean
}

/**
 * The trailing overflow descriptor (guidelines §Behavior); the CALLER decides
 * the breakpoint.
 */
export interface ButtonGroupOverflow {
  /** The index of the first option that collapses into the trailing menu. */
  from: number
  /** The trigger's spoken name (default "More options"). */
  label?: string
}

export interface ConnectedButtonGroupProps {
  /** The group's root view (measure it, focus it). */
  ref?: ViewRef | ((node: ViewRef) => void)
  /** The action segments, in order. */
  options: ButtonGroupOption[]
  /** Selected (last-fired) ids: one for single-select, any set with `multiple`. */
  value: string[]
  /** Allow several selected segments at once (default: pick exactly one). */
  multiple?: boolean
  /** Called with the next selection after a press. */
  onChange?: (next: string[]) => void
  /** Expressive press-expand: the held segment grows by the hub's 15% width multiplier, neighbors compress. */
  expandOnPress?: boolean
  /** "connected" (default — one silhouette spanning the surface) or "standard". */
  variant?: ButtonGroupVariant
  /** "xs" 32 / "sm" 40 / "md" 56 (default) / "lg" 96 / "xl" 136 high. */
  size?: ButtonGroupSize
  /** The resting silhouette (default round for connected, square for standard); a selected standard button flips it. */
  shape?: ButtonGroupShape
  /** Connected only: span the surface width (default true — the hub's connected width rule). */
  stretch?: boolean
  /** Collapse the options from `from` onward into a trailing more-vert menu, keeping their state. */
  overflow?: ButtonGroupOverflow
  /**
   * "horizontal" (default) or "vertical" — the same tokens transposed. A vertical
   * `expandOnPress` group shares the caller's definite HEIGHT.
   */
  orientation?: 'horizontal' | 'vertical'
  /** Layout-only classes, merged after the component's own. */
  class?: string
  /** Extra style, merged over the component's own. */
  style?: any
  /** Test id of the group; each segment gets `<testID>-<id>`. */
  testID?: string
}

export type ButtonGroupProps = ConnectedButtonGroupProps
