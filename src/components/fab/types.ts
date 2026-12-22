/**
 * The FAB family's public surface types: the props of `Fab` and `AnimatedFab`, their
 * variant/size unions and the icon slot.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-design/references/components/extended-fab/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButton.kt
 */

import type { IconSlot } from '../../foundation/icon-slot'
import type { FabSizeToken, FabVariantToken } from './tokens-contracts'

export type FabVariant = FabVariantToken
export type FabSize = FabSizeToken
/** An icon slot: an element rendered as it is, or a constructor the FAB mounts with its reactive size and colour. */
export type FabIcon = IconSlot

export interface FabProps {
  /**
   * Container emphasis. The legacy names keep their tonal-container meaning —
   * "primary" (default), "secondary", "tertiary" are the `-container` sets,
   * "surface" the baseline style; the additive "primaryTone" / "secondaryTone" /
   * "tertiaryTone" select the plain tone sets.
   */
  variant?: FabVariant
  /**
   * The hub size: icon-only "small" (40), "regular" (56, default), "medium" (80)
   * or "large" (96); with a label, "small" (56), "medium" (80) or "large" (96).
   * "extended" is the deprecated 56dp labeled alias.
   */
  size?: FabSize
  /** The icon: a constructor (sized and coloured here) or an element. Optional on a labeled form. */
  icon?: FabIcon
  /** Label text; its presence renders the extended (labeled) form. */
  label?: string
  /**
   * CONTROLLED (androidx's ExtendedFloatingActionButton boolean): true shows
   * icon + label, false collapses to a square of the same extended height (not
   * the 40dp small FAB). Undefined = static, labeled iff `label` is set.
   */
  expanded?: boolean
  /** What screen readers read. Icon-only FABs draw no text, so callers should always label them. */
  accessibilityLabel?: string
  /** Ignores presses and applies the disabled treatment (md.sys.state defaults). */
  disabled?: boolean
  onPress?: () => void
  /** Layout-only classes; visual overrides go through `style`. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  /** Test id: the press host, `<testID>-face` (the clipped layer the ink fills) and `-tooltip`. */
  testID?: string
}

export type AnimatedFabShape = 'circle' | 'cookie'

export interface AnimatedFabProps {
  /** Container emphasis — the same colorways as [[Fab]]. */
  variant?: FabVariant
  /**
   * CONTROLLED silhouette: "circle" (default) or "cookie", flipped on the
   * default spatial spring.
   */
  shape?: AnimatedFabShape
  /** The icon: a constructor (sized and coloured per the regular form's tokens) or an element. */
  icon: FabIcon
  /** What screen readers read (the canvas draws no text). */
  accessibilityLabel?: string
  /** Ignores presses and draws the md.sys.state disabled treatment (12% / 38%). */
  disabled?: boolean
  onPress?: () => void
  /** Layout-only classes; visual overrides go through `style`. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}
