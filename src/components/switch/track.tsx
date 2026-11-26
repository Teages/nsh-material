/**
 * The Switch's painted track: the 52×32 pill (border, fill, corner), the clipped non-Android ink and
 * the handle slot inside it.
 *
 * References:
 * - .agents/skills/material-design/references/components/switch/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Switch.kt,tokens/SwitchTokens.kt}
 */

import type { SwitchModel } from './model'
import { platform, View } from 'nsh'
import { SwitchHandle } from './handle'
import { switchFaceFrame, switchInkFrame, switchTrackChrome } from './layout'

/** Android's pressed feedback is the native ripple; other platforms render the ink. */
const IS_ANDROID = platform.os === 'android'

/** The track face, its ink and the handle. */
export function SwitchTrack(props: { model: SwitchModel }) {
  const m = props.model
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={m.outset() > 0
        ? m.ripple.touchProps.onLayout
        : undefined}
      style={switchFaceFrame({
        width: m.trackWidth(),
        height: m.trackHeight(),
        outset: m.outset(),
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
      {IS_ANDROID
        ? null
        : (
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
          )}
      <SwitchHandle model={m} />
    </View>
  )
}
