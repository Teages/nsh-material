/**
 * Test fixture for tests/components/segmented-button/segmented-button.test.tsx — a screen exercising the
 * rebuilt SegmentedButton across selection semantics (single + multiple),
 * the disabled state, the icon contract and presses. Lives in tests/fixtures/.
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `screenshots/`'s to show, not asserted.
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `screenshots/`'s to show, not asserted.
 */

import type { SegmentedButtonOption, SegmentedButtonTokenContract } from '../../src/index'

import { colorScheme, mount, Scroll, signal, Text, View } from 'nsh'
import { darkSys, defineMaterialTheme, lightSys, materialRef, SEGMENTED_BUTTON_TOKENS, SegmentedButton } from '../../src/index'
import { BaselineTheme } from './test-theme'

const segApp = defineMaterialTheme<{ outlinedSegmentedButton: SegmentedButtonTokenContract }>({
  comp: { outlinedSegmentedButton: SEGMENTED_BUTTON_TOKENS },
})

const HOVER_LABEL = '#ff0000ff'
const FOCUS_LABEL = '#00ff00ff'
const PRESSED_LABEL = '#0000ffff'

/** Resolver probes bound INSIDE the overriding provider. */
function OverrideProbes() {
  return (
    <View style={{ flexDirection: 'row', columnGap: 8 }}>
    </View>
  )
}

/**
 * A text probe carrying one resolved color as its Text color
 * (spanStyle reads it via `id:<id> >> text:<id>`; color-encoding — see the
 * header).
 */
function SegmentedButtonDemoApp() {
  // Single-select: exactly one id at a time.
  const plan = signal('days')
  // Multi-select: ids toggle in and out.
  const filters = signal<string[]>([])
  // Single-select with the 40dp sizing path covered.
  const scale = signal('days')
  // Single-select with named leading icons.
  const view = signal('day')
  // Disabled gating: the first segment is selected AND disabled.
  const pick = signal('days')
  // Icon-only segments (named by their action, not by visible text).
  const theme = signal('light')
  const taps = signal(0)
  const overrideValue = signal<string[]>(['ov'])

  const planOptions: SegmentedButtonOption[] = [
    { id: 'days', label: 'Days' },
    { id: 'weeks', label: 'Weeks' },
    { id: 'months', label: 'Months' },
  ]

  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 12, padding: 16 }}>
        {/* Single-select with a caption echo. */}
        <SegmentedButton
          options={planOptions}
          label="Plan"
          value={[
            plan(),
          ]}
          testID="seg-single"
          onChange={next => plan.set(next[0] ?? '')}
        />
        <Text testID="c-plan" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Plan: ${plan()}`}
        </Text>

        {/* Multi-select: toggles ids in and out. */}
        <SegmentedButton
          options={[
            { id: 'low', label: 'Low' },
            { id: 'mid', label: 'Mid' },
            { id: 'high', label: 'High' },
          ]}
          value={filters()}
          multiple
          label="Filters"
          testID="seg-multi"
          onChange={next => filters.set(next)}
        />
        <Text testID="c-filters" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Filters: ${filters().length}`}
        </Text>

        {/* The hub's one 40dp size. */}
        <SegmentedButton
          options={planOptions}
          value={[
            scale(),
          ]}
          testID="seg-sm"
          onChange={next => scale.set(next[0] ?? '')}
        />
        <Text testID="c-scale" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Scale: ${scale()}`}
        </Text>

        {/* Named leading icons (the component sizes + colors them; the
            check replaces the icon while selected). */}
        <SegmentedButton
          options={[
            { id: 'day', label: 'Day', icon: 'light-mode' },
            { id: 'night', label: 'Night', icon: 'dark-mode' },
          ]}
          value={[
            view(),
          ]}
          testID="seg-icon"
          onChange={next => view.set(next[0] ?? '')}
        />
        <Text testID="c-view" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`View: ${view()}`}
        </Text>

        {/* Icon-only segments: no visible text, so each carries the hub's
            action-describing `accessibilityLabel`. */}
        <SegmentedButton
          options={[
            { id: 'light', icon: 'light-mode', accessibilityLabel: 'Light theme' },
            { id: 'dark', icon: 'dark-mode', accessibilityLabel: 'Dark theme' },
          ]}
          value={[
            theme(),
          ]}
          testID="seg-icononly"
          onChange={next => theme.set(next[0] ?? '')}
        />
        <Text testID="c-theme" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Theme: ${theme()}`}
        </Text>

        {/* Disabled: the FIRST segment is selected and disabled — its
            presses are swallowed and it shows the disabled tokens; the
            other segments still report. */}
        <SegmentedButton
          options={[
            { id: 'days', label: 'Days', disabled: true },
            { id: 'weeks', label: 'Weeks' },
            { id: 'months', label: 'Months' },
          ]}
          value={[
            pick(),
          ]}
          testID="seg-disabled"
          onChange={(next) => {
            taps.update(t => t + 1)
            pick.set(next[0] ?? '')
          }}
        />
        <Text testID="c-disabled-taps" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Taps: ${taps()}`}
        </Text>
        <Text testID="c-pick" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Pick: ${pick()}`}
        </Text>

        {/* Resolver probes (see the EVIDENCE BOUNDARY header), all
            COLOR-ENCODED: `-content` probes carry the content color,
            `-container` probes the (opaque) container color, `-divider`
            the divider color. The transparent containers assert null in
            the test's pure-data case. */}
        <segApp.Provider
          reference={materialRef}
          system={colorScheme() === 'dark'
            ? darkSys
            : lightSys}
          components={{
            outlinedSegmentedButton: {
              selected: {
                hover: {
                  labelText: { color: HOVER_LABEL },
                },
                focus: {
                  labelText: { color: FOCUS_LABEL },
                },
                pressed: {
                  labelText: { color: PRESSED_LABEL },
                },
              },
            },
          }}
        >
          <SegmentedButton
            options={[
              { id: 'ov', label: 'Overridden' },
            ]}
            value={overrideValue()}
            onChange={next => overrideValue.set(next)}
            testID="seg-override"
          />
          <OverrideProbes />
        </segApp.Provider>

        <View style={{ flexDirection: 'row', columnGap: 8 }}>
        </View>
        <View style={{ flexDirection: 'row', columnGap: 8 }}>
        </View>
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <SegmentedButtonDemoApp />
  </BaselineTheme>
))
