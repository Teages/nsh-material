/**
 * Test fixture for the tests/components/slider/ suites — mirrors playground/fixtures/radio.tsx: a
 * screen exercising the rebuilt Slider — drag/seek value cycles with change
 * COUNTERS, step-grid snapping (including the non-divisible-range top), range
 * mode with slot-crossing, disabled gating, the labeled value indicator, the
 * five Expressive sizes, the stops configuration, the inset icon, the
 * centered variant, the thumb/track render slots (their TEXT reads the live
 * slot state), and the resolver probes. The VERTICAL rows live OUTSIDE the
 * Scroll: a vertical slider claims vertical intent, which the surrounding
 * Scroll would otherwise win (slider.tsx header note) — horizontal rows stay
 * inside it.
 *
 * EVIDENCE BOUNDARY (same approach as playground/fixtures/radio.tsx): the
 * headless API reads TEXT spans only, and the slider's track, handle, stops and
 * gap segments are View-drawn — no span carries them — so color assertions run
 * through fixture probes bound to the component's own `sliderColors` RESOLVER
 * and verify the RESOLVER's values and reactivity, NOT the rendered visuals
 *. Probes
 * are queried as `id:<probeID> >> text:<probeID>` (a bare top-level Text testID
 * registers no span range — only nested texts do) and carry every resolved value
 * as the probe text's COLOR — the headless engine does not populate
 * spanStyle().backgroundColor (verified dead mechanism). The one
 * headless-readable surface the new slots add: caller content inside a slot may
 * render TEXT, so the slot state itself (fraction, and through it the value)
 * is pinned directly.
 *
 * GEOMETRY NOTE: every drag assertion uses clamping drags (±400/800pt, far past
 * the track) or the center tap-seek, so the asserted values are exact regardless
 * of the headless screen width; the one directional drag (+30pt from center)
 * asserts a window (51..60) that holds for any plausible fixture width ≥ 300pt.
 */

import type { SliderOrientation, SliderSize, SliderTokenContract } from '@teages/native-shell-material'
import type { TextStyle, YNode } from 'nsh'

import { Slider, SLIDER_TOKENS, sliderColors, SliderThumb, useCompTokens } from '@teages/native-shell-material'
import { effect, mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the header —
 * span backgroundColor is a dead mechanism headlessly).
 */
function Probe(props: { id: string, color: TextStyle['color'] }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color }}>{props.id}</Text>
    </View>
  )
}

/**
 * One caption line (plain black — the value under test is the STRING,
 * never the style).
 */
function Caption(props: { id: string, text: string }) {
  return (
    <Text testID={props.id} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
      {props.text}
    </Text>
  )
}

/**
 * A single-value slider with a caption + a change COUNTER (the counter
 * pins the continuous reporting: a multi-frame drag must report many
 * times, a single seek tap exactly once).
 */
function ValueRow(props: {
  id: string
  min?: number
  max?: number
  step?: number
  initial: number
  labeled?: boolean
  stops?: boolean
  size?: SliderSize
  insetIcon?: Parameters<typeof Slider>[0]['insetIcon']
  centered?: boolean
  thumb?: Parameters<typeof Slider>[0]['thumb']
  track?: Parameters<typeof Slider>[0]['track']
  disabled?: boolean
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
        labeled={props.labeled}
        stops={props.stops}
        size={props.size}
        insetIcon={props.insetIcon}
        centered={props.centered}
        thumb={props.thumb}
        track={props.track}
        disabled={props.disabled}
        accessibilityLabel={`row ${props.id}`}
        testID={`slider-${props.id}`}
      />
      <Caption id={`value-${props.id}`} text={`${props.id} value: ${value()}`} />
      <Caption id={`picks-${props.id}`} text={`${props.id} picks: ${picks()}`} />
    </View>
  )
}

/**
 * The inset-icon observable (the GAP-2 evidence channel): the library's
 * name path renders a `<Icon>` Canvas, which exposes no frame, so a caller
 * ELEMENT inset icon replaces it here — the slot returns the element as-is
 * and the library's absolute host positions it inside the track, so this
 * View's `onLayout` reports the REAL slot geometry (its own 24×24 box and,
 * through `origin.y`, the size row's track height centering it: 16 on the
 * l row's 56dp track, 36 on the xl row's 96dp track). The caption texts
 * inside it prove the element is composited in the rendered track. The
 * element owns its size (24); the library's 24/32dp NAME-icon size and the
 * 6/8dp leading padding remain data-pinned (no headless channel for the
 * Canvas or the host origin).
 */
function InsetIconProbe(props: { id: string }) {
  const frame = signal('')
  return (
    <View
      onLayout={e =>
        frame.set(
          `${Math.round(e.size.width)}x${Math.round(e.size.height)}@${Math.round(e.origin.x)},${Math.round(e.origin.y)}`,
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
 * A VERTICAL slider row (outside the Scroll — see the header): the
 * component's vertical root fills this fixed-height cell.
 */
function VerticalRow(props: {
  id: string
  initial: number
  min?: number
  max?: number
  centered?: boolean
  topToBottom?: boolean
}) {
  const value = signal(props.initial)
  const picks = signal(0)
  return (
    <View style={{ flexDirection: 'column', height: 260, width: 88 }}>
      <View style={{ flex: 1 }}>
        <Slider
          value={value()}
          min={props.min}
          max={props.max}
          centered={props.centered}
          orientation="vertical"
          topToBottom={props.topToBottom}
          onChange={(next) => {
            value.set(next)
            picks.update(n => n + 1)
          }}
          accessibilityLabel={`row ${props.id}`}
          testID={`slider-${props.id}`}
        />
      </View>
      <Caption id={`value-${props.id}`} text={`${props.id} value: ${value()}`} />
      <Caption id={`picks-${props.id}`} text={`${props.id} picks: ${picks()}`} />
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
  let anchor: YNode | undefined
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
                onLayout={b => frame.set(`${Math.round(b.size.width)}x${Math.round(b.size.height)}`)}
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

/** A range slider (value + value2) reporting through onChangeRange. */
function RangeRow(props: { id: string, initial: [number, number] }) {
  const range = signal(props.initial)
  const picks = signal(0)
  return (
    <View style={{ flexDirection: 'column', rowGap: 4 }}>
      <Slider
        value={range()[0]}
        value2={range()[1]}
        min={0}
        max={100}
        onChangeRange={(next) => {
          range.set(next)
          picks.update(n => n + 1)
        }}
        accessibilityLabel={`row ${props.id}`}
        testID={`slider-${props.id}`}
      />
      <Caption id={`value-${props.id}`} text={`${props.id} range: ${range()[0]}..${range()[1]}`} />
      <Caption id={`picks-${props.id}`} text={`${props.id} picks: ${picks()}`} />
    </View>
  )
}

function SliderDemoApp() {
  // The resolver is called inside the JSX attribute expressions below (a
  // body-level resolved VALUE would freeze at mount — reactivity.md: bodies
  // run once); the theme-switch test relies on it. The token tree is bound
  // here, in the body, and passed to every resolver read.
  const tokens = useCompTokens<SliderTokenContract>('slider', SLIDER_TOKENS)
  const sc = (state: Parameters<typeof sliderColors>[0] = {}) =>
    sliderColors(state, tokens)
  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <Scroll style={{ flex: 1 }}>
        <View style={{ flexDirection: 'column', rowGap: 14, padding: 16 }}>
          {/* Drag/seek cycles: clamp-drags land exact values; the counter
              pins continuous reporting. Initial 10 → center tap seeks 50. */}
          <ValueRow id="main" initial={10} />

          {/* Step-grid snapping on a NON-DIVISIBLE range: min 0 max 10
              step 3 tops out at 9, never 10 (clampStep's grid rule). */}
          <ValueRow id="step" min={0} max={10} step={3} initial={3} />

          {/* Range mode: both handles MOUNTED on one value (80..80) — a
              grab anywhere ties nearestEnd exactly and takes slot 0, which
              then crosses slot 1; the next gesture picks the strictly
              nearest end. Reports stay in slot order. */}
          <RangeRow id="range" initial={[80, 80]} />

          {/* Disabled: takes no presses, keeps its value. */}
          <ValueRow id="off" initial={40} disabled />

          {/* The labeled value indicator (visual: the bubble shows while a
              drag is in flight). */}
          <ValueRow id="labeled" initial={30} labeled />

          {/* The five Expressive sizes (xs default … xl). */}
          <ValueRow id="size-xs" initial={50} size="xs" />
          <ValueRow id="size-s" initial={50} size="s" />
          <ValueRow id="size-m" initial={50} size="m" />
          <ValueRow id="size-l" initial={50} size="l" />
          <ValueRow id="size-xl" initial={50} size="xl" />

          {/* The stops configuration (a dot per step-grid value). */}
          <ValueRow id="stops" min={0} max={100} step={10} initial={50} stops />

          {/* The inset icon (standard sliders, sizes m+). The NAME path
              (the library's own 24dp Icon) is the catalog configuration;
              the element rows below expose its real slot geometry. */}
          <ValueRow id="icon" initial={50} size="l" insetIcon="add" />
          <ValueRow id="icon-el-l" initial={50} size="l" insetIcon={<InsetIconProbe id="inset-l" />} />
          <ValueRow id="icon-el-xl" initial={50} size="xl" insetIcon={<InsetIconProbe id="inset-xl" />} />
          {/* Gating rows: xs/s have no inset-icon token rows, and a
              CENTERED slider must not show one (guidelines don't-use). */}
          <ValueRow id="icon-el-s" initial={50} size="s" insetIcon={<InsetIconProbe id="inset-s" />} />
          <ValueRow
            id="icon-el-centered"
            initial={50}
            size="l"
            centered
            insetIcon={<InsetIconProbe id="inset-centered" />}
          />

          {/* The centered variant: the fill grows from the MIDDLE of a
              positive-and-negative range (guidelines; androidx
              CenteredTrack). Initial -25 → clamp-drags reach both ends,
              the center tap lands on 0. */}
          <ValueRow id="centered" min={-50} max={50} initial={-25} centered />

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

          {/* Both slots at once (custom track AND thumb): the track paints
              its own fill from the live fraction; the thumb composes the
              EXPORTED default bar (SliderThumb — androidx
              SliderDefaults.Thumb) under a label, so mounting it here is
              the headless-readable proof the composition path works. */}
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

          {/* Resolver probes — enabled and disabled rows (see the header's
              evidence boundary): every resolved value rides the probe
              text's COLOR. */}
          <Probe id="probe-en-activeTrack" color={sc().activeTrack} />
          <Probe id="probe-en-inactiveTrack" color={sc().inactiveTrack} />
          <Probe id="probe-en-handle" color={sc().handle} />
          <Probe id="probe-en-stopActive" color={sc().stopActive} />
          <Probe id="probe-en-stopInactive" color={sc().stopInactive} />
          <Probe id="probe-en-indicatorContainer" color={sc().valueIndicatorContainer} />
          <Probe id="probe-en-indicatorText" color={sc().valueIndicatorText} />
          <Probe id="probe-off-activeTrack" color={sc({ disabled: true }).activeTrack} />
          <Probe id="probe-off-inactiveTrack" color={sc({ disabled: true }).inactiveTrack} />
          <Probe id="probe-off-handle" color={sc({ disabled: true }).handle} />
          <Probe id="probe-off-stopActive" color={sc({ disabled: true }).stopActive} />
          <Probe id="probe-off-stopInactive" color={sc({ disabled: true }).stopInactive} />
        </View>
      </Scroll>

      {/* The VERTICAL rows (see the header — outside the Scroll so the
          vertical drags reach the sliders): the hub's default reads
          "zero at the bottom" (up = max); topToBottom flips; the third
          row is the vertical centered variant. The FlipRow is here too:
          its runtime orientation flips must survive outside a Scroll in
          BOTH phases. */}
      <View style={{
        flexDirection: 'row',
        columnGap: 24,
        paddingHorizontal: 16,
        paddingVertical: 8,
      }}
      >
        <VerticalRow id="vertical" initial={30} />
        <VerticalRow id="vertical-ttb" initial={30} topToBottom />
        <VerticalRow id="vertical-centered" initial={0} min={-50} max={50} centered />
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
