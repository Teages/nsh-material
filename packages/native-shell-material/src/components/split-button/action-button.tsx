/**
 * The Split Button's leading action: its own press host, the pill/inner-corner morph, the Button
 * family's stroke and elevation, the label/icon content and the press feedback.
 *
 * The 48dp hit host stays transparent, so the visual face carries the hover,
 * focus and press layers itself.
 *
 * References:
 * - .agents/skills/material-design/references/components/split-button/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/SplitButton.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   SplitButton{XSmall,Small,Medium,Large,XLarge}Tokens.kt
 */

import type { JSX, ViewStyle } from 'nsh'
import type { SplitButtonModel } from './model'
import type { SplitButtonIcon } from './types'

import { signal, Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { createRipple } from '../../foundation/ripple'
import { hitSlopForTarget } from '../../foundation/style'
import { IS_ANDROID } from './data'
import { segmentRadii, splitButtonActionFace, webTargetBox } from './layout'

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

  const outset = () => m.leadingOutset()
  const radii = (inner: number): ViewStyle => segmentRadii('leading', m.outerRadius(), inner)
  /** The web face's corners, in androidx's press > focus/hover > rest order. */
  const faceInner = () =>
    pressed()
      ? m.pressedInner()
      : focused() || hovered()
        ? m.hoveredInner()
        : m.restInner()
  /** The web face's background, in androidx's press > focus > hover > rest order. */
  const faceBackground = (): string | undefined =>
    m.props.disabled
      ? m.disabledContainerBg()
      : pressed()
        ? m.pressedFill()
        : focused()
          ? m.focusFill()
          : hovered()
            ? m.hoverFill()
            : m.colors().container ?? undefined

  /** The face's slots; the native host and the grown web face share them. */
  const content = () => (
    <>
      {/* The pressed ink (non-Android); Android draws the native ripple. */}
      {IS_ANDROID
        ? null
        : ripple.ink(m.colors().stateLayer)}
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
      onPress={m.props.disabled
        ? undefined
        : m.props.onAction}
      hitSlop={outset() > 0
        ? undefined
        : hitSlopForTarget(m.height(), m.height())}
      testID={m.props.testID
        ? `${m.props.testID}-action`
        : undefined}
      onMouseEnter={() => {
        if (!m.props.disabled && outset() > 0)
          hovered.set(true)
      }}
      onMouseLeave={() => {
        hovered.set(false)
      }}
      onFocus={() => {
        if (!m.props.disabled && outset() > 0)
          focused.set(true)
      }}
      onBlur={() => {
        focused.set(false)
      }}
      onTouchStart={(e) => {
        if (m.props.disabled)
          return
        const o = outset()
        ripple.touchProps.onTouchStart(o === 0
          ? e
          : { ...e, locationX: e.locationX - o, locationY: e.locationY - o })
      }}
      onPressDown={(e) => {
        if (m.props.disabled)
          return
        const o = outset()
        if (o > 0)
          pressed.set(true)
        ripple.touchProps.onPressDown(o === 0
          ? e
          : {
              ...e,
              position: e.position
                ? { x: e.position.x - o, y: e.position.y - o }
                : e.position,
            })
      }}
      onPressUp={() => {
        pressed.set(false)
        ripple.touchProps.onPressUp()
      }}
      onLayout={outset() > 0
        ? undefined
        : ripple.touchProps.onLayout}
      android={{
        ripple: {
          color: m.rippleColor(),
          foreground: true,
        },
      }}
      style={outset() > 0
        ? webTargetBox(m.height(), outset())
        : [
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
              blocked: false,
            }),
            radii(m.restInner()),
          ]}
      hoverStyle={outset() > 0
        ? undefined
        : [
            radii(m.hoveredInner()),
            {
              backgroundColor: m.hoverFill(),
            },
          ]}
      focusStyle={outset() > 0
        ? undefined
        : [
            radii(m.hoveredInner()),
            {
              backgroundColor: m.focusFill(),
            },
          ]}
      activeStyle={outset() > 0
        ? undefined
        : [
            radii(m.pressedInner()),
            // specs.md pressed opacity is 0.1; without this a held press
            // keeps the hover style's 0.08 composite.
            {
              backgroundColor: m.pressedFill(),
            },
          ]}
      disabledStyle={outset() > 0
        ? undefined
        : {
            backgroundColor: m.disabledContainerBg(),
          }}
    >
      {outset() > 0
        ? (
            <View
              onLayout={ripple.touchProps.onLayout}
              style={[
                splitButtonActionFace({
                  height: m.height(),
                  leadingSpace: m.leadingSpace(),
                  trailingSpace: m.leadingTrailingSpace(),
                  iconLabelSpace: m.iconLabelSpace(),
                  iconOnly: m.props.label == null,
                  background: undefined,
                  outline: m.colors().outline,
                  outlineWidth: m.outlineWidth(),
                  shadow: m.shadow(),
                  // The layer color snaps: a background transition here restarts
                  // every frame on web and never leaves hover.
                  transitionProperty: 'borderRadius',
                  transition: m.menuMorph(),
                  blocked: true,
                }),
                radii(faceInner()),
                {
                  backgroundColor: faceBackground(),
                },
              ]}
            >
              {content()}
            </View>
          )
        : content()}
    </View>
  )
}
