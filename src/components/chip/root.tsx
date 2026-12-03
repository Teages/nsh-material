/**
 * The chip's interactive root: the press host, its a11y surface and state styles, the clipped
 * content layer inside it, and the composition of the ink, ring and content layers.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { RippleApi } from '../../foundation/ripple'
import type { ChipModel } from './model'

import { platform, View } from 'nsh'
import { hitSlopForTarget } from '../../foundation/style'
import { ChipContent } from './content'
import { createChipPress } from './gesture'
import { chipContainerFrame, chipEdgePadding, chipInkFace } from './layout'

/** Android takes its pressed feedback from the native ripple; the ported ink renders elsewhere. */
const IS_ANDROID = platform.os === 'android'

export function ChipRoot(props: { model: ChipModel, ripple: RippleApi }) {
  const m = props.model
  const ripple = props.ripple

  const padding = () => chipEdgePadding({
    avatar: m.inputAvatar() !== undefined,
    leading: m.hasLeading(),
    trailing: m.hasTrailing(),
    twoActions: m.twoActions(),
    iconSize: m.iconSize(),
  })

  return (
    <View
      testID={m.props.testID}
      // Spread, never `ref={props.ref}`: the compiler writes a ref value back into the read-only props proxy.
      {...(m.props.ref
        ? { ref: m.props.ref }
        : {})}
      // The native default when omitted: a pressable body is a Tab stop.
      focusable={m.props.focusable}
      role={m.selectableRole()
        ? 'checkbox'
        : m.rootPress()
          ? 'button'
          : undefined}
      disabled={m.props.disabled}
      accessibilityLabel={m.rootLabel()}
      accessibilityState={m.selectableRole()
        ? {
            checked: m.selected(),
          }
        : undefined}
      onPress={m.props.disabled
        ? undefined
        : m.rootPress()}
      hitSlop={hitSlopForTarget(m.container().height, m.container().height)}
      {...createChipPress(m, ripple)}
      onLayout={ripple.touchProps.onLayout}
      android={m.rootPress()
        ? ripple.android(m.inkLayer())
        : undefined}
      class={m.props.class}
      style={[
        {
          ...chipContainerFrame({
            height: m.container().height,
            radius: m.shape().radius,
            outlineWidth: m.colors().outlineWidth,
            outlineColor: m.colors().outline ?? undefined,
            container: m.colors().container ?? undefined,
            shadow: m.colors().elevation.boxShadow ?? undefined,
            paddingLeft: padding().left,
            paddingRight: padding().right,
          }),
          ...m.shapeMotion(),
        },
        m.props.style,
      ]}
      hoverStyle={{
        // `colors()` resolves the hover interaction here (its own opacity and elevation row).
        backgroundColor: m.layerBackground(m.colors().stateLayerOpacity),
        boxShadow: m.colors().hoverElevation.boxShadow ?? undefined,
      }}
      focusStyle={{
        // Focus wins over hover, so `colors()` resolves the focus rows here.
        backgroundColor: m.layerBackground(m.colors().stateLayerOpacity),
        boxShadow: m.colors().focusElevation.boxShadow ?? undefined,
      }}
      // The KEYBOARD cue (`focus-visible:`), so the resting/hover faces never ring.
      focusVisibleStyle={m.focusRing()}
      disabledStyle={m.elevated()
        ? { boxShadow: 'none' }
        : {}}
    >
      {/* The pressed ink (non-Android) draws in this overlay, clipped to the chip's rounded
          frame; the content below stays a direct child, so the host's box is the drawn chip. */}
      <View
        testID={m.props.testID != null
          ? `${m.props.testID}-face`
          : undefined}
        style={[
          chipInkFace(m.shape().radius),
          m.shapeMotion(),
        ]}
      >
        {IS_ANDROID || !m.rootPress()
          ? null
          : ripple.ink(m.inkLayer())}
      </View>
      <ChipContent model={m} />
    </View>
  )
}
