/**
 * Test fixture for tests/components/scrollbar/scrollbar.test.tsx — the real-scroll ScrollArea.
 * Long content overflows and drives the scrollbar; short content fits and
 * draws none. Captions echo the REAL ScrollEvent offset/content/viewport
 * and the scrollbar's effective visibility, so the headless suite can
 * assert the fade state without reading View opacity.
 */

import type { Bounds } from 'nsh'
import type { ScrollbarTokenContract } from '../../src/index'

import { mount, signal, Text, View } from 'nsh'
import {
  Button,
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

function ScrollbarApp() {
  const md = useMaterialTheme()
  const tokens = useCompTokens<ScrollbarTokenContract>(
    SCROLLBAR_TOKEN_NAME,
    SCROLLBAR_TOKENS,
  )
  const offset = signal(0)
  const content = signal(0)
  const viewport = signal(0)
  const barVisible = signal(false)
  const shortOffset = signal(0)
  const shortVisible = signal(false)
  const alwaysOffset = signal(0)
  const alwaysVisible = signal(false)
  const horizontalOffset = signal(0)
  const horizontalVisible = signal(false)
  const focused = signal(false)
  // Non-square frame probes: the cross-axis end edge is the bug surface.
  const frameWidth = signal(300)
  const vThumb = signal('')
  const vTrack = signal('')
  const hThumb = signal('')
  const hTrack = signal('')

  return (
    <View class="flex-1 flex-col gap-3 p-4">
      <View testID="sb-area-wrap" style={{ height: 240 }}>
        <ScrollArea
          testID="sb-area"
          scrollbarTestID="sb-bar"
          onFocus={() => focused.set(true)}
          onBlur={() => focused.set(false)}
          onMetricsChange={(metrics) => {
            offset.set(metrics.offset)
            content.set(metrics.contentSize)
            viewport.set(metrics.viewportSize)
          }}
          onScrollbarVisibilityChange={next => barVisible.set(next)}
        >
          <Rows count={30} />
        </ScrollArea>
      </View>
      <Caption testID="sb-caption">
        offset:{Math.round(offset())} content:{Math.round(content())} viewport:{Math.round(viewport())} visible:
        {barVisible()
          ? 'yes'
          : 'no'}
      </Caption>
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

      <View testID="sb-horizontal-wrap" style={{ height: 100 }}>
        <ScrollArea
          testID="sb-horizontal"
          horizontal
          scrollbarTestID="sb-horizontal-bar"
          onScroll={e => horizontalOffset.set(e.offset.x)}
          onScrollbarVisibilityChange={next => horizontalVisible.set(next)}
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
      <Caption testID="sb-horizontal-caption">
        offset:{Math.round(horizontalOffset())} visible:{horizontalVisible()
          ? 'yes'
          : 'no'}
      </Caption>

      <View testID="sb-always-wrap" style={{ height: 200 }}>
        <ScrollArea
          testID="sb-always-area"
          scrollbarTestID="sb-always-bar"
          fade={false}
          onScroll={e => alwaysOffset.set(e.offset.y)}
          onScrollbarVisibilityChange={next => alwaysVisible.set(next)}
        >
          <Rows count={30} />
        </ScrollArea>
      </View>
      <Caption testID="sb-always-caption">
        always offset:{Math.round(alwaysOffset())} visible:{alwaysVisible()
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
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <ScrollbarApp />
  </BaselineTheme>
))
