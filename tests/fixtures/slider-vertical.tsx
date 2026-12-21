/**
 * Test fixture for the Slider suite's vertical keyboard walk — a single
 * vertical slider (the first and only Tab stop) whose committed value echoes
 * in a caption. The prop combinations stay in
 * tests/components/slider/slider-playground.test.tsx, driven through
 * `playgrounds/sliders/`.
 */

import { mount, signal, Text, View } from 'nsh'
import { Slider } from '../../src/index'
import { BaselineTheme } from './test-theme'

function SliderVerticalApp() {
  const value = signal(50)
  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{
        flex: 1,
        flexDirection: 'column',
        rowGap: 4,
        padding: 16,
      }}
      >
        <View style={{ flex: 1 }}>
          <Slider
            value={value()}
            min={0}
            max={100}
            orientation="vertical"
            onChange={next => value.set(next)}
            accessibilityLabel="vertical slider"
            testID="slider-vertical"
          />
        </View>
        <Text testID="vertical-value" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`vertical value: ${value()}`}
        </Text>
      </View>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <SliderVerticalApp />
  </BaselineTheme>
))
