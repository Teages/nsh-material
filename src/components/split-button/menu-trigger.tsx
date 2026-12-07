/**
 * The Split Button's trailing menu toggle: its own press host, the chevron's open-time rotation and
 * optical offset, the selected (full) inner corners while the menu is open, and the overlay anchor
 * the attached menu hangs from.
 *
 * References:
 * - .agents/skills/material-design/references/components/split-button/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SplitButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   SplitButton{XSmall,Small,Medium,Large,XLarge}Tokens.kt
 */

import type { ViewRef, ViewStyle } from 'nsh'
import type { SplitButtonModel } from './model'
import type { SplitButtonSize } from './types'

import { createMotion, effect, signal, View } from 'nsh'
import { Icon } from '../../foundation/icon'
import { springTo } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { hitSlopForTarget } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { springConfigFrom } from '../../foundation/token/read'
import { segmentClip, segmentRadii, splitButtonMenuFace } from './layout'

/** The chevron's optical offset while collapsed (hub Measurements, not a token row). */
const MENU_ICON_OFFSET: Readonly<Record<SplitButtonSize, number>> = {
  xs: 1,
  sm: 1,
  md: 2,
  lg: 3,
  xl: 6,
}

/**
 * Trailing menu toggle — its own press host; open, its inner corners go FULL
 * (inner-corner.selected) with the pressed layer staying on.
 */
export function SplitButtonMenuTrigger(props: { model: SplitButtonModel }) {
  const m = props.model
  const md = useMaterialTheme()
  const ripple = createRipple()
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)

  // The chevron rotates 180° when the menu opens and its optical offset rides
  // translateX, both on the standard-set spring (springConfig converts the
  // token's damping fraction to Animated's coefficient).
  const chevron = createMotion({
    initial: { translateX: -MENU_ICON_OFFSET[m.size()] },
  })
  effect(() => {
    const spec = springConfigFrom(md, 'fastSpatial', 'standard')
    const opened = m.open()
    void springTo(chevron.rotate, opened
      ? 180
      : 0, spec)
    void springTo(chevron.translateX, opened
      ? 0
      : -MENU_ICON_OFFSET[m.size()], spec)
  })

  const radii = (inner: number): ViewStyle => segmentRadii('trailing', m.outerRadius(), inner)
  /**
   * The trailing toggle's hovered/focused inner corners — omitted while the menu
   * is open so the selected (full) corners hold (androidx ranks pressed > checked).
   */
  const hoverCorners = () =>
    m.open()
      ? []
      : [
          radii(m.hoveredInner()),
        ]
  /** The ink frame's corners, in androidx's checked > press > focus/hover > rest order. */
  const faceInner = () =>
    m.open()
      ? m.selectedInner()
      : pressed()
        ? m.pressedInner()
        : focused() || hovered()
          ? m.hoveredInner()
          : m.restInner()
  /** The toggle's slots, inside the clipped ink layer. */
  const content = () => (
    <>
      <View style={chevron.style}>
        <Icon name="expand-more" size={m.trailingIconSize()} color={m.contentColor()} />
      </View>
    </>
  )

  return (
    <View
      role="button"
      disabled={m.props.disabled}
      accessibilityLabel={m.props.menuAccessibilityLabel ?? 'More options'}
      accessibilityState={{
        // A menu trigger: `expanded` is aria-expanded on the button role
        // (nsh's popup-trigger mapping).
        expanded: m.open(),
        disabled: m.props.disabled,
      }}
      // The attached menu's anchor is the press host itself: a press in its
      // `hitSlop` ring is the host's press, so the overlay reads it as inside.
      ref={(node: ViewRef) => {
        m.trailingHost.node = node
      }}
      testID={m.props.testID
        ? `${m.props.testID}-menu`
        : undefined}
      onPress={m.props.disabled
        ? undefined
        : ripple.wrapOnPress(() => m.open.update(o => !o))}
      hitSlop={hitSlopForTarget(m.trailingWidth(), m.height())}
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
        splitButtonMenuFace({
          width: m.trailingWidth(),
          height: m.height(),
          // Selected keeps the container color and adds the 10% layer.
          background: m.open()
            ? m.pressedFill()
            : m.colors().container ?? undefined,
          outline: m.colors().outline,
          outlineWidth: m.outlineWidth(),
          shadow: m.shadow(),
          // Radius only: a background transition republished every frame
          // never leaves rest on web.
          transitionProperty: 'borderRadius',
          transition: m.menuMorph(),
        }),
        radii(m.open()
          ? m.selectedInner()
          : m.restInner()),
      ]}
      hoverStyle={[
        ...hoverCorners(),
        {
          backgroundColor: m.open()
            ? m.pressedFill()
            : m.hoverFill(),
        },
      ]}
      // The focus layer and its corner, plus M3E's ring around this segment, follow
      // `focus-visible:` (the focus a press leaves behind draws none). An open menu
      // keeps its selected fill (also on `expandedStyle`).
      focusVisibleStyle={[
        ...hoverCorners(),
        {
          backgroundColor: m.open()
            ? m.pressedFill()
            : m.focusFill(),
          ...m.focusRing(),
        },
      ]}
      activeStyle={[
        radii(m.open()
          ? m.selectedInner()
          : m.pressedInner()),
        {
          backgroundColor: m.pressedFill(),
        },
      ]}
      expandedStyle={[
        radii(m.selectedInner()),
        {
          backgroundColor: m.pressedFill(),
        },
      ]}
      disabledStyle={{
        backgroundColor: m.disabledContainerBg(),
      }}
    >
      {/* The pressed ink draws in this clipped overlay; the host stays the
            target and the menu's anchor. */}
      <View
        testID={m.props.testID
          ? `${m.props.testID}-menu-face`
          : undefined}
        onLayout={ripple.touchProps.onLayout}
        style={segmentClip({
          radii: radii(faceInner()),
          transitionProperty: 'borderRadius',
          transition: m.menuMorph(),
        })}
      >
        {ripple.ink(m.pressedLayer())}
      </View>
      {content()}
    </View>
  )
}
