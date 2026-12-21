/**
 * Test fixture for the Slider suites — what the sliders playground cannot
 * hold: the thumb and track slots' live state (read through the caller's own
 * TEXT), the inset-icon slot's real geometry and gating (an element inside
 * the library's absolute host, whose onLayout is the only frame channel), the
 * runtime orientation flip (the mounted bar's laid-out frame and the thumb
 * anchor's page position) and the keyboard walk's Tab order (one row per
 * stop). The prop combinations are
 * tests/components/slider/slider-playground.test.tsx's, driven through
 * `playgrounds/sliders/`.
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `tools/screenshots/`'s to show, not asserted.
 */

import type { ViewRef } from 'nsh'
import type { SliderOrientation, SliderSize, SliderTokenContract } from '../../src/index'

import { effect, mount, Scroll, signal, Text, View } from 'nsh'
import { Slider, SLIDER_TOKENS, sliderColors, SliderThumb, useCompTokens } from '../../src/index'
import { BaselineTheme } from './test-theme'

/** One caption line (plain black — the value under test is the STRING, never the style). */
function Caption(props: { id: string, text: string }) {
  return (
    <Text testID={props.id} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
      {props.text}
    </Text>
  )
}

/**
 * A single-value slider with a caption and a change COUNTER (the counter pins
 * continuous reporting: a multi-frame drag reports many times, a single seek
 * exactly once).
 */
function ValueRow(props: {
  id: string
  min?: number
  max?: number
  step?: number
  initial: number
  size?: SliderSize
  insetIcon?: Parameters<typeof Slider>[0]['insetIcon']
  centered?: boolean
  thumb?: Parameters<typeof Slider>[0]['thumb']
  track?: Parameters<typeof Slider>[0]['track']
}) {
  const value = signal(props.initial)
  const picks = signal(0)
  return (
    <View style={{ flexDirection: 'column', rowGap: 4 }}>
      <Slider
        value={value()}
        min={props.min}
        max={props.max}
        step={props.step}
        onChange={(next) => {
          value.set(next)
          picks.update(n => n + 1)
        }}
        size={props.size}
        insetIcon={props.insetIcon}
        centered={props.centered}
        thumb={props.thumb}
        track={props.track}
        accessibilityLabel={`row ${props.id}`}
        testID={`slider-${props.id}`}
      />
      <Caption id={`value-${props.id}`} text={`${props.id} value: ${value()}`} />
      <Caption id={`picks-${props.id}`} text={`${props.id} picks: ${picks()}`} />
    </View>
  )
}

/**
 * The inset-icon observable: the library's name path renders an `<Icon>`
 * Canvas, which exposes no frame, so a caller ELEMENT inset icon replaces it
 * here — the slot returns the element as-is and the library's absolute host
 * positions it inside the track, so this View's `onLayout` reports the REAL
 * slot geometry (its own 24×24 box and, through `origin.y`, the size row's
 * track height centering it: 16 on the l row's 56dp track, 36 on the xl
 * row's 96dp track). The caption texts inside it prove the element is
 * composited in the rendered track. The element owns its size (24); the
 * library's 24/32dp NAME-icon size and the 6/8dp leading padding remain
 * data-pinned (no headless channel for the Canvas or the host origin).
 */
function InsetIconProbe(props: { id: string }) {
  const frame = signal('')
  return (
    <View
      onLayout={({ bounds: b }) =>
        frame.set(
          `${Math.round(b.size.width)}x${Math.round(b.size.height)}@${Math.round(b.origin.x)},${Math.round(b.origin.y)}`,
        )}
      style={{
        width: 24,
        height: 24,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text testID={`${props.id}-label`} style={{ fontSize: 8, lineHeight: 10, color: '#000000' }}>
        {props.id}
      </Text>
      <Text testID={`${props.id}-frame`} style={{ fontSize: 8, lineHeight: 10, color: '#000000' }}>
        {frame()}
      </Text>
    </View>
  )
}

/**
 * The runtime-flip probe: ONE mounted slider whose orientation flips
 * horizontal ↔ vertical at runtime. Its thumb slot mounts the DEFAULT bar
 * (SliderThumb) itself and reads TWO real layout observations: the bar's
 * own laid-out frame (onLayout → `flip frame: WxH` — 4×44 horizontal,
 * 44×4 vertical: the mounted instance's structure swap) and the wrapping
 * anchor's PAGE position (measure() → `flip pos: X,Y` — the y rides the
 * value along the vertical axis). The effect re-measures whenever the
 * orientation or the value moves (it reads both signals).
 */
function FlipRow() {
  const orientation = signal<SliderOrientation>('horizontal')
  const value = signal(50)
  const frame = signal('measuring')
  const pos = signal('measuring')
  let anchor: ViewRef | undefined
  const seq = { n: 0 }
  effect(() => {
    orientation()
    value()
    const s = ++seq.n
    void anchor?.measure().then((m) => {
      // Only the LATEST measure may write (a slower stale resolution must
      // not overwrite the newest frame — the ValueIndicator's seq guard).
      if (!m || s !== seq.n)
        return
      pos.set(
        `${Math.round(m.pagePosition.x)},${Math.round(m.pagePosition.y)}`,
      )
    })
  })
  return (
    <View style={{
      flexDirection: 'column',
      rowGap: 4,
      width: 220,
      height: 240,
    }}
    >
      <View style={{ flex: 1 }}>
        <Slider
          value={value()}
          orientation={orientation()}
          testID="slider-flip"
          thumb={s => (
            <View
              ref={node => (anchor = node)}
              style={{
                width: '100%',
                height: '100%',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <SliderThumb
                state={s}
                onLayout={({ bounds: b }) => frame.set(`${Math.round(b.size.width)}x${Math.round(b.size.height)}`)}
              />
            </View>
          )}
          onChange={next => value.set(next)}
          accessibilityLabel="flip row"
        />
      </View>
      <Caption id="flip-frame" text={`flip frame: ${frame()}`} />
      <Caption id="flip-pos" text={`flip pos: ${pos()}`} />
      <Caption id="flip-value" text={`flip value: ${value()}`} />
      <View
        role="button"
        testID="flip-toggle"
        onPress={() =>
          orientation.set(orientation() === 'horizontal'
            ? 'vertical'
            : 'horizontal')}
        style={{ paddingVertical: 8 }}
      >
        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          Flip orientation
        </Text>
      </View>
    </View>
  )
}

/** A range slider (value + value2) whose two thumbs are the keyboard's Tab stops. */
function RangeRow(props: { id: string, initial: [number, number] }) {
  const range = signal(props.initial)
  return (
    <View style={{ flexDirection: 'column', rowGap: 4 }}>
      <Slider
        value={range()[0]}
        value2={range()[1]}
        min={0}
        max={100}
        onChangeRange={next => range.set(next)}
        accessibilityLabel={`row ${props.id}`}
        testID={`slider-${props.id}`}
      />
      <Caption id={`value-${props.id}`} text={`${props.id} range: ${range()[0]}..${range()[1]}`} />
    </View>
  )
}

function SliderDemoApp() {
  // The resolver is called inside the JSX attribute expressions below (a
  // body-level resolved VALUE would freeze at mount — reactivity.md: bodies
  // run once). The token tree is bound here, in the body, and passed to every
  // resolver read.
  const tokens = useCompTokens<SliderTokenContract>('slider', SLIDER_TOKENS)
  const sc = (state: Parameters<typeof sliderColors>[0] = {}) =>
    sliderColors(state, tokens)
  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <Scroll style={{ flex: 1 }}>
        <View style={{ flexDirection: 'column', rowGap: 14, padding: 16 }}>
          {/* The keyboard walk's first two stops (page keys, space). */}
          <ValueRow id="main" initial={10} />

          {/* The step slider (0..10 step 3, initial 3): the page-key grid. */}
          <ValueRow id="step" min={0} max={10} step={3} initial={3} />

          {/* Range mode: both handles MOUNTED on one value (80..80) — the two
              thumbs are the walk's next stops. */}
          <RangeRow id="range" initial={[80, 80]} />

          {/* The inset icon (standard sliders, sizes m+). The NAME path (the
              library's own 24dp Icon) is what `playgrounds/sliders/` uses;
              the element rows below expose its real slot geometry. */}
          <ValueRow id="icon-el-l" initial={50} size="l" insetIcon={<InsetIconProbe id="inset-l" />} />
          <ValueRow id="icon-el-xl" initial={50} size="xl" insetIcon={<InsetIconProbe id="inset-xl" />} />
          {/* Gating rows: xs/s have no inset-icon token rows, and a CENTERED
              slider must not show one (guidelines don't-use). */}
          <ValueRow id="icon-el-s" initial={50} size="s" insetIcon={<InsetIconProbe id="inset-s" />} />
          <ValueRow
            id="icon-el-centered"
            initial={50}
            size="l"
            centered
            insetIcon={<InsetIconProbe id="inset-centered" />}
          />

          {/* The thumb render slot: the caller's TEXT reads the live slot
              state (fraction 0.05..1.0 → rounded pct follows the drags). */}
          <ValueRow
            id="slot-thumb"
            initial={10}
            thumb={s => (
              <View style={{ width: 56, alignItems: 'center' }}>
                <Text style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>
                  thumb:{Math.round(s.fraction * 100)}
                </Text>
              </View>
            )}
          />

          {/* The track render slot: replaces the whole default track; the
              caller's TEXT reads the live fraction. */}
          <ValueRow
            id="slot-track"
            initial={10}
            track={s => (
              <Text style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>
                track:{Math.round(s.fraction * 100)}
              </Text>
            )}
          />

          {/* A 20dp custom thumb beside a custom track that reads the slot metrics:
              the active bar ends `handleWidth` (half the measured thumb + 6) short
              of the thumb centre, so a measured thumb widens the default gap live. */}
          <ValueRow
            id="slot-20"
            initial={10}
            thumb={() => (
              <View
                testID="thumb-20"
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 10,
                  backgroundColor: '#000000',
                }}
              />
            )}
            track={s => (
              <View style={{ width: '100%', height: '100%', justifyContent: 'center' }}>
                <View style={{ width: '100%', height: s.trackHeight }}>
                  <View style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: `${Math.max(0, Math.min(1, s.fraction)) * 100}%`,
                    paddingRight: s.handleWidth,
                  }}
                  >
                    <View
                      testID="slot-20-active"
                      style={{
                        flex: 1,
                        borderRadius: s.trackCorner.leading,
                        backgroundColor: s.activeTrackColor,
                      }}
                    />
                  </View>
                </View>
                <Text testID="slot-20-metrics" style={{ fontSize: 8, lineHeight: 10, color: '#000000' }}>
                  {`gap ${s.handleWidth} | track ${s.trackHeight} ${s.inactiveTrackHeight} | handle ${s.handleGap} | corner ${s.trackCorner.leading} ${s.trackCorner.trailing} | stop ${s.stopIndicator.size} ${s.stopIndicator.trailingSpace}`}
                </Text>
              </View>
            )}
          />

          {/* No thumb slot: the default 4dp bar keeps the gap (4 / 2 + 6 = 8). */}
          <ValueRow
            id="slot-default"
            initial={10}
            track={s => (
              <Text testID="slot-default-gap" style={{ fontSize: 8, lineHeight: 10, color: '#000000' }}>
                {`gap ${s.handleWidth}`}
              </Text>
            )}
          />

          {/* Both slots at once (custom track AND thumb): the track paints
              its own fill from the live fraction; the thumb composes the
              EXPORTED default bar (SliderThumb — androidx
              SliderDefaults.Thumb) under a label, so mounting it here is the
              headless-readable proof the composition path works. */}
          <ValueRow
            id="slot-both"
            initial={10}
            track={s => (
              <View style={{ flex: 1, justifyContent: 'center' }}>
                <View style={{ height: 8, borderRadius: 4, backgroundColor: sc().inactiveTrack }}>
                  <View
                    style={{
                      width: `${Math.max(0, Math.min(1, s.fraction)) * 100}%`,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: sc().activeTrack,
                    }}
                  />
                </View>
              </View>
            )}
            thumb={s => (
              <View
                style={{
                  width: 56,
                  height: 60,
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                }}
              >
                <Text style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>
                  both:{Math.round(s.fraction * 100)}
                </Text>
                <SliderThumb state={s} />
              </View>
            )}
          />
        </View>
      </Scroll>

      {/* The runtime flip lives outside the Scroll: its drags must reach the
          slider in BOTH phases. */}
      <View style={{
        flexDirection: 'row',
        columnGap: 24,
        paddingHorizontal: 16,
        paddingVertical: 8,
      }}
      >
        <FlipRow />
      </View>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <SliderDemoApp />
  </BaselineTheme>
))
