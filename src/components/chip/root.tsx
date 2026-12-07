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

import { View } from 'nsh'
import { hitSlopForTarget } from '../../foundation/style'
import { ChipContent } from './content'
import { createChipPress } from './gesture'
import { chipContainerFrame, chipEdgePadding, chipInkFace } from './layout'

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
      onPress={m.props.disabled || m.rootPress() === undefined
        ? undefined
        : ripple.wrapOnPress((e) => {
            const handler = m.rootPress()
            handler?.(e)
          })}
      hitSlop={hitSlopForTarget(m.container().height, m.container().height)}
      {...createChipPress(m, ripple)}
      onLayout={ripple.touchProps.onLayout}
      class={m.props.class}
      style={[
        {
          ...chipContainerFrame({
            height: m.container().height,
            radius: m.shape().radius,
            outlineWidth: m.colors().outlineWidth,
            outlineColor: m.colors().outline ?? undefined,
            container: m.colors().container ?? undefined,
            // FIXME(nsh): `colors()` resolves its rows from the chip's own signals, so a
            // press that focuses it still paints the focus outline colour and, for an
            // elevated chip, the focus elevation here, and swaps the label and icon to
            // their focus rows. The keyboard-only gate needs a focus-visible signal for
            // these rows (a host's `focusVisibleStyle` cannot colour its children).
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
      // The focus layer, the focus elevation and the ring all follow
      // `focus-visible:`: the focus a press leaves behind draws none of them.
      focusVisibleStyle={{
        // Focus wins over hover, so `colors()` resolves the focus rows here.
        backgroundColor: m.layerBackground(m.colors().stateLayerOpacity),
        boxShadow: m.colors().focusElevation.boxShadow ?? undefined,
        ...m.focusRing(),
      }}
      disabledStyle={m.elevated()
        ? { boxShadow: 'none' }
        : {}}
    >
      {/* The pressed ink draws in this overlay, clipped to the chip's rounded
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
        {m.rootPress()
          ? ripple.ink(m.inkLayer())
          : null}
      </View>
      <ChipContent model={m} />
    </View>
  )
}
