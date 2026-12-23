/**
 * The chip's interactive root: the press host, its a11y surface (the radio / checkbox / button
 * role and its state) and state styles, the clipped content layer inside it, and the composition of
 * the ink, ring and content layers.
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
import { chipContainerFrame, chipEdgePadding, chipInkFace, MIN_TWO_ACTION_WIDTH } from './layout'

export function ChipRoot(props: { model: ChipModel, ripple: RippleApi }) {
  const m = props.model
  const ripple = props.ripple

  const padding = () => chipEdgePadding({
    avatar: m.inputAvatar() !== undefined,
    leading: m.hasLeading(),
    trailing: m.hasTrailing(),
    twoActions: m.twoActions(),
    iconSize: m.iconSize(),
    gap: m.elementGap(),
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
      // chips/accessibility.md §Labeling elements: a selectable chip is a checkbox — a RADIO in a
      // single-select set — and any other pressable chip a button.
      role={m.selectableRole()
        ? m.selectionRole()
        : m.rootPress()
          ? 'button'
          : undefined}
      disabled={m.props.disabled}
      accessibilityLabel={m.rootLabel()}
      accessibilityState={m.selectableRole()
        ? {
            checked: m.selected(),
            disabled: m.props.disabled,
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
            // FIXME(nsh): colors() reads the chip's focus signal on any focus, painting
            // focus outline colour, elevated focus shadow, and label/icon tokens on
            // pointer focus too. Needs a JS focus-visible flag/event from nsh
            // (group-focus-visible/ cannot tint Canvas/Image icons or override reactive
            // inline token styles).
            shadow: m.colors().elevation.boxShadow ?? undefined,
            paddingLeft: padding().left,
            paddingRight: padding().right,
            minWidth: m.twoActions()
              ? MIN_TWO_ACTION_WIDTH
              : undefined,
            gap: m.elementGap(),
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
