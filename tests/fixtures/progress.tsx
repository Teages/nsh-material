/**
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `tools/screenshots/`'s to show, not asserted.
 *
 * The indicators are display-only (no press machinery): the interactive rows
 * here are plain press HOSTS (role="button" Views) flipping signals the
 * indicators read. The indeterminate↔determinate flip every form shares is the
 * playground's (`tests/components/progress/progress-playground.test.tsx`); this
 * fixture keeps what a playground cannot hold — a press host's own value cycle
 * and the caller's label on the announced node.
 */

import type { JSX } from 'nsh'

import { mount, Scroll, signal, Text, View } from 'nsh'
import {
  CircularProgress,
  LinearProgress,
  WavyLinearProgress,
} from '../../src/index'
import { BaselineTheme } from './test-theme'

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
          off={() => <LinearProgress value={0.42} accessibilityLabel="Loading news article" testID="linear-mode" />}
        />
        <ModeRow
          id="wavy-linear-mode"
          onLabel="50%"
          offLabel="indeterminate"
          on={() => <WavyLinearProgress value={0.5} accessibilityLabel="Refreshing page" testID="wavy-linear-mode" />}
          off={() => <WavyLinearProgress testID="wavy-linear-mode" />}
        />

        {/* Static configuration rows (hub Shape axis; mounted for the
            no-crash proof; `tools/screenshots/` shows them) */}
        <LinearProgress value={0.7} shape="wavy" testID="linear-shape-wavy" />
        <CircularProgress shape="wavy" testID="circular-shape-wavy" />
        <LinearProgress value={0} testID="linear-zero" />
        <LinearProgress value={1} testID="linear-full" />

        {/* Embedded form: the active indicator takes the host's content
            color and the track is removed (accessibility.md §Contrast). */}
        <View
          testID="linear-embedded-host"
          style={{
            width: 180,
            height: 48,
            borderRadius: 24,
            paddingHorizontal: 16,
            justifyContent: 'center',
            backgroundColor: '#6750a4',
          }}
        >
          <LinearProgress
            value={0.4}
            color="#ffffff"
            trackColor={null}
            accessibilityLabel="Embedded progress"
            testID="linear-embedded"
          />
        </View>
        <View
          testID="linear-embedded-indeterminate-host"
          style={{
            width: 180,
            height: 48,
            borderRadius: 24,
            paddingHorizontal: 16,
            justifyContent: 'center',
            backgroundColor: '#6750a4',
          }}
        >
          <LinearProgress
            color="#ffffff"
            trackColor={null}
            accessibilityLabel="Embedded loading"
            testID="linear-embedded-indeterminate"
          />
        </View>
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <ProgressDemoApp />
  </BaselineTheme>
))
