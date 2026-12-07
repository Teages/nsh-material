/**
 * The Switch's painted track: the 52×32 pill (border, fill, corner), the clipped pressed ink and the
 * handle slot inside it.
 *
 * References:
 * - .agents/skills/material-design/references/components/switch/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Switch.kt,tokens/SwitchTokens.kt}
 */

import type { SwitchModel } from './model'
import { View } from 'nsh'
import { SwitchHandle } from './handle'
import { switchFaceFrame, switchInkFrame, switchTrackChrome } from './layout'

/** The track face, its ink and the handle. */
export function SwitchTrack(props: { model: SwitchModel }) {
  const m = props.model
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={switchFaceFrame({
        width: m.trackWidth(),
        height: m.trackHeight(),
        chrome: switchTrackChrome({
          radius: m.trackRadius(),
          outlineWidth: m.outlineWidth(),
          outline: m.colors().trackOutline,
          fill: m.colors().track,
          transition: m.spatialTransition(),
        }),
      })}
    >
      {/* NOTE: the pressed ink is clipped by this absolute layer, not by the
        root — the 40dp hover/focus halo must extend past the track (androidx's
        unbounded thumb ripple), and nsh clips children only through the style's
        overflow switch (a border radius does not clip by itself). */}
      <View
        testID={m.props.testID
          ? `${m.props.testID}-ink`
          : undefined}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={switchInkFrame({
          outlineWidth: m.outlineWidth(),
          radius: m.trackRadius(),
        })}
      >
        {m.ripple.ink(m.inkLayer())}
      </View>
      <SwitchHandle model={m} />
    </View>
  )
}
