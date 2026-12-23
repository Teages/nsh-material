/**
 * The Carousel's rendered layers: the header row and its Show all arrow, the measured viewport, the
 * clipping box, the native Scroll and the item row.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/carousel/
 *   {Carousel,Keylines,KeylineList,Arrangement,CarouselParallaxScrollEffect}.kt
 */

import type { JSX, ScrollRef } from 'nsh'
import type { CarouselTokenContract } from './tokens'
import type { CarouselItemContext, CarouselProps } from './types'

import { Scroll, View } from 'nsh'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { Button, IconButton } from '../button'
import { CarouselItemFrame } from './item'
import { CAROUSEL_DEFAULTS } from './keyline-arrangement'
import { carouselClipStyle, carouselRowStyle, carouselViewportStyle } from './layout'
import { createCarouselModel } from './model'
import { CAROUSEL_TOKEN_NAME, CAROUSEL_TOKENS } from './tokens'

export function Carousel<T = unknown>(props: CarouselProps<T>) {
  // nsh looks a context up once: bind the tokens in the body.
  const tokens = useCompTokens<CarouselTokenContract>(CAROUSEL_TOKEN_NAME, CAROUSEL_TOKENS)
  const md = useMaterialTheme()
  const model = createCarouselModel(props, tokens, md)
  const arrowIcon = <InternalGlyph name="arrow-forward" />

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        { width: '100%', flexDirection: 'column' },
        props.style,
      ]}
    >
      {props.header != null
        ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                columnGap: 8,
                paddingLeft: model.geometry().leadingPadding,
                paddingRight: model.geometry().trailingPadding,
              }}
            >
              <View style={{ flex: 1 }}>{props.header}</View>
              {props.showAll != null
                ? (
                    <IconButton
                      variant="standard"
                      icon={arrowIcon}
                      accessibilityLabel={props.showAll.label}
                      onPress={() => {
                        model.scrollToOffset(
                          model.geometry().maxScrollOffset,
                          !model.reduced(),
                        )
                        props.showAll?.onPress()
                      }}
                      testID={props.testID != null
                        ? `${props.testID}-show-all-arrow`
                        : undefined}
                    />
                  )
                : null}
            </View>
          )
        : null}
      <View
        testID={props.testID != null
          ? `${props.testID}-viewport`
          : undefined}
        onLayout={model.measure}
        style={carouselViewportStyle(
          model.itemHeight(),
          model.crossPadding(),
          model.orientation(),
        )}
      >
        <If when={model.measuredWidth() > 0 && model.geometry().itemWidths.length > 0}>
          <View style={carouselClipStyle(model.geometry(), model.clippedAtPadding())}>
            <Scroll
              testID={props.testID != null
                ? `${props.testID}-scroll`
                : undefined}
              // accessibility.md wants the container role, which nsh lacks (see index.tsx's header). `group` names
              // the carousel and keeps its items reachable — a labelled non-container role becomes ONE iOS
              // element and would swallow them; the items stay the Tab stops the page asks for.
              role="group"
              accessibilityLabel={
                props.accessibilityLabel
                ?? `Carousel, ${props.items.length} items`
              }
              horizontal={model.orientation() === 'horizontal'}
              scrollbar={false}
              bounces={false}
              disableIntervalMomentum={
                props.layout === 'hero' || props.layout === 'full-screen'
              }
              snapToOffsets={
                model.scrollSnapOffsets().length > 1
                  ? model.scrollSnapOffsets()
                  : undefined
              }
              scrollValue={model.scrollOffset}
              contentOffset={model.vertical()
                ? { y: model.geometry().initialOffset }
                : { x: model.geometry().initialOffset }}
              onScroll={event => model.trackScroll(model.vertical()
                ? event.offset.y
                : event.offset.x)}
              onScrollEnd={model.settle}
              ref={(node: ScrollRef) => {
                model.scrollHost.node = node
              }}
              style={{ width: '100%', height: '100%' }}
            >
              <View
                style={carouselRowStyle({
                  geometry: model.geometry(),
                  clipped: model.clippedAtPadding(),
                  verticalPadding: model.crossPadding(),
                })}
              >
                {/* Keep the focus hosts mounted while their frames morph with the scroll position. */}
                <Each of={props.items} key="index">
                  {(item, index) => (
                    <CarouselItemFrame
                      index={index()}
                      count={props.items.length}
                      item={item()}
                      label={model.itemLabel(index())}
                      width={model.vertical()
                        ? model.geometry().crossItemSize
                        : model.frameWidth(model.geometry(), index())}
                      height={model.vertical()
                        ? model.frameWidth(model.geometry(), index())
                        : model.geometry().crossItemSize}
                      mainSize={model.frameWidth(model.geometry(), index())}
                      slotMainSize={model.geometry().morphing
                        ? model.geometry().slotWidth
                        : model.frameWidth(model.geometry(), index())}
                      orientation={model.orientation()}
                      translate={model.translates()[index()]}
                      selected={() => model.selectedIndex()}
                      colors={model.colors()}
                      outlined={props.outlinedItems === true
                        || (typeof props.outlinedItems === 'function' && props.outlinedItems(item(), index()))}
                      disabled={props.disabledItems?.(item(), index()) === true}
                      parallax={model.parallaxes()[index()]}
                      alpha={model.alphaAt(model.geometry(), index())}
                      renderItem={
                        props.renderItem as (
                          item: unknown,
                          ctx: CarouselItemContext,
                        ) => JSX.Element
                      }
                      onPress={() => model.pressItem(item(), index())}
                      nodeRef={(node) => {
                        model.itemNodes[index()] = node
                      }}
                      onFocus={() => {
                        model.focusInside.set(true)
                        model.focusedIndex.set(index())
                        props.onItemFocus?.(index())
                      }}
                      onBlur={() => {
                        model.focusInside.set(false)
                        props.onItemFocus?.(undefined)
                      }}
                      testID={props.testID != null
                        ? `${props.testID}-item-${index()}`
                        : undefined}
                    />
                  )}
                </Each>
              </View>
            </Scroll>
          </View>
        </If>
      </View>
      <If when={props.showAll != null && props.header == null}>
        <View style={{ padding: CAROUSEL_DEFAULTS.showAllPadding }}>
          <Button
            variant="text"
            size="sm"
            label={props.showAll?.label ?? ''}
            onPress={() => props.showAll?.onPress()}
            testID={
              props.testID != null
                ? `${props.testID}-show-all`
                : undefined
            }
          />
        </View>
      </If>
    </View>
  )
}
