/**
 * Test fixture for tests/components/segmented-button/segmented-button.test.tsx —
 * the named group roles: a single-select group labelled "Plan" and a
 * multi-select group labelled "Filters", with their own selection echoes. The
 * prop combinations are driven through the segmented-buttons playground
 * (tests/components/segmented-button/segmented-button-playground.test.tsx); the
 * keyboard walk opens its own fixture.
 */

import type { SegmentedButtonOption } from '../../src/index'

import { mount, Scroll, signal, Text, View } from 'nsh'
import { SegmentedButton } from '../../src/index'
import { BaselineTheme } from './test-theme'

function SegmentedButtonDemoApp() {
  // Single-select: exactly one id at a time.
  const plan = signal('days')
  // Multi-select: ids toggle in and out.
  const filters = signal<string[]>([])

  const planOptions: SegmentedButtonOption[] = [
    { id: 'days', label: 'Days' },
    { id: 'weeks', label: 'Weeks' },
    { id: 'months', label: 'Months' },
  ]

  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 12, padding: 16 }}>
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
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <SegmentedButtonDemoApp />
  </BaselineTheme>
))
