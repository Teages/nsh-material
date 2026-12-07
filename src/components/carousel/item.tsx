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

import type { AnimatedNode, JSX, ViewRef } from 'nsh'
import type { CarouselColors } from './colors'
import type { CarouselItemContext } from './types'

import { signal, View } from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { withAlpha } from '../../foundation/style'
import { carouselSlotMargin } from './layout'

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
      onPress={props.disabled
        ? undefined
        : ripple.wrapOnPress(props.onPress)}
      onTouchStart={ripple.touchProps.onTouchStart}
      onPressDown={ripple.touchProps.onPressDown}
      onPressUp={ripple.touchProps.onPressUp}
      onLayout={ripple.touchProps.onLayout}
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
      // The focus elevation, the with-outline variant's focus outline and the ring
      // all follow `focus-visible:`: the focus a press leaves behind draws none
      // of them. The content state layer below still paints from the row's signal
      // (see its FIXME).
      focusVisibleStyle={{
        boxShadow: props.colors.focusShadow,
        ...(props.outlined
          ? { outlineColor: props.colors.outlineFocus }
          : {}),
        ...props.colors.focusRing,
      }}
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
        {/* The state layer sits above the media (an opaque fill would hide it); focus wins
            over hover. FIXME(nsh): the layer paints from the row's signals, so a press
            that focuses the item draws the focus layer too, although it is the
            keyboard's cue only. It can move to `focusVisibleStyle` once a frame that is
            no focus stop can read focus-visible (`group-focus-visible:` /
            `focusVisibleWithinStyle`). */}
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
        {ripple.ink(props.colors.pressed)}
      </View>
    </View>
  )
}
