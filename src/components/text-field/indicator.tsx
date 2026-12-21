/**
 * TextField's filled active-indicator layer: the bottom underline that thickens on focus. The
 * `appearance: "baseline"` filled field's layer only — the Expressive field has no indicator.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/TextField.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/FilledTextFieldTokens.kt
 */

import type { TextFieldModel } from './model'

import { View } from 'nsh'
import { noTransitionWhenReduced } from '../../foundation/motion'

export function TextFieldIndicator(props: { model: TextFieldModel }) {
  const m = props.model
  // The filled active indicator: 1dp idle/hover, 2dp focused; error recolours WITHOUT
  // thickening (androidx rule). Bottom-anchored, so a height change moves no layout.
  return (
    <View
      testID={m.props.testID != null
        ? `${m.props.testID}-indicator`
        : undefined}
      style={{
        pointerEvents: 'none',
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: m.colors().indicatorHeight,
        backgroundColor: m.colors().indicator ?? undefined,
        // TODO(nsh): the focused underline thickens, and `transitionProperty` has
        // no layout group — naming `height` made the whole value invalid (the
        // colour with it), so the thickness snaps. Remove when nsh transitions
        // layout sizes.
        transitionProperty: 'backgroundColor',
        ...m.transition(),
        // The active-indicator underline thickens — spatial.
        ...noTransitionWhenReduced(),
      }}
    />
  )
}
