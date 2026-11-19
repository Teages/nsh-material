/**
 * One Segmented Button segment: the press host with its connected corner mask, its divider, its
 * ripple and the state layers, wrapping `./segment-content`'s slots.
 *
 * References:
 * - .agents/skills/material-design/references/components/segmented-buttons/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/SegmentedButton.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   OutlinedSegmentedButtonTokens.kt
 */

import type { Bounds } from 'nsh'

import type { SegmentedButtonColors } from './data'
import type { SegmentedButtonModel } from './model'
import type { SegmentedButtonInteraction, SegmentedButtonLayer, SegmentedButtonOption } from './types'

import { platform, signal, View } from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { springTransition, stateLayerBackground, withAlpha } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, springFrom } from '../../foundation/token/read'
import { SEGMENT_MIN_WIDTH } from './geometry'
import { segmentCornerRadii } from './layout'
import { SegmentedButtonSegmentContent } from './segment-content'

/** Android draws the native ripple; other platforms render the ink. */
const IS_ANDROID = platform.os === 'android'

/** One segment of the group: its press host, its state layers and its content row. */
export function SegmentedButtonSegment(props: {
  model: SegmentedButtonModel
  /** This row's option (the `Each` accessor, so every read follows the row). */
  option: () => SegmentedButtonOption
  /** This row's index among the group's segments (the `Each` accessor). */
  index: () => number
}) {
  const m = props.model
  const md = useMaterialTheme()
  const option = props.option
  const at = props.index()
  const ripple = createRipple()
  const hovered = signal(false)
  const pressed = signal(false)
  const rovingItem = m.itemProps(at)

  const disabled = () => option().disabled === true
  const selected = () => m.isSelected(option().id)
  /**
   * Keyboard focus only while this row is the stop (the web host can leave
   * a layer behind when it blurs a stop without a focus event).
   */
  const showFocus = () =>
    !disabled() && m.keyFocus() === at && m.isStop(at)
  const interaction = (): SegmentedButtonInteraction =>
    disabled()
      ? 'rest'
      : pressed()
        ? 'pressed'
        : showFocus()
          ? 'focus'
          : hovered()
            ? 'hover'
            : 'rest'
  const colors = (): SegmentedButtonColors =>
    m.colors({
      selected: selected(),
      disabled: disabled(),
      interaction: interaction(),
    })
  /** The flat state-layer composite: pre-blended into a selected container, semi-transparent over a transparent one. */
  const layered = (layer: SegmentedButtonLayer): string =>
    stateLayerBackground(colors().container, layer.color, layer.opacity)

  return (
    <View
      ref={rovingItem.ref}
      // ARIA by selection mode: radio in a radiogroup, checkbox in a group.
      role={m.props.multiple
        ? 'checkbox'
        : 'radio'}
      // One Tab stop for the whole group: only the roving item is
      // focusable.
      focusable={m.isStop(at)}
      accessibilityLabel={option().accessibilityLabel ?? option().label}
      disabled={disabled()}
      accessibilityState={{
        checked: selected(),
      }}
      testID={m.props.testID
        ? `${m.props.testID}-${option().id}`
        : option().id}
      hitSlop={m.hitSlop()}
      onPress={() => {
        if (disabled())
          return
        m.pressOption(option().id)
      }}
      onTouchStart={(e) => {
        if (!disabled())
          ripple.touchProps.onTouchStart(e)
      }}
      onMouseEnter={() => {
        if (!disabled())
          hovered.set(true)
      }}
      onMouseLeave={() => {
        hovered.set(false)
      }}
      onFocus={() => {
        rovingItem.onFocus()
        if (!disabled())
          m.keyFocus.set(at)
      }}
      onBlur={() => {
        if (m.keyFocus() === at)
          m.keyFocus.set(-1)
        rovingItem.onBlur()
      }}
      onPressDown={(e) => {
        if (disabled())
          return
        pressed.set(true)
        ripple.touchProps.onPressDown(e)
      }}
      onPressUp={() => {
        pressed.set(false)
        ripple.touchProps.onPressUp()
      }}
      onLayout={(e: { bounds: Bounds }) => {
        ripple.touchProps.onLayout(e)
        m.recordFrame(at, {
          x: e.bounds.origin.x,
          width: e.bounds.size.width,
        })
      }}
      android={{
        ripple: {
          color: withAlpha(colors().pressed.color, colors().pressed.opacity),
          foreground: true,
        },
      }}
      style={[
        {
          height: m.metrics().innerHeight,
          width: m.segmentWidth(),
          minWidth: SEGMENT_MIN_WIDTH,
          flexShrink: 0,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: showFocus()
            ? layered(colors().focus)
            : colors().container ?? undefined,
          transitionProperty: 'backgroundColor',
          ...springTransition(springFrom(md, 'fastEffects'), bezierFrom(md, 'standard')),
          // Clips this segment's ink; the group's clip finishes the pill.
          overflow: 'hidden',
          ...segmentCornerRadii(at, m.count(), m.metrics().innerRadius),
        },
      ]}
      hoverStyle={{
        backgroundColor: layered(colors().hover),
      }}
    >
      {/* The pressed ink (non-Android), clipped by this segment's own frame. */}
      {IS_ANDROID
        ? null
        : ripple.ink(colors().pressed.color)}
      {at > 0
        ? (
            <View
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                bottom: 0,
                width: m.metrics().outlineWidth,
                backgroundColor: colors().outline,
                pointerEvents: 'none',
              }}
            />
          )
        : null}
      <SegmentedButtonSegmentContent
        model={m}
        option={option}
        index={props.index}
        colors={colors}
      />
    </View>
  )
}
