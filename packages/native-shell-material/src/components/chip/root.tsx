/**
 * The chip's interactive root: the press host, its a11y surface and state styles, the hit box or
 * frame that carries them, and the composition of the face, ink, ring and content layers.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Chip.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/ChipsTokens.kt
 */

import type { RippleApi } from '../../foundation/ripple'
import type { ChipModel } from './model'

import { platform, View } from 'nsh'
import { hitSlopForTarget } from '../../foundation/style'
import { ChipContent } from './content'
import { ChipWebFace } from './face'
import { createChipPress } from './gesture'
import { chipEdgePadding, chipHitBox, PADDING_BETWEEN } from './layout'
import { ChipFocusRing } from './ring'

/** Android takes its pressed feedback from the native ripple; the ported ink renders elsewhere. */
const IS_ANDROID = platform.os === 'android'
/** Web hit-tests the border box; `hitSlop` never grows `elementFromPoint`. */
const IS_WEB = platform.os === 'web'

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
      hitSlop={IS_WEB
        ? undefined
        : hitSlopForTarget(m.container().height, m.container().height)}
      {...createChipPress(m, ripple)}
      onLayout={IS_WEB
        ? undefined
        : ripple.touchProps.onLayout}
      android={
        m.rootPress()
          ? {
              ripple: {
                // The set's pressed row at its own pressed alpha (the filter set's row is the swapped one).
                color: m.pressedInk(),
                foreground: true,
              },
            }
          : undefined
      }
      class={m.props.class}
      style={IS_WEB
        ? chipHitBox({
            height: m.container().height,
            outset: m.outset(),
            paddingLeft: padding().left,
            paddingRight: padding().right,
          })
        : [
            {
              height: m.container().height,
              paddingLeft: padding().left,
              paddingRight: padding().right,
              borderRadius: m.shape().radius,
              borderWidth: m.colors().outline
                ? m.colors().outlineWidth
                : 0,
              borderColor: m.colors().outline ?? undefined,
              backgroundColor: m.colors().container ?? undefined,
              boxShadow: m.colors().elevation.boxShadow ?? undefined,
              flexDirection: 'row' as const,
              alignItems: 'center' as const,
              columnGap: PADDING_BETWEEN,
              alignSelf: 'flex-start' as const,
              ...m.shapeMotion(),
              // Clips the non-Android ink to the chip's rounded frame.
              overflow: 'hidden' as const,
            },
            m.props.style,
          ]}
      hoverStyle={IS_WEB
        ? undefined
        : {
            // `colors()` resolves the hover interaction here (its own opacity and elevation row).
            backgroundColor: m.layerBackground(m.colors().stateLayerOpacity),
            boxShadow: m.colors().hoverElevation.boxShadow ?? undefined,
          }}
      focusStyle={IS_WEB
        ? undefined
        : {
            // Focus wins over hover, so `colors()` resolves the focus rows here.
            backgroundColor: m.layerBackground(m.colors().stateLayerOpacity),
            boxShadow: m.colors().focusElevation.boxShadow ?? undefined,
          }}
      // The ring is the KEYBOARD cue (the focus layer above stays on `focus:`); on the web the root is
      // the hit box, so the visual face below paints it from the row's `focused` signal.
      focusVisibleStyle={IS_WEB
        ? undefined
        : m.focusRing()}
      disabledStyle={m.elevated()
        ? { boxShadow: 'none' }
        : {}}
    >
      {IS_WEB
        ? (
            <>
              <ChipWebFace model={m} ripple={ripple} />
              {m.focused() && !m.props.disabled
                ? (
                    <ChipFocusRing model={m} />
                  )
                : null}
            </>
          )
        : (
      /* The pressed ink (non-Android), clipped by this view's own rounded frame. */
            IS_ANDROID || !m.rootPress()
              ? null
              : ripple.ink(m.pressedInk())
          )}
      <ChipContent model={m} />
    </View>
  )
}
