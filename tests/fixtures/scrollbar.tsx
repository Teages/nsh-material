/**
 * Test fixture for tests/components/scrollbar/scrollbar.test.tsx — what the
 * scrollbar playground cannot hold: a short content that fits (and so draws no
 * bar), the focus path (a ref-less first Tab stop and a finger landing), the
 * REAL cross-axis frames of both orientations through `onThumbLayout` /
 * `onTrackLayout`, the theme's mounted leaves, and the interactive bar's
 * caller-owned flows (a standalone bar over a host the fixture scrolls itself,
 * a host that never reports back, a disabled bar, a right-to-left track, and
 * scroll areas that are faded out or cannot scroll). The prop combinations are
 * driven through the playground
 * (tests/components/scrollbar/scrollbar-playground.test.tsx).
 */

import type { Accessor, Bounds, Signal } from 'nsh'
import type { ScrollbarDirection, ScrollbarThumbInteraction, ScrollbarTokenContract } from '../../src/index'

import { mount, signal, Text, View } from 'nsh'
import {
  Button,
  InteractiveScrollbar,
  ScrollArea,
  SCROLLBAR_TOKEN_NAME,
  SCROLLBAR_TOKENS,
  useCompTokens,
  useMaterialTheme,
  withAlpha,
} from '../../src/index'
import { BaselineTheme } from './test-theme'

/** a "x,y wxh" frame caption (origin is in the scroll viewport box). */
function frameText(frame: { bounds: Bounds }): string {
  return `${Math.round(frame.bounds.origin.x)},${Math.round(frame.bounds.origin.y)} ${Math.round(frame.bounds.size.width)}x${Math.round(frame.bounds.size.height)}`
}

function Caption(props: { testID: string, children?: unknown }) {
  return (
    <View testID={props.testID}>
      <Text>{props.children as never}</Text>
    </View>
  )
}

function Rows(props: { count: number }) {
  const md = useMaterialTheme()
  return (
    <View class="flex-col gap-1 p-2">
      {Array.from({ length: props.count }, (_, i) => (
        <View
          class="border p-2"
          style={{
            borderRadius: md.sys.shape.corner.small(),
            borderColor: md.sys.color.outlineVariant(),
          }}
        >
          <Text>{`Scroll row ${i + 1}`}</Text>
        </View>
      ))}
    </View>
  )
}

/**
 * The interactive rows' content: 980 of it in a 200 viewport, so the thumb is 40pt (196 x
 * 200/980), its travel 156 and every point along the track 5 points of scroll.
 */
const LONG = 980
const SHORT = 200

/** The round numbers a bar asked for, as a caption (`i-log:300,780`). */
function logText(log: number[]): string {
  return log.join(',')
}

/**
 * A standalone interactive bar over a host the fixture owns: a 300 x 200 (or 200 x 100)
 * viewport. `offset` is what the host reports back; without it the host never moves.
 */
function StandaloneBar(props: {
  testID: string
  offset?: Signal<number>
  onScrollTo: (offset: number) => void
  onThumbInteractionChange?: (next: ScrollbarThumbInteraction) => void
  horizontal?: boolean
  direction?: ScrollbarDirection
  disabled?: Accessor<boolean>
}) {
  const horizontal = props.horizontal === true
  const md = useMaterialTheme()
  return (
    <View
      testID={`${props.testID}-wrap`}
      style={{
        width: horizontal
          ? SHORT
          : 300,
        height: horizontal
          ? 100
          : SHORT,
        position: 'relative',
        borderRadius: md.sys.shape.corner.small(),
        backgroundColor: md.sys.color.surfaceContainerHigh(),
      }}
    >
      <InteractiveScrollbar
        offset={props.offset?.() ?? 0}
        contentSize={LONG}
        viewportSize={SHORT}
        crossAxisSize={horizontal
          ? 100
          : 300}
        orientation={horizontal
          ? 'horizontal'
          : 'vertical'}
        direction={props.direction}
        disabled={props.disabled?.()}
        onScrollTo={props.onScrollTo}
        onThumbInteractionChange={props.onThumbInteractionChange}
        testID={props.testID}
      />
    </View>
  )
}

function ScrollbarApp() {
  const md = useMaterialTheme()
  const tokens = useCompTokens<ScrollbarTokenContract>(
    SCROLLBAR_TOKEN_NAME,
    SCROLLBAR_TOKENS,
  )
  const shortOffset = signal(0)
  const shortVisible = signal(false)
  const focused = signal(false)
  // Non-square frame probes: the cross-axis end edge is the bug surface.
  const frameWidth = signal(300)
  const vThumb = signal('')
  const vTrack = signal('')
  const hThumb = signal('')
  const hTrack = signal('')

  // Interactive rows: the standalone bars' requests and states, and the areas' real offsets.
  const iOffset = signal(0)
  const iLog = signal<number[]>([])
  const iState = signal<ScrollbarThumbInteraction>('idle')
  const fLog = signal<number[]>([])
  const fState = signal<ScrollbarThumbInteraction>('idle')
  const rOffset = signal(0)
  const rLog = signal<number[]>([])
  const dLog = signal<number[]>([])
  const dState = signal<ScrollbarThumbInteraction>('idle')
  const dDisabled = signal(false)
  /** `null`: the area has not scrolled. */
  const areaOffset = () => signal<number | null>(null)
  const iaOffset = areaOffset()
  const iahOffset = areaOffset()
  const ifOffset = areaOffset()
  const isOffset = areaOffset()
  const append = (log: Signal<number[]>, offset: number) =>
    log.set([
      ...log(),
      Math.round(offset),
    ])
  const areaCaption = (offset: Signal<number | null>) =>
    offset() === null
      ? 'none'
      : `${Math.round(offset()!)}`

  return (
    <View class="flex-1 flex-col gap-3 p-4">
      <View testID="sb-area-wrap" style={{ height: 240 }}>
        <ScrollArea
          testID="sb-area"
          scrollbarTestID="sb-bar"
          onFocus={() => focused.set(true)}
          onBlur={() => focused.set(false)}
        >
          <Rows count={30} />
        </ScrollArea>
      </View>
      <Caption testID="sb-focus">
        focus:{focused()
          ? 'yes'
          : 'no'}
      </Caption>

      <View testID="sb-short-wrap" style={{ height: 180 }}>
        <ScrollArea
          testID="sb-short-area"
          scrollbarTestID="sb-short-bar"
          onScroll={e => shortOffset.set(e.offset.y)}
          onScrollbarVisibilityChange={next => shortVisible.set(next)}
        >
          <Rows count={2} />
        </ScrollArea>
      </View>
      <Caption testID="sb-short-caption">
        offset:{Math.round(shortOffset())} visible:{shortVisible()
          ? 'yes'
          : 'no'}
      </Caption>

      {/* ── non-square real-frame probes (cross-axis positioning) ────── */}
      <View
        testID="sb-frame-v-wrap"
        style={{
          width: frameWidth(),
          height: 200,
        }}
      >
        <ScrollArea
          testID="sb-frame-v"
          scrollbarTestID="sb-frame-v-bar"
          trackColor="#00000022"
          onThumbLayout={frame => vThumb.set(frameText(frame))}
          onTrackLayout={frame => vTrack.set(frameText(frame))}
        >
          <Rows count={30} />
        </ScrollArea>
      </View>
      <Caption testID="sb-frame-v-thumb">vthumb:{vThumb()}</Caption>
      <Caption testID="sb-frame-v-track">vtrack:{vTrack()}</Caption>
      <Button label="Widen frame" variant="tonal" onPress={() => frameWidth.set(340)} testID="sb-frame-resize" />

      <View testID="sb-frame-h-wrap" style={{ width: 300, height: 100 }}>
        <ScrollArea
          testID="sb-frame-h"
          horizontal
          scrollbarTestID="sb-frame-h-bar"
          trackColor="#00000022"
          onThumbLayout={frame => hThumb.set(frameText(frame))}
          onTrackLayout={frame => hTrack.set(frameText(frame))}
        >
          <View class="flex-row gap-2 p-2">
            {Array.from({ length: 16 }, (_, i) => (
              <View
                class="h-20 w-24 items-center justify-center border"
                style={{
                  borderRadius: md.sys.shape.corner.medium(),
                  borderColor: md.sys.color.outlineVariant(),
                }}
              >
                <Text>{`Card ${i + 1}`}</Text>
              </View>
            ))}
          </View>
        </ScrollArea>
      </View>
      <Caption testID="sb-frame-h-thumb">hthumb:{hThumb()}</Caption>
      <Caption testID="sb-frame-h-track">htrack:{hTrack()}</Caption>

      {/* Color probe: the token resolver's real mounted values. */}
      <Caption testID="sb-colors">thumb:{withAlpha(tokens.thumb.color(), tokens.thumb.opacity())} track:{tokens.track.color()}</Caption>

      {/* ── interactive: standalone bars over a host the fixture scrolls ── */}
      <View testID="sb-interactive-bars" class="flex-row items-start gap-3">
        <StandaloneBar
          testID="sb-i"
          offset={iOffset}
          onScrollTo={(offset) => {
            // The host scrolls and reports the offset back, as a real one does.
            iOffset.set(offset)
            append(iLog, offset)
          }}
          onThumbInteractionChange={next => iState.set(next)}
        />
        {/* A host that never reports back: its thumb stays where it was. */}
        <StandaloneBar
          testID="sb-f"
          onScrollTo={offset => append(fLog, offset)}
          onThumbInteractionChange={next => fState.set(next)}
        />
        <View class="flex-col gap-1">
          <Caption testID="sb-i-log">{`i-log:${logText(iLog())}`}</Caption>
          <Caption testID="sb-i-state">{`i-state:${iState()}`}</Caption>
          <Caption testID="sb-f-log">{`f-log:${logText(fLog())}`}</Caption>
          <Caption testID="sb-f-state">{`f-state:${fState()}`}</Caption>
        </View>
      </View>
      <View testID="sb-interactive-bars-2" class="flex-row items-start gap-3">
        {/* A right-to-left horizontal track: its offset-0 end is the right one. */}
        <StandaloneBar
          testID="sb-ir"
          horizontal
          direction="rtl"
          offset={rOffset}
          onScrollTo={(offset) => {
            rOffset.set(offset)
            append(rLog, offset)
          }}
        />
        <StandaloneBar
          testID="sb-id"
          disabled={dDisabled}
          onScrollTo={offset => append(dLog, offset)}
          onThumbInteractionChange={next => dState.set(next)}
        />
        <View class="flex-col gap-1">
          <Button
            label="Toggle disabled"
            variant="tonal"
            onPress={() => dDisabled.set(!dDisabled())}
            testID="sb-id-toggle"
          />
          <Caption testID="sb-ir-log">{`r-log:${logText(rLog())}`}</Caption>
          <Caption testID="sb-id-log">{`d-log:${logText(dLog())}`}</Caption>
          <Caption testID="sb-id-state">{`d-state:${dState()}`}</Caption>
        </View>
      </View>

      {/* ── interactive scroll areas: shown at once, faded out, not scrollable ── */}
      <View testID="sb-interactive-areas" class="flex-row items-start gap-3">
        <View style={{ width: 300, height: SHORT }}>
          <ScrollArea
            interactive
            fade={false}
            testID="sb-ia"
            scrollbarTestID="sb-ia-bar"
            onScroll={e => iaOffset.set(e.offset.y)}
          >
            <View style={{ height: LONG }} />
          </ScrollArea>
        </View>
        <View style={{ width: 200, height: 100 }}>
          <ScrollArea
            interactive
            horizontal
            fade={false}
            testID="sb-iah"
            scrollbarTestID="sb-iah-bar"
            onScroll={e => iahOffset.set(e.offset.x)}
          >
            <View style={{ width: LONG }} />
          </ScrollArea>
        </View>
        {/* Fading (the default): the bar starts hidden, and a hidden bar takes no press. */}
        <View style={{ width: 300, height: SHORT }}>
          <ScrollArea
            interactive
            testID="sb-if"
            scrollbarTestID="sb-if-bar"
            onScroll={e => ifOffset.set(e.offset.y)}
          >
            <View style={{ height: LONG }} />
          </ScrollArea>
        </View>
        {/* Content the host cannot scroll: the bar draws but has nothing to move. */}
        <View style={{ width: 300, height: SHORT }}>
          <ScrollArea
            interactive
            scrollable={false}
            fade={false}
            testID="sb-is"
            scrollbarTestID="sb-is-bar"
            onScroll={e => isOffset.set(e.offset.y)}
          >
            <View style={{ height: LONG }} />
          </ScrollArea>
        </View>
        <View class="flex-col gap-1">
          <Caption testID="sb-ia-offset">{`ia-offset:${areaCaption(iaOffset)}`}</Caption>
          <Caption testID="sb-iah-offset">{`iah-offset:${areaCaption(iahOffset)}`}</Caption>
          <Caption testID="sb-if-offset">{`if-offset:${areaCaption(ifOffset)}`}</Caption>
          <Caption testID="sb-is-offset">{`is-offset:${areaCaption(isOffset)}`}</Caption>
        </View>
      </View>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <ScrollbarApp />
  </BaselineTheme>
))
