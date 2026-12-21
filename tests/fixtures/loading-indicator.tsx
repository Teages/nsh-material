/**
 * Test fixture for tests/components/loading-indicator/loading-indicator.test.tsx — the
 * caller-owned flows the playground cannot hold: the plain/contained variant flip on one
 * shared JSX slot, the footprint cycle (with out-of-range requests for the clamp), the
 * caller's label on the announced node, and the determinate rows — the optional `progress`
 * prop's static Circle → SoftBurst impl plus the mode flip on that same slot. The platform
 * mount branches are the playground's
 * (`tests/components/loading-indicator/loading-indicator-playground.test.tsx`).
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `tools/screenshots/`'s to show, not asserted.
 */

import { mount, Scroll, signal, Text, View } from 'nsh'
import {
  ContainedLoadingIndicator,
  LoadingIndicator,
} from '../../src/index'
import { BaselineTheme } from './test-theme'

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
 * The footprint cycle, ending OUT of the guidelines' 24–240 range both
 * ways: the captions report the REQUESTED size; the applied clamp
 * (24..240) is engine-side geometry, pinned through the design data test +
 * inspection (see the header's evidence boundary).
 */
const SIZE_CYCLE = [48, 96, 24, 300, 8]

function LoadingIndicatorDemoApp() {
  // The variant flip (plain ⇄ contained) and the footprint cycle, both
  // driven by presses so the headless test exercises prop changes
  // re-resolving the render (the reactive rule: bodies run once).
  const contained = signal(false)
  const sizeStep = signal(0)
  // Determinate rows (additive — the androidx determinate overload): the
  // shared progress signal steps 0.4 → 0.6 → 0.8 → 1 → 0.1; the mode
  // signal flips ONE slot between progress-given (determinate impl) and
  // undefined (the looping impl) so the test exercises the JSX-expression
  // mode branch (bodies run once — the reactive rule).
  const progress = signal(0.4)
  const modeDeterminate = signal(true)
  // The resolver takes the component token tree as a REQUIRED parameter: the
  // fixture binds the same tree the component binds in its body, and the
  // leaves are read inside the JSX attribute expressions below (a body-level
  // resolved color would freeze at mount — reactivity.md: bodies run once);
  // the theme-switch test rides these.
  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 14, padding: 16 }}>
        {/* The variant flip: one press toggles plain ⇄ contained (the
            indicator testID persists across the flip so `shows` pins the
            remount). */}
        <View
          role="button"
          testID="variant-toggle"
          onPress={() => contained.set(!contained())}
          style={{ padding: 8 }}
        >
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {`flip variant (now: ${contained()
              ? 'contained'
              : 'plain'})`}
          </Text>
        </View>
        <Caption
          id="caption-variant"
          text={`variant: ${contained()
            ? 'contained'
            : 'plain'}`}
        />
        <View testID="indicator-slot">
          {contained()
            ? (
                <ContainedLoadingIndicator
                  size={SIZE_CYCLE[sizeStep()]}
                  accessibilityLabel="loading demo data"
                  testID="demo-indicator"
                />
              )
            : (
                <LoadingIndicator
                  size={SIZE_CYCLE[sizeStep()]}
                  accessibilityLabel="loading demo data"
                  testID="demo-indicator"
                />
              )}
        </View>

        {/* The footprint cycle: each press advances 48 → 96 → 24 → 300 →
            8 → 48 (the last two request outside the 24–240 range; the
            component clamps — see the header). */}
        <View
          role="button"
          testID="size-step"
          onPress={() => sizeStep.update(n => (n + 1) % SIZE_CYCLE.length)}
          style={{ padding: 8 }}
        >
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            step size
          </Text>
        </View>
        <Caption id="caption-size" text={`size: ${SIZE_CYCLE[sizeStep()]}`} />

        {/* Determinate rows (the androidx determinate overload — the
            optional `progress` prop): the morph freezes AT the value (no
            timeline runs in that mode); the frozen Circle → SoftBurst
            geometry and the −180°·progress rotation are pinned through
            the exported pure helpers (see the header — spans only). The
            a11y VALUE (clamp01 → 0..100) rides the same policy. */}
        <View
          role="button"
          testID="progress-step"
          onPress={() => progress.update(v => (v >= 0.95
            ? 0.1
            : Math.round((v + 0.2) * 100) / 100))}
          style={{ padding: 8 }}
        >
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>step progress</Text>
        </View>
        <Caption id="caption-progress" text={`progress: ${progress()}`} />
        <LoadingIndicator progress={progress()} testID="demo-determinate" />
        <ContainedLoadingIndicator progress={progress()} testID="demo-determinate-contained" />

        {/* The mode flip on ONE shared slot: progress given → the static
            determinate impl; undefined → the looping impl remounts. */}
        <View
          role="button"
          testID="mode-toggle"
          onPress={() => modeDeterminate.set(!modeDeterminate())}
          style={{ padding: 8 }}
        >
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {`flip mode (now: ${modeDeterminate()
              ? 'determinate'
              : 'indeterminate'})`}
          </Text>
        </View>
        <Caption
          id="caption-mode"
          text={`mode: ${modeDeterminate()
            ? 'determinate'
            : 'indeterminate'}`}
        />
        {modeDeterminate()
          ? (
              <LoadingIndicator progress={0.5} testID="demo-mode" />
            )
          : (
              <LoadingIndicator testID="demo-mode" />
            )}
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <LoadingIndicatorDemoApp />
  </BaselineTheme>
))
