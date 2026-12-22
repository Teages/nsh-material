/**
 * The Carousel's item frame: the pressable clipped surface, its hover/focus/pressed state layers, the
 * ripple, the with-outline variant and the caller's content.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/carousel/
 *   {Carousel,Keylines,KeylineList,Arrangement,CarouselParallaxScrollEffect}.kt
 */

import type { AnimatedNode, JSX, ViewRef, ViewStyle } from 'nsh'
import type { CarouselColors } from './colors'
import type { CarouselItemContext, CarouselOrientation } from './types'

import { View } from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { withAlpha } from '../../foundation/style'
import { carouselSlotMargin } from './layout'

/** One pressable carousel item: the clipped 28dp surface, the caller's content and its press feedback. */
export function CarouselItemFrame(props: {
  index: number
  count: number
  item: unknown
  label: string
  /** The rendered frame's width in points. */
  width: number
  /** The rendered frame's height in points. */
  height: number
  /** The frame's size along the scroll axis (width horizontal, height vertical). */
  mainSize: number
  /** The layout slot along the scroll axis the frame is centred in (morphing layouts only). */
  slotMainSize: number
  /** The native translate that pins the frame's center to the lattice. */
  translate?: AnimatedNode
  /** The scroll axis. */
  orientation: CarouselOrientation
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
  /** The with-outline stroke, painted INSIDE the clipped frame like Compose `Modifier.border`. */
  const borderOverlay = (color: string): ViewStyle => ({
    pointerEvents: 'none',
    position: 'absolute',
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    borderWidth: props.colors.outlineWidth,
    borderColor: color,
    borderRadius: props.colors.corner,
  })
  const vertical = () => props.orientation === 'vertical'
  const slotMargin = () => carouselSlotMargin(props.slotMainSize, props.mainSize)
  return (
    <View
      ref={node => props.nodeRef?.(node)}
      testID={props.testID}
      role="button"
      focusable={!props.disabled}
      accessibilityLabel={props.label}
      onFocus={() => props.onFocus?.()}
      onBlur={() => props.onBlur?.()}
      accessibilityState={{
        selected: isSelected(),
        disabled: props.disabled,
      }}
      disabled={props.disabled}
      onPress={props.disabled
        ? undefined
        : ripple.wrapOnPress(props.onPress)}
      onTouchStart={ripple.touchProps.onTouchStart}
      onPressDown={ripple.touchProps.onPressDown}
      onPressUp={ripple.touchProps.onPressUp}
      onLayout={ripple.touchProps.onLayout}
      // The state layers are projected inside the clipped frame, so the frame (the focus stop)
      // names the group they follow.
      class="group/md-carousel-item"
      style={{
        width: props.width,
        height: props.height,
        // A morphing layout centres the frame in its focal-size slot and translates it onto the lattice,
        // so the content geometry never changes under the scroll (the centre is bound, the width re-lays).
        marginHorizontal: vertical()
          ? undefined
          : slotMargin(),
        marginVertical: vertical()
          ? slotMargin()
          : undefined,
        transform: props.translate
          ? [
              vertical()
                ? { translateY: props.translate }
                : { translateX: props.translate },
            ]
          : undefined,
        borderRadius: props.colors.corner,
        // The ring is an outline on this view; clipping lives on the inner frame so its offset survives.
        // The with-outline variant paints its stroke inside that frame (the border overlay below), so
        // `outlineWidth` stays strictly the focus ring's.
        boxShadow: props.disabled
          ? props.colors.disabledShadow
          : props.colors.boxShadow,
        flexShrink: 0,
        opacity: props.alpha,
      }}
      hoverStyle={{
        boxShadow: props.colors.hoverShadow,
      }}
      // The focus elevation and the ring all follow `focus-visible:`: the focus a
      // press leaves behind draws none of them, and neither does the content state
      // layer below (same group).
      focusVisibleStyle={{
        boxShadow: props.colors.focusShadow,
        ...props.colors.focusRing,
      }}
      activeStyle={{
        boxShadow: props.colors.pressedShadow,
      }}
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
        <View
          testID={props.testID
            ? `${props.testID}-content`
            : undefined}
          style={{
            width: '100%',
            height: '100%',
            opacity: props.disabled
              ? props.colors.disabledOpacity
              : 1,
          }}
        >
          {props.renderItem(props.item, {
            index: props.index,
            count: props.count,
            width: props.width,
            height: props.height,
            selected: isSelected(),
            keylineSize: props.mainSize,
            parallax: props.parallax,
            alpha: props.alpha,
          })}
        </View>
        {/* State layers sit above the media (an opaque fill would hide it) and follow the item's
            group/md-carousel-item so focus-visible wins over hover. A disabled item paints
            neither. */}
        <If when={!props.disabled}>
          <View
            class="opacity-0 group-hover/md-carousel-item:opacity-100 group-focus-visible/md-carousel-item:opacity-0"
            style={{
              pointerEvents: 'none',
              position: 'absolute',
              left: 0,
              top: 0,
              width: '100%',
              height: '100%',
              backgroundColor: withAlpha(props.colors.hoverContent, props.colors.hoverOpacity),
            }}
          />
          <View
            class="opacity-0 group-focus-visible/md-carousel-item:opacity-100"
            style={{
              pointerEvents: 'none',
              position: 'absolute',
              left: 0,
              top: 0,
              width: '100%',
              height: '100%',
              backgroundColor: withAlpha(props.colors.focusContent, props.colors.focusOpacity),
            }}
          />
        </If>
        {/* The with-outline variant's 1dp stroke sits inside the clipped frame (Compose
            Modifier.border), following the item's rest/hover/focus-visible/pressed/disabled
            colours; focus-visible outranks hover through the same group classes. */}
        {props.outlined
          ? (
              <>
                <View
                  testID={props.testID
                    ? `${props.testID}-border`
                    : undefined}
                  style={borderOverlay(props.disabled
                    ? props.colors.outlineDisabled
                    : props.colors.outline)}
                />
                <If when={!props.disabled}>
                  <View
                    class="opacity-0 group-hover/md-carousel-item:opacity-100 group-focus-visible/md-carousel-item:opacity-0"
                    style={borderOverlay(props.colors.outlineHover)}
                  />
                  <View
                    class="opacity-0 group-focus-visible/md-carousel-item:opacity-100"
                    style={borderOverlay(props.colors.outlineFocus)}
                  />
                  <View
                    class="opacity-0 group-active/md-carousel-item:opacity-100"
                    style={borderOverlay(props.colors.outlinePressed)}
                  />
                </If>
              </>
            )
          : null}
        {/* The ink sits above the content: an item is a visual, so its ripple reads across it. */}
        {ripple.ink(props.colors.pressed)}
      </View>
    </View>
  )
}
