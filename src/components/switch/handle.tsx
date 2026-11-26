/**
 * The Switch's handle slot: the constant box the slide translates, the handle circle it scales, the
 * hover/focus circle and the two resident glyph layers.
 *
 * References:
 * - .agents/skills/material-design/references/components/switch/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Switch.kt,tokens/SwitchTokens.kt}
 */

import type { SwitchModel } from './model'
import { View } from 'nsh'
import { SwitchGlyph } from './glyph'
import { switchHandleCircleFrame, switchHandleSlotFrame } from './layout'
import { SwitchStateLayer } from './state-layer'

/** The handle box, its circle and the layers that ride it. */
export function SwitchHandle(props: { model: SwitchModel }) {
  const m = props.model
  return (
    <View
      accessibilityElementsHidden
      style={switchHandleSlotFrame({
        inset: m.handleInset(),
        size: m.restSize(),
        x: m.x,
      })}
    >
      {/* The 40dp hover/focus circle, riding the slot's translateX. Decorative;
        the root does not clip, so only a clipping ancestor can bound it. */}
      <If when={m.stateLayerVisible()}>
        <SwitchStateLayer model={m} />
      </If>
      {/* The handle circle: the center-origin scale spreads every diameter
        about the slot's center (16/24, 24, 28 pressed). */}
      <View
        style={switchHandleCircleFrame({
          radius: m.handleRadius(),
          color: m.colors().handle,
          scale: m.handleScale,
          transition: m.spatialTransition(),
        })}
      />
      {/* Resident absolute layers, centered in the slot so the scale never
        resizes the glyph; the CHECK layer exists in configurations 2 and 3,
        the CLOSE layer only in 3. Decorative (hidden from a11y). */}
      <If when={m.showOnIcon()}>
        <SwitchGlyph layer="on" model={m} />
      </If>
      <If when={m.showOffIcon()}>
        <SwitchGlyph layer="off" model={m} />
      </If>
    </View>
  )
}
