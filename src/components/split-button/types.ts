/**
 * The Split Button's public surface types: the variant and size axes, the icon slot, the attached
 * menu's row descriptor and the props.
 *
 * References:
 * - .agents/skills/material-design/references/components/split-button/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SplitButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   SplitButton{XSmall,Small,Medium,Large,XLarge}Tokens.kt
 */

import type { JSX } from 'nsh'
import type { IconSlot } from '../../foundation/icon-slot'
import type { MenuAlign } from '../menu'

export type SplitButtonVariant = 'filled' | 'tonal' | 'elevated' | 'outlined'
export type SplitButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'
/** An icon slot: an element rendered as it is, or a constructor the button mounts with its reactive size, colour and weight hint. */
export type SplitButtonIcon = IconSlot

export interface SplitButtonItem {
  id: string
  label: string
  /** Optional leading icon of the menu row. */
  icon?: IconSlot
  /**
   * A row the menu shows but cannot select (guidelines.md): it stays visible,
   * focusable and announces its disabled state.
   */
  disabled?: boolean
}

export interface SplitButtonProps {
  /**
   * The leading action's label. OPTIONAL: omit it (keeping `icon`) for the
   * icon-only leading button (androidx LeadingButton); then pass
   * `actionAccessibilityLabel` so the action keeps a name.
   */
  label?: string
  /** The action's icon: a constructor (sized and coloured per variant) or an element (caller owns its size and colour). */
  icon?: SplitButtonIcon
  /** Accessible name of the leading action, overriding the label — the only name an icon-only action has. */
  actionAccessibilityLabel?: string
  /** Accessible name of the trailing toggle (default "More options") — it should say it reveals related choices. */
  menuAccessibilityLabel?: string
  /** The attached menu's entries, in order (the default list; ignored when `panel` is given). */
  items?: SplitButtonItem[]
  /** Called when the leading action is pressed. */
  onAction?: () => void
  /** Called with a menu item's id when it is selected (the menu closes). */
  onChange?: (id: string) => void
  /** "filled" (default), "tonal", "elevated" or "outlined" (the md.comp.button.* sets). */
  variant?: SplitButtonVariant
  /**
   * "xs" (32), "sm" (40, default), "md" (56), "lg" (96), "xl" (136) high
   * — the hub's five size sets. guidelines.md Usage lists Small as the default.
   */
  size?: SplitButtonSize
  /** Disables both segments (the menu can no longer be opened). */
  disabled?: boolean
  /**
   * Which edge of the button the attached menu hangs from: "bottom" (default) or
   * "top". Anchored to the TRAILING button (guidelines); Menu repositions it to a
   * side with room when cut off.
   */
  menuAlign?: MenuAlign
  /**
   * A customized panel (guidelines: it "can be customized to open other
   * components like cards") inside the same anchored Menu surface. The callback's
   * `close` dismisses through the menu; the caller owns the panel's INITIAL
   * FOCUS, and a `group` role keeps AT from expecting menuitems.
   */
  panel?: (close: () => void) => JSX.Element
  /** Layout-only classes for the caller (visual overrides go through `style`). */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  /** Test id: `<testID>-action`, `-menu`, `-panel`, `-item-<id>`. */
  testID?: string
}
