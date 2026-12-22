/**
 * One Switch glyph layer: the resident on-handle check or off-handle close, faded by its own spring.
 *
 * References:
 * - .agents/skills/material-design/references/components/switch/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Switch.kt,tokens/SwitchTokens.kt}
 */

import type { SwitchModel } from './model'
import { View } from 'nsh'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { switchGlyphFrame } from './layout'

/** The check (configurations 2 and 3) or the close (configuration 3 only), decorative. */
export function SwitchGlyph(props: { model: SwitchModel, layer: 'on' | 'off' }) {
  const m = props.model
  const on = () => props.layer === 'on'
  return (
    <View
      testID={m.props.testID
        ? `${m.props.testID}-icon-${props.layer}`
        : undefined}
      accessibilityElementsHidden
      style={switchGlyphFrame(on()
        ? m.onIconOpacity
        : m.offIconOpacity)}
    >
      <InternalGlyph
        name={on()
          ? 'check'
          : 'close'}
        size={on()
          ? m.onIconSize()
          : m.offIconSize()}
        color={m.colors().icon}
      />
    </View>
  )
}
