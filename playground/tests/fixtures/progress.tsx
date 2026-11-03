/**
 * Test fixture for tests/components/progress/progress.test.tsx — mirrors playground/fixtures/switch.tsx: a
 * screen exercising the rebuilt progress indicators across determinate values,
 * the indeterminate↔determinate mode flips, the wavy forms and the hub's `shape`
 * configuration, plus probes bound to the progress token nodes.
 *
 * The indicators are display-only (no press machinery): the interactive rows
 * here are plain press HOSTS (role="button" Views) flipping signals the
 * indicators read — that also proves the flip paths remount the internals (value
 * defined ↔ undefined) without error.
 *
 * EVIDENCE BOUNDARY (same approach as playground/fixtures/switch.tsx): the
 * headless API reads TEXT spans only and the indicators render none (they draw
 * on Canvas) — color assertions run through resolver probes bound to the
 * component's own token nodes, which verify those leaves' values and
 * reactivity, NOT that the real nodes visually update. Probes are queried as
 * `id:<probeID> >> text:<probeID>` (a bare top-level Text testID registers no
 * span range — only nested texts do) and carry every resolved value as the probe
 * text's COLOR — the headless engine does not populate span backgroundColor
 * (verified dead mechanism). Plain rows in flow — no upward
 * overlays, so the scroll-clip rule needs no spacer.
 */

import type { ProgressTokenContract } from '@teages/native-shell-material'
import type { JSX, TextStyle } from 'nsh'

import {
  CircularProgress,
  CircularWavyProgress,
  LinearProgress,
  PROGRESS_TOKENS,
  useCompTokens,
  WavyLinearProgress,
} from '@teages/native-shell-material'
import { mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the header —
 * span backgroundColor is a dead mechanism headlessly). The prop is the
 * consuming `TextStyle["color"]` slot, so a resolved token that carries an
 * AnimatedNode binds unchanged.
 */
function Probe(props: { id: string, color: TextStyle['color'] }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color }}>{props.id}</Text>
    </View>
  )
}

/**
 * A press host: a plain button-shaped View that flips its signal (the
 * indicators themselves take no presses).
 */
function Toggle(props: { id: string, label: string, onPress: () => void }) {
  return (
    <View
      testID={props.id}
      role="button"
      onPress={props.onPress}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 9999,
        backgroundColor: '#e8def8',
      }}
    >
      <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>{props.label}</Text>
    </View>
  )
}

/**
 * Determinate linear row: a press cycles the value 25 → 60 → 90 → 100 →
 * 0 %, captioning each step (the flip through 1 also proves the
 * value<1-only stop dot/track guards).
 */
function LinearDetRow() {
  const values = [0.25, 0.6, 0.9, 1, 0]
  const i = signal(0)
  const pct = () => Math.round(values[i()] * 100)
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <Toggle
        id="cycle-linear-det"
        label="cycle"
        onPress={() => i.set((i() + 1) % values.length)}
      />
      <LinearProgress value={values[i()]} testID="linear-det" />
      <Text testID="caption-linear-det" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`linear-det: ${pct()}%`}
      </Text>
    </View>
  )
}

/**
 * Indeterminate↔determinate mode row (any form): the flip remounts the
 * internals (value defined ↔ undefined) live.
 */
function ModeRow(props: {
  id: string
  on: () => JSX.Element
  off: () => JSX.Element
  onLabel: string
  offLabel: string
}) {
  const on = signal(false)
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <Toggle
        id={`toggle-${props.id}`}
        label="toggle"
        onPress={() => on.set(!on())}
      />
      {on()
        ? props.on()
        : props.off()}
      <Text testID={`caption-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`${props.id}: ${on()
          ? props.onLabel
          : props.offLabel}`}
      </Text>
    </View>
  )
}

function ProgressDemoApp() {
  // The indicators' own token tree, bound in this fixture body exactly as the
  // components bind it (the probes then read the same resolved values).
  const tokens = useCompTokens<ProgressTokenContract>('progressIndicator', PROGRESS_TOKENS)
  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 18, padding: 16 }}>
        {/* Interactive rows (real press hosts flipping signals) */}
        <LinearDetRow />
        <ModeRow
          id="linear-mode"
          onLabel="indeterminate"
          offLabel="determinate"
          on={() => <LinearProgress testID="linear-mode" />}
          off={() => <LinearProgress value={0.42} testID="linear-mode" />}
        />
        <ModeRow
          id="circular-mode"
          onLabel="indeterminate"
          offLabel="determinate"
          on={() => <CircularProgress testID="circular-mode" />}
          off={() => <CircularProgress value={0.75} testID="circular-mode" />}
        />
        <ModeRow
          id="wavy-linear-mode"
          onLabel="50%"
          offLabel="indeterminate"
          on={() => <WavyLinearProgress value={0.5} testID="wavy-linear-mode" />}
          off={() => <WavyLinearProgress testID="wavy-linear-mode" />}
        />
        <ModeRow
          id="wavy-ring-mode"
          onLabel="60%"
          offLabel="indeterminate"
          on={() => <CircularWavyProgress indeterminate={false} value={0.6} testID="wavy-ring-mode" />}
          off={() => <CircularWavyProgress testID="wavy-ring-mode" />}
        />

        {/* Static configuration rows (hub Shape axis; mounted for the
            no-crash proof + future CDP probing) */}
        <LinearProgress value={0.7} shape="wavy" testID="linear-shape-wavy" />
        <CircularProgress shape="wavy" testID="circular-shape-wavy" />
        <LinearProgress value={0} testID="linear-zero" />
        <LinearProgress value={1} testID="linear-full" />

        {/* Resolver probes — the merged common color set (active
            indicator / track / stop indicator per the hub rows) */}
        <Probe id="probe-active" color={tokens.activeIndicator.color()} />
        <Probe id="probe-track" color={tokens.track.color()} />
        <Probe id="probe-stop" color={tokens.stopIndicator.color()} />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <ProgressDemoApp />
  </BaselineTheme>
))
