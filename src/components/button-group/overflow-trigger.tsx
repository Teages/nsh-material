/**
 * The Button Group's trailing overflow trigger: the more-vert segment that opens the collapsed
 * options' menu, wearing the end row of the group's silhouette.
 *
 * References:
 * - .agents/skills/material-design/references/components/button-groups/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-design/references/components/segmented-buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/ButtonGroup.kt
 */

import type { ButtonGroupModel } from './model'
import { View } from 'nsh'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { createRipple } from '../../foundation/ripple'
import { stateLayerBackground } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, stateLayerOpacityFrom } from '../../foundation/token/read'
import { axisSlop, buttonGroupChrome, buttonGroupContentRow, buttonGroupFace, buttonGroupInkClip, buttonGroupStretchedRow } from './chrome'
import { segmentPosition } from './geometry'
import { buttonGroupFocusRing, buttonGroupSegmentMask } from './layout'
import { ButtonGroupWeightShell } from './weight-shell'

/** The trigger of the trailing overflow menu, as the group's last item. */
export function ButtonGroupOverflowTrigger(props: { model: ButtonGroupModel }) {
  const m = props.model
  const md = useMaterialTheme()
  const ripple = createRipple()
  const colors = () => m.colors({ selected: false })
  /** The trigger's item index: the last row, after the visible options. */
  const at = () => m.groupItems() - 1
  const item = () => m.itemProps(at())
  /** The press feedback's one layer: the item rows paint at the sys pressed rate. */
  const inkLayer = () => ({
    color: colors().stateLayer,
    opacity: stateLayerOpacityFrom(md, 'pressed'),
  })
  /** The trigger's corner mask: the end row of the group's silhouette. */
  const corners = () => buttonGroupSegmentMask({
    standard: m.isStandard(),
    shape: m.shape(),
    selected: false,
    pressed: false,
    position: segmentPosition(at(), m.groupItems()),
    vertical: m.vertical(),
    rows: m.connectedRows(),
    squareRadius: cornerRadiusFrom(md, m.s().squareCorner, m.s().height),
    height: m.s().height,
  })

  const segment = (
    <View
      ref={(node) => {
        item().ref(node)
        m.triggerHost.node = node
      }}
      role="button"
      focusable={m.isStop(at())}
      accessibilityLabel={m.props.overflow?.label ?? 'More options'}
      accessibilityState={{
        expanded: m.overflowOpen(),
      }}
      testID={m.props.testID
        ? `${m.props.testID}-overflow`
        : undefined}
      hitSlop={axisSlop(m.s().height, m.vertical())}
      onFocus={() => item().onFocus()}
      onBlur={() => item().onBlur()}
      onTouchStart={e => ripple.touchProps.onTouchStart(e)}
      onPressDown={e => ripple.touchProps.onPressDown(e)}
      onPressUp={() => ripple.touchProps.onPressUp()}
      onLayout={ripple.touchProps.onLayout}
      onPress={ripple.wrapOnPress(() => m.overflowOpen.update(open => !open))}
      style={[
        {
          ...buttonGroupChrome({
            height: m.s().height,
            vertical: m.vertical(),
            shell: m.shells(),
            leadingSpace: m.s().leadingSpace,
            trailingSpace: m.s().trailingSpace,
            minSegmentWidth: m.s().minSegmentWidth,
            background: colors().container,
            outline: colors().outline,
            transitionProperty: 'backgroundColor, borderRadius',
            spring: m.s().pressSpring,
            standard: bezierFrom(md, 'standard'),
          }),
          width: m.shells() && !m.vertical()
            ? '100%'
            : undefined,
        },
        corners(),
      ]}
      hoverStyle={{
        backgroundColor: stateLayerBackground(
          colors().container,
          colors().stateLayer,
          stateLayerOpacityFrom(md, 'hover'),
        ),
      }}
      // The focus layer and M3E's ring both follow `focus-visible:` (the trigger is a
      // group member like any segment, accessibility.md): the focus a press leaves
      // behind draws neither.
      focusVisibleStyle={{
        backgroundColor: stateLayerBackground(
          colors().container,
          colors().stateLayer,
          stateLayerOpacityFrom(md, 'focus'),
        ),
        ...buttonGroupFocusRing(md),
      }}
    >
      {ripple.ink(inkLayer(), buttonGroupInkClip({
        corners: corners(),
        spring: m.s().pressSpring,
        standard: bezierFrom(md, 'standard'),
      }))}
      <View style={buttonGroupFace({
        corners: corners(),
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
          <InternalGlyph name="more-vert" size={m.s().iconSize} color={colors().icon} />
        </View>
      </View>
    </View>
  )

  // The trigger shares the connected width.
  return m.shells()
    ? (
        <ButtonGroupWeightShell minWidth={m.s().minSegmentWidth} grow={() => 1}>
          {segment}
        </ButtonGroupWeightShell>
      )
    : segment
}
