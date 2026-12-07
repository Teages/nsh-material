/**
 * The Split Button's leading action: its own press host (the drawn segment, grown to the 48dp
 * target by `hitSlop`), the pill/inner-corner morph, the Button family's stroke and elevation, the
 * label/icon content and the press feedback.
 *
 * References:
 * - .agents/skills/material-design/references/components/split-button/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SplitButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   SplitButton{XSmall,Small,Medium,Large,XLarge}Tokens.kt
 */

import type { JSX, ViewStyle } from 'nsh'
import type { SplitButtonModel } from './model'
import type { SplitButtonIcon } from './types'

import { signal, Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { createRipple } from '../../foundation/ripple'
import { hitSlopForTarget } from '../../foundation/style'
import { segmentClip, segmentRadii, splitButtonActionFace } from './layout'

/** A leading-icon slot: name → sized + colored Icon, element → untouched. */
function renderIconSlot(spec: SplitButtonIcon | undefined, size: number, color: string): JSX.Element | null {
  if (spec === undefined)
    return null
  return isIconSource(spec)
    ? <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
    : spec
}

/** Leading action — its own press host. */
export function SplitButtonAction(props: { model: SplitButtonModel }) {
  const m = props.model
  const ripple = createRipple()
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)

  const radii = (inner: number): ViewStyle => segmentRadii('leading', m.outerRadius(), inner)
  /** The ink frame's corners, in androidx's press > focus/hover > rest order. */
  const faceInner = () =>
    pressed()
      ? m.pressedInner()
      : focused() || hovered()
        ? m.hoveredInner()
        : m.restInner()
  const content = () => (
    <>
      {renderIconSlot(m.props.icon, m.iconSize(), m.contentColor())}
      {m.props.label != null
        ? (
            <Text style={[
              m.labelText(),
              {
                color: m.contentColor(),
              },
            ]}
            >{m.props.label}
            </Text>
          )
        : null}
    </>
  )

  return (
    <View
      role="button"
      disabled={m.props.disabled}
      accessibilityLabel={m.props.actionAccessibilityLabel}
      onPress={m.props.disabled || m.props.onAction === undefined
        ? undefined
        : ripple.wrapOnPress(m.props.onAction)}
      hitSlop={hitSlopForTarget(m.height(), m.height())}
      testID={m.props.testID
        ? `${m.props.testID}-action`
        : undefined}
      onMouseEnter={() => {
        if (!m.props.disabled)
          hovered.set(true)
      }}
      onMouseLeave={() => {
        hovered.set(false)
      }}
      onFocus={() => {
        if (!m.props.disabled)
          focused.set(true)
      }}
      onBlur={() => {
        focused.set(false)
      }}
      onTouchStart={(e) => {
        if (m.props.disabled)
          return
        ripple.touchProps.onTouchStart(e)
      }}
      onPressDown={(e) => {
        if (m.props.disabled)
          return
        pressed.set(true)
        ripple.touchProps.onPressDown(e)
      }}
      onPressUp={() => {
        pressed.set(false)
        ripple.touchProps.onPressUp()
      }}
      style={[
        splitButtonActionFace({
          height: m.height(),
          leadingSpace: m.leadingSpace(),
          trailingSpace: m.leadingTrailingSpace(),
          iconLabelSpace: m.iconLabelSpace(),
          iconOnly: m.props.label == null,
          background: m.colors().container ?? undefined,
          outline: m.colors().outline,
          outlineWidth: m.outlineWidth(),
          shadow: m.shadow(),
          transitionProperty: 'backgroundColor, borderColor, borderRadius',
          transition: m.morph(),
        }),
        radii(m.restInner()),
      ]}
      hoverStyle={[
        radii(m.hoveredInner()),
        {
          backgroundColor: m.hoverFill(),
        },
      ]}
      // M3E's focus state draws the ring around the focused segment beside this layer;
      // both the layer and its corner follow `focus-visible:`: a focus a press leaves
      // behind draws neither.
      focusVisibleStyle={[
        radii(m.hoveredInner()),
        {
          backgroundColor: m.focusFill(),
          ...m.focusRing(),
        },
      ]}
      activeStyle={[
        radii(m.pressedInner()),
        // specs.md pressed opacity is 0.1; without this a held press
        // keeps the hover style's 0.08 composite.
        {
          backgroundColor: m.pressedFill(),
        },
      ]}
      disabledStyle={{
        backgroundColor: m.disabledContainerBg(),
      }}
    >
      {/* The pressed ink draws in this clipped overlay; the host stays the target. */}
      <View
        testID={m.props.testID
          ? `${m.props.testID}-action-face`
          : undefined}
        onLayout={ripple.touchProps.onLayout}
        style={segmentClip({
          radii: radii(faceInner()),
          transitionProperty: 'borderRadius',
          transition: m.morph(),
        })}
      >
        {ripple.ink(m.pressedLayer())}
      </View>
      {content()}
    </View>
  )
}
