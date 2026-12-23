/**
 * Test fixture for the IconButton cases in tests/components/button/button.test.tsx
 * — what the icon-buttons playground cannot hold: the controlled toggle loop,
 * the caller-supplied selected icon, and a measured size/width frame with its
 * post-mount re-resolution. The prop combinations are driven through the
 * playground (tests/components/button/icon-button-playground.test.tsx).
 *
 * The frame caption is the only headless observable of a View's geometry (the
 * test API reads TEXT spans): a hugging wrapper's `onLayout` writes the
 * button's real frame into a caption.
 */

import { mount, Scroll, signal, Text, View } from 'nsh'
import { IconButton } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

/**
 * ONE IconButton whose size/width flip AFTER mount: each press cycles
 * xs/narrow → lg/wide → sm/default. A hugging wrapper's `onLayout` reads
 * the button's REAL rendered frame into the caption text.
 */
function DynamicGeometryProbe() {
  const phase = signal(0)
  const frame = signal('')
  const phases = [
    { size: 'xs', width: 'narrow' },
    { size: 'lg', width: 'wide' },
    { size: 'sm', width: 'default' },
  ] as const
  return (
    <View style={{ flexDirection: 'column', alignItems: 'flex-start', rowGap: 4 }}>
      <View
        onLayout={({ bounds: b }) => frame.set(`${Math.round(b.size.width)}x${Math.round(b.size.height)}`)}
      >
        {/* phase() reads INSIDE the JSX expressions — a body-level capture
            would freeze the probe at phase 0 (bodies run once). */}
        <IconButton
          variant="filled"
          size={phases[phase()].size}
          width={phases[phase()].width}
          icon={testIcon('favorite')}
          accessibilityLabel="Dynamic geometry"
          testID="ib-dynamic"
          onPress={() => phase.update(v => (v + 1) % 3)}
        />
      </View>
      <Text testID="c-dynamic-frame" style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>
        {frame()}
      </Text>
    </View>
  )
}

function IconButtonDemoApp() {
  const selected = signal(false)
  const iconSelected = signal(false)

  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 12, padding: 16 }}>
        {/* Toggle: the caller flips `selected` from onPress (controlled,
            like Button's contract); the caption echoes it. */}
        <View style={{ flexDirection: 'row', columnGap: 8, alignItems: 'center' }}>
          <IconButton
            variant="filled"
            icon={testIcon('favorite')}
            selected={selected()}
            accessibilityLabel="Add to favorites"
            testID="ib-toggle"
            onPress={() => selected.update(s => !s)}
          />
          <Text testID="c-selected" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {selected()
              ? 'Selected: yes'
              : 'Selected: no'}
          </Text>
        </View>

        {/* Toggle icon slot: the selected state paints the caller's asset. */}
        <View style={{ flexDirection: 'row', columnGap: 8, alignItems: 'center' }}>
          <IconButton
            variant="filled"
            icon={testIcon('favorite')}
            selected={iconSelected()}
            selectedIcon={<Text testID="ib-selected-icon">filled</Text>}
            accessibilityLabel="Favorite icon toggle"
            testID="ib-toggle-icon"
            onPress={() => iconSelected.update(v => !v)}
          />
        </View>

        <DynamicGeometryProbe />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <IconButtonDemoApp />
  </BaselineTheme>
))
