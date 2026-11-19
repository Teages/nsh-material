/**
 * The Carousel's item frame: the pressable clipped surface, its hover/focus/pressed state layers, the
 * ripple, the with-outline variant and the caller's content.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/carousel/
 *   {Carousel,Keylines,KeylineList,Arrangement,CarouselParallaxScrollEffect}.kt
 */

import type { AnimatedNode, JSX, ViewRef } from 'nsh'
import type { CarouselColors } from './colors'
import type { CarouselItemContext } from './types'

import { platform, signal, View } from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { withAlpha } from '../../foundation/style'
import { carouselSlotMargin } from './layout'

const IS_ANDROID = platform.os === 'android'

/** One pressable carousel item: the clipped 28dp surface, the caller's content and its press feedback. */
export function CarouselItemFrame(props: {
  index: number
  count: number
  item: unknown
  label: string
  width: number
  /** The layout slot the frame is centred in (morphing layouts only). */
  slotWidth: number
  /** The native translateX that pins the frame's center to the lattice. */
  translate?: AnimatedNode
  height: number
  selected: () => number
  colors: CarouselColors
  /** The with-outline variant is on for this item. */
  outlined: boolean
  /** The disabled state is on for this item. */
  disabled: boolean
  parallax?: AnimatedNode
  alpha?: AnimatedNode | number
  renderItem: (item: unknown, ctx: CarouselItemContext) => JSX.Element
  onPress: () => void
  nodeRef?: (node: ViewRef) => void
  onFocus?: () => void
  onBlur?: () => void
  testID?: string
}) {
  const ripple = createRipple()
  const isSelected = () => props.selected() === props.index
  // The state layer paints ABOVE the item content: the container blend sits under opaque media.
  const hovered = signal(false)
  const focused = signal(false)
  return (
    <View
      ref={node => props.nodeRef?.(node)}
      testID={props.testID}
      role="button"
      focusable={!props.disabled}
      accessibilityLabel={props.label}
      onMouseEnter={() => hovered.set(true)}
      onMouseLeave={() => hovered.set(false)}
      onFocus={() => {
        focused.set(true)
        props.onFocus?.()
      }}
      onBlur={() => {
        focused.set(false)
        props.onBlur?.()
      }}
      accessibilityState={{
        selected: isSelected(),
        disabled: props.disabled,
      }}
      disabled={props.disabled}
      onPress={props.onPress}
      onTouchStart={ripple.touchProps.onTouchStart}
      onPressDown={ripple.touchProps.onPressDown}
      onPressUp={ripple.touchProps.onPressUp}
      onLayout={ripple.touchProps.onLayout}
      android={
        IS_ANDROID
          ? {
              ripple: { color: props.colors.pressedRipple, foreground: true },
            }
          : undefined
      }
      style={{
        width: props.width,
        height: props.height,
        // A morphing layout centres the frame in its focal-size slot and translates it onto the lattice,
        // so the content geometry never changes under the scroll (the centre is bound, the width re-lays).
        marginHorizontal: carouselSlotMargin(props.slotWidth, props.width),
        transform: props.translate
          ? [
              { translateX: props.translate },
            ]
          : undefined,
        borderRadius: props.colors.corner,
        // The ring is an outline on this view; clipping lives on the inner frame so its offset survives.
        boxShadow: props.disabled
          ? props.colors.disabledShadow
          : props.colors.boxShadow,
        // The default item set draws no outline; the with-outline variant paints its rows here.
        ...(props.outlined
          ? {
              outlineWidth: props.colors.outlineWidth,
              outlineColor: props.disabled
                ? props.colors.outlineDisabled
                : props.colors.outline,
              outlineStyle: 'solid' as const,
            }
          : {}),
        flexShrink: 0,
        opacity: props.alpha,
      }}
      hoverStyle={{
        boxShadow: props.colors.hoverShadow,
        ...(props.outlined
          ? { outlineColor: props.colors.outlineHover }
          : {}),
      }}
      focusStyle={{
        boxShadow: props.colors.focusShadow,
        ...(props.outlined
          ? { outlineColor: props.colors.outlineFocus }
          : {}),
      }}
      // The ring is the KEYBOARD cue (3dp secondary, 2dp outside), so it takes the outline channel on
      // `focus-visible:` only.
      focusVisibleStyle={props.colors.focusRing}
      activeStyle={{
        boxShadow: props.colors.pressedShadow,
        ...(props.outlined
          ? { outlineColor: props.colors.outlinePressed }
          : {}),
      }}
      disabledStyle={
        props.outlined
          ? { outlineColor: props.colors.outlineDisabled }
          : undefined
      }
    >
      <View
        style={{
          width: '100%',
          height: '100%',
          borderRadius: props.colors.corner,
          overflow: 'hidden',
          backgroundColor: props.disabled
            ? props.colors.disabledContainer
            : props.colors.item,
        }}
      >
        {props.renderItem(props.item, {
          index: props.index,
          count: props.count,
          width: props.width,
          height: props.height,
          selected: isSelected(),
          keylineSize: props.width,
          parallax: props.parallax,
          alpha: props.alpha,
        })}
        {/* The state layer sits above the media (an opaque fill would hide it); focus wins over hover. */}
        <If when={!props.disabled && (focused() || hovered())}>
          <View
            style={{
              pointerEvents: 'none',
              position: 'absolute',
              left: 0,
              top: 0,
              width: '100%',
              height: '100%',
              backgroundColor: withAlpha(
                focused()
                  ? props.colors.focusContent
                  : props.colors.hoverContent,
                focused()
                  ? props.colors.focusOpacity
                  : props.colors.hoverOpacity,
              ),
            }}
          />
        </If>
        {/* The ink sits above the content: an item is a visual, so its ripple reads across it. */}
        {IS_ANDROID
          ? null
          : ripple.ink(props.colors.pressedBase)}
      </View>
    </View>
  )
}
