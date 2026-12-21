/**
 * Wavy progress handoff fixture: press hosts flip the wavy linear and wavy ring
 * between finite progress, undefined and non-finite values. The captions only
 * mirror the host's own state for waits; the indicator's announced busy/value
 * state is what the suite reads.
 */

import { mount, Scroll, signal, Text, View } from 'nsh'
import { CircularWavyProgress, WavyLinearProgress } from '../../src/index'
import { BaselineTheme } from './test-theme'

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

const LINEAR_STEPS = [
  { value: undefined, caption: 'indeterminate' },
  { value: 0.4, caption: '0.4' },
  { value: Number.NaN, caption: 'NaN' },
  { value: 0.75, caption: '0.75' },
  { value: Number.POSITIVE_INFINITY, caption: 'Infinity' },
  { value: 0.25, caption: '0.25' },
] as const

function WavyLinearRow() {
  const step = signal(0)
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <Toggle
        id="step-wavy-linear"
        label="step"
        onPress={() => step.set((step() + 1) % LINEAR_STEPS.length)}
      />
      <WavyLinearProgress
        value={LINEAR_STEPS[step()].value}
        testID="wavy-linear"
        accessibilityLabel="Wavy linear handoff"
      />
      <Text testID="wavy-linear-caption" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`linear: ${LINEAR_STEPS[step()].caption}`}
      </Text>
    </View>
  )
}

const CIRCULAR_STEPS = [
  { indeterminate: true, value: 0.4, caption: 'indeterminate' },
  { indeterminate: false, value: 0.4, caption: '0.4' },
  { indeterminate: false, value: Number.NaN, caption: 'NaN' },
  { indeterminate: false, value: undefined, caption: 'undefined' },
  { indeterminate: false, value: Number.POSITIVE_INFINITY, caption: 'Infinity' },
  { indeterminate: false, value: Number.NEGATIVE_INFINITY, caption: '-Infinity' },
  { indeterminate: false, value: 0.4, caption: '0.4 again' },
] as const

function CircularWavyRow() {
  const step = signal(0)
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <Toggle
        id="step-circular-wavy"
        label="step"
        onPress={() => step.set((step() + 1) % CIRCULAR_STEPS.length)}
      />
      <CircularWavyProgress
        indeterminate={CIRCULAR_STEPS[step()].indeterminate}
        value={CIRCULAR_STEPS[step()].value}
        testID="circular-wavy"
        accessibilityLabel="Circular wavy handoff"
      />
      <Text testID="circular-wavy-caption" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`circular: ${CIRCULAR_STEPS[step()].caption}`}
      </Text>
    </View>
  )
}

function ProgressHandoffApp() {
  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 18, padding: 16 }}>
        <WavyLinearRow />
        <CircularWavyRow />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <ProgressHandoffApp />
  </BaselineTheme>
))
