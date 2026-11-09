/**
 * MD3 Divider: a 1dp outline-variant rule, horizontal or vertical, with the
 * hub's inset modes.
 *
 * References:
 * - .agents/skills/material-design/references/components/divider/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Divider.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/DividerTokens.kt
 */

import type { Bounds, ViewStyle } from 'nsh'
import type { DividerTokenContract } from './tokens'

import { View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'

import { DIVIDER_TOKENS } from './tokens'

export * from './tokens'

export type DividerInset = 'none' | 'start' | 'end' | 'both'

export type DividerOrientation = 'horizontal' | 'vertical'

export interface DividerProps {
  /**
   * Which sides inset the rule (default "none", full width): "start" =
   * the hub's inset (16 left / 0 right), "both" = hub middle-inset
   * (16/16), "end" = the mirror (0/16). Horizontal-rule geometry —
   * ignored while `orientation` is "vertical" (androidx's
   * VerticalDivider has no inset parameter; the hub margins are
   * left/right).
   */
  inset?: DividerInset
  /**
   * "horizontal" (default — the full rule set above) or "vertical":
   * the same two tokens drawn as a fixed-width rule that stretches with
   * the parent row (androidx VerticalDivider; hub overview "Ability to
   * have vertical dividers").
   */
  orientation?: DividerOrientation
  /**
   * Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles).
   */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  /**
   * Reports the rule's real frame (geometry evidence for embedding
   * components; the thickness override is observable through it).
   */
  onLayout?: (e: { bounds: Bounds }) => void
  testID?: string
}

/** The hub's inset margin (left for "inset", both sides for "middle-inset"). */
const INSET = 16

/**
 * The inset margins for an inset mode: "start" = (16, 0), "end" = (0, 16)
 * mirror, "both" = (16, 16) middle-inset, otherwise (0, 0). Pure data (no
 * theme reads) — safe to call from tests.
 */
export function dividerInsetMargins(inset: DividerInset | undefined): {
  marginLeft: number
  marginRight: number
} {
  switch (inset) {
    case 'start':
      return { marginLeft: INSET, marginRight: 0 }
    case 'end':
      return { marginLeft: 0, marginRight: INSET }
    case 'both':
      return { marginLeft: INSET, marginRight: INSET }
    default:
      return { marginLeft: 0, marginRight: 0 }
  }
}

/**
 * The thickness-axis layout of one orientation: horizontal = fixed height
 * (the hub's `md.comp.divider.thickness`; the stretch is the width — the
 * hub's "Divider full-width 100%"), vertical = fixed width + alignSelf
 * "stretch" (androidx VerticalDivider: `fillMaxHeight().width(thickness)` on
 * the same DividerTokens). `thickness` is the resolved token the component
 * passes (`tokens.thickness()`), so a theme override of the thickness flows
 * into both orientations. Pure data — safe to call from tests.
 */
export function dividerOrientationStyle(
  orientation: DividerOrientation | undefined,
  thickness: number,
): ViewStyle {
  return orientation === 'vertical'
    ? { width: thickness, alignSelf: 'stretch' }
    : { height: thickness }
}

/**
 * A thin 1dp outline-variant rule that groups content in lists and
 * layouts, horizontal (default) or vertical. Decorative — the hub's
 * accessibility page ("Dividers are decorative elements, which have no
 * contrast minimums.") — so the rule adds no role, label or focus and
 * nothing announces it; the caller composes it into lists/cards (the list
 * family's own divider rows are separate). No interaction states.
 */
export function Divider(props: DividerProps) {
  /**
   * The Divider's own component token (md.comp.divider.color), bound to the
   * nearest theme; the defaults live in the definition, so an unregistered
   * divider still renders.
   */
  const tokens = useCompTokens<DividerTokenContract>('divider', DIVIDER_TOKENS)
  // The hub's inset margins are horizontal-rule geometry (left/right);
  // androidx's VerticalDivider takes no insets — vertical zeroes them.
  const vertical = props.orientation === 'vertical'
  const margins = vertical
    ? { marginLeft: 0, marginRight: 0 }
    : dividerInsetMargins(props.inset)
  const full = margins.marginLeft === 0 && margins.marginRight === 0
  return (
    <View
      testID={props.testID}
      onLayout={props.onLayout}
      class={props.class}
      style={[
        {
          ...dividerOrientationStyle(props.orientation, tokens.thickness()),
          flexShrink: 0,
          backgroundColor: tokens.color(),
          marginLeft: margins.marginLeft,
          marginRight: margins.marginRight,
          // Horizontal full-width mode keeps the legacy w-full (a fixed
          // 100% width would overflow past inset margins, so inset modes
          // let the margins carve the rule out of the stretched width);
          // vertical stretches through alignSelf instead — its width IS
          // the thickness.
          ...(vertical || !full
            ? {}
            : { width: '100%' }),
        },
        props.style,
      ]}
    />
  )
}
