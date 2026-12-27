/**
 * One Button Group segment: the press host with its chrome, its connected or standard corner mask
 * and the ripple, wrapping `./segment-content`'s slots.
 *
 * References:
 * - .agents/skills/material-design/references/components/button-groups/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-design/references/components/segmented-buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/ButtonGroup.kt
 */

import type { Bounds, ViewStyle } from 'nsh'
import type { ButtonGroupModel } from './model'
import type { ButtonGroupOption } from './types'
import { signal, View } from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { stateLayerBackground } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, stateLayerOpacityFrom } from '../../foundation/token/read'
import { axisSlop, buttonGroupChrome, buttonGroupContentRow, buttonGroupFace, buttonGroupInkClip, buttonGroupPressSize, buttonGroupStretchedRow } from './chrome'
import { segmentGrow, segmentPosition } from './geometry'
import { buttonGroupFocusRing, buttonGroupSegmentMask } from './layout'
import { ButtonGroupSegmentContent } from './segment-content'
import { ButtonGroupWeightShell } from './weight-shell'

/** One segment of the group: the action's chrome, content and press feedback. */
export function ButtonGroupSegment(props: {
  model: ButtonGroupModel
  /** This row's option (the `Each` accessor, so every read follows the row). */
  option: () => ButtonGroupOption
  /** This row's index among the group's items (the `Each` accessor). */
  index: () => number
}) {
  const m = props.model
  const md = useMaterialTheme()
  const option = props.option
  const index = props.index
  const ripple = createRipple()
  const rovingItem = m.itemProps(index())
  const pressed = signal(false)

  const disabled = () => option().disabled === true
  const selected = () => m.isSelected(option().id)
  const colors = () => m.colors({
    selected: selected(),
    disabled: disabled(),
  })
  /** The press feedback's one layer: the segment paints at the sys pressed rate. */
  const inkLayer = () => ({
    color: colors().stateLayer,
    opacity: stateLayerOpacityFrom(md, 'pressed'),
  })
  /** The flat state layer: transparent over an unselected container, pre-blended into a selected fill. */
  const layered = (alpha: number): string =>
    stateLayerBackground(colors().container, colors().stateLayer, alpha)
  /** This segment's corner mask; `held` takes the pressed inner-corner row. */
  const mask = (held: boolean): ViewStyle => buttonGroupSegmentMask({
    standard: m.isStandard(),
    shape: m.shape(),
    selected: selected(),
    pressed: held,
    position: segmentPosition(index(), m.groupItems()),
    vertical: m.vertical(),
    rows: m.connectedRows(),
    squareRadius: cornerRadiusFrom(md, m.s().squareCorner, m.s().height),
    height: m.s().height,
  })
  /** Whether this segment is the held one (its pressed corner mask). */
  const held = () => pressed()
  /** The stretched row's segments fill their weight shell; a hug group's size comes from the press model. */
  const width = (): ViewStyle['width'] => m.shells()
    ? '100%'
    : undefined

  // The press host (visual segment), wrapped in the weight shell in
  // shell modes; the testID stays here either way. NOTE: it reports
  // `pressed` — aria-pressed on the button role (nsh's toggle-button
  // mapping); `checked` is not a button-role state.
  const segment = (
    <View
      ref={node => rovingItem.ref(node)}
      role="button"
      disabled={disabled()}
      focusable={m.isStop(index())}
      accessibilityLabel={option().accessibilityLabel}
      accessibilityState={{
        pressed: selected(),
      }}
      testID={m.props.testID
        ? `${m.props.testID}-${option().id}`
        : option().id}
      hitSlop={axisSlop(m.s().height, m.vertical())}
      onFocus={() => rovingItem.onFocus()}
      onBlur={() => rovingItem.onBlur()}
      onPressDown={(e) => {
        // Disabled segments never take the expanded share.
        m.setPressed(disabled()
          ? null
          : option().id)
        pressed.set(!disabled())
        if (!disabled())
          ripple.touchProps.onPressDown(e)
      }}
      onTouchStart={(e) => {
        if (!disabled())
          ripple.touchProps.onTouchStart(e)
      }}
      onPressUp={() => {
        pressed.set(false)
        m.setPressed(null)
        if (!disabled())
          ripple.touchProps.onPressUp()
      }}
      onLayout={(e: { bounds: Bounds }) => {
        ripple.touchProps.onLayout(e)
        m.recordSize(index(), e.bounds)
      }}
      onPress={disabled()
        ? undefined
        : ripple.wrapOnPress(() => {
            pressed.set(false)
            m.setPressed(null)
            m.pressOption(option())
          })}
      style={[
        {
          // Shell modes fill the weight shell; a hug group's press replaces
          // its main-axis size.
          ...buttonGroupChrome({
            height: m.s().height,
            vertical: m.vertical(),
            shell: m.shells(),
            leadingSpace: m.s().leadingSpace,
            trailingSpace: m.s().trailingSpace,
            minSegmentWidth: m.s().minSegmentWidth,
            background: colors().container,
            outline: colors().outline,
            // TODO(nsh): a press swaps the segment's main-axis size, and
            // `transitionProperty` has no layout group — naming it made the
            // whole value invalid (the colour and radius with it). The press
            // animates through the group root's scoped layout animation
            // instead; remove when nsh transitions layout sizes.
            transitionProperty: 'backgroundColor, borderRadius',
            spring: m.s().pressSpring,
            standard: bezierFrom(md, 'standard'),
          }),
          width: width(),
          ...buttonGroupPressSize(m.vertical(), m.pressSizes()?.[index()]),
        },
        mask(false),
      ]}
      hoverStyle={{
        backgroundColor: layered(stateLayerOpacityFrom(md, 'hover')),
      }}
      // The focus layer and M3E's ring both follow `focus-visible:`; the ring wraps the
      // focused segment itself (the group container is no stop, accessibility.md).
      focusVisibleStyle={{
        backgroundColor: layered(stateLayerOpacityFrom(md, 'focus')),
        ...buttonGroupFocusRing(md),
      }}
      activeStyle={mask(true)}
    >
      {/* The pressed ink, clipped by this segment's own face. */}
      {ripple.ink(inkLayer(), buttonGroupInkClip({
        corners: mask(held()),
        spring: m.s().pressSpring,
        standard: bezierFrom(md, 'standard'),
      }))}
      <View style={buttonGroupFace({
        corners: mask(held()),
        spring: m.s().pressSpring,
        standard: bezierFrom(md, 'standard'),
      })}
      >
        <View
          style={buttonGroupContentRow({
            leadingSpace: m.s().leadingSpace,
            trailingSpace: m.s().trailingSpace,
            gap: m.s().iconLabelSpace,
            stretched: buttonGroupStretchedRow(m.shells(), m.vertical()),
          })}
        >
          <ButtonGroupSegmentContent
            model={m}
            option={option}
            colors={colors}
            disabled={disabled}
          />
        </View>
      </View>
    </View>
  )

  return m.shells()
    ? (
        <ButtonGroupWeightShell
          minWidth={m.s().minSegmentWidth}
          grow={() => m.expand()
            ? segmentGrow(m.visibleCount(), m.pressedIndex(), index(), m.s().widthMultiplier)
            : 1}
        >
          {segment}
        </ButtonGroupWeightShell>
      )
    : (
        segment
      )
}
