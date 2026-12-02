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
import { IS_ANDROID } from './data'
import { segmentRadii, splitButtonMenuFace, webTargetBox } from './layout'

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

  const outset = () => m.trailingOutset()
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
  /** The web face's corners, in androidx's checked > press > focus/hover > rest order. */
  const faceInner = () =>
    m.open()
      ? m.selectedInner()
      : pressed()
        ? m.pressedInner()
        : focused() || hovered()
          ? m.hoveredInner()
          : m.restInner()
  /** The web face's background: selected keeps the container color and adds the 10% layer. */
  const faceBackground = (): string | undefined =>
    m.props.disabled
      ? m.disabledContainerBg()
      : m.open() || pressed()
        ? m.pressedFill()
        : focused()
          ? m.focusFill()
          : hovered()
            ? m.hoverFill()
            : m.colors().container ?? undefined

  /** The face's slots; the native host and the grown web face share them. */
  const content = () => (
    <>
      {IS_ANDROID
        ? null
        : ripple.ink(m.pressedLayer())}
      <View style={chevron.style}>
        <Icon name="expand-more" size={m.trailingIconSize()} color={m.contentColor()} />
      </View>
    </>
  )

  return (
    // NOTE: the attached menu's anchor is this wrapper, not the press host: on the
    // web the host grows past the segment (hitSlop is not hit-tested there), and an
    // anchor the press misses makes the menu dismiss on the press that toggles it
    // (nsh-core overlay.rs: only a pressed view or its ancestors count as inside).
    // The wrapper keeps the anchor on the segment's own box, where the panel hangs.
    <View
      ref={(node: ViewRef) => {
        m.trailingHost.node = node
      }}
    >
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
        testID={m.props.testID
          ? `${m.props.testID}-menu`
          : undefined}
        onPress={m.props.disabled
          ? undefined
          : () => m.open.update(o => !o)}
        hitSlop={outset() > 0
          ? undefined
          : hitSlopForTarget(m.trailingWidth(), m.height())}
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
        android={ripple.android(m.pressedLayer())}
        style={outset() > 0
          ? webTargetBox(m.height(), outset(), m.trailingWidth())
          : [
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
                blocked: false,
              }),
              radii(m.open()
                ? m.selectedInner()
                : m.restInner()),
            ]}
        hoverStyle={outset() > 0
          ? undefined
          : [
              ...hoverCorners(),
              {
                backgroundColor: m.open()
                  ? m.pressedFill()
                  : m.hoverFill(),
              },
            ]}
        focusStyle={outset() > 0
          ? undefined
          : [
              ...hoverCorners(),
              {
                backgroundColor: m.open()
                  ? m.pressedFill()
                  : m.focusFill(),
              },
            ]}
        activeStyle={outset() > 0
          ? undefined
          : [
              radii(m.open()
                ? m.selectedInner()
                : m.pressedInner()),
              {
                backgroundColor: m.pressedFill(),
              },
            ]}
        expandedStyle={outset() > 0
          ? undefined
          : [
              radii(m.selectedInner()),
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
                  splitButtonMenuFace({
                    width: m.trailingWidth(),
                    height: m.height(),
                    background: undefined,
                    outline: m.colors().outline,
                    outlineWidth: m.outlineWidth(),
                    shadow: m.shadow(),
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
    </View>
  )
}
