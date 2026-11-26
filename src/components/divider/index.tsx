/**
 * MD3 Divider: a 1dp outline-variant rule, horizontal or vertical, with the hub's inset modes.
 *
 * References:
 * - .agents/skills/material-design/references/components/divider/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Divider.kt,tokens/DividerTokens.kt}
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
  /** Which sides inset the rule (default "none"): "start" 16/0, "both" 16/16, "end" 0/16. */
  inset?: DividerInset
  orientation?: DividerOrientation
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  onLayout?: (e: { bounds: Bounds }) => void
  testID?: string
}

const INSET = 16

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

export function dividerOrientationStyle(
  orientation: DividerOrientation | undefined,
  thickness: number,
): ViewStyle {
  return orientation === 'vertical'
    ? { width: thickness, alignSelf: 'stretch' }
    : { height: thickness }
}

/** A 1dp outline-variant rule; decorative (the hub's accessibility page: no contrast minimums). */
export function Divider(props: DividerProps) {
  const tokens = useCompTokens<DividerTokenContract>('divider', DIVIDER_TOKENS)
  // androidx's VerticalDivider takes no insets; the hub's margins are horizontal-only.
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
          // A fixed 100% width would overflow past the inset margins.
          ...(vertical || !full
            ? {}
            : { width: '100%' }),
        },
        props.style,
      ]}
    />
  )
}
