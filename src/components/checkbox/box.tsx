/**
 * The Checkbox's 18dp box: the per-state fill and outline, the resident mark, and the plain-layout
 * indeterminate dash. Both layouts mount it.
 *
 * References:
 * - .agents/skills/material-design/references/components/checkbox/{specs,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Checkbox.kt,ListItem.kt,
 *   InteractiveComponentSize.kt,tokens/CheckboxTokens.kt}
 */

import type { CheckboxModel } from './model'
import { View } from 'nsh'
import { checkboxBoxFrame, checkboxDashFrame } from './layout'
import { CheckboxMark } from './mark'

/** The 18dp box and its resident check/dash layers, shared by both layouts. */
export function CheckboxBox(props: { model: CheckboxModel }) {
  const m = props.model
  return (
    <View
      style={[
        checkboxBoxFrame({
          size: m.boxSize(),
          shape: m.boxShape(),
          outlineWidth: m.colors().outlineWidth,
          outline: m.colors().outline,
          fill: m.colors().box,
          transition: m.boxTransition(),
        }),
        m.pop.style,
      ]}
    >
      <CheckboxMark model={m} />
      <If when={m.props.checked === 'mixed' && !m.props.roundedStrokes}>
        {/* The indeterminate bar; under rounded strokes the Canvas draws it round-ended. */}
        <View style={checkboxDashFrame(m.markColor())} />
      </If>
    </View>
  )
}
