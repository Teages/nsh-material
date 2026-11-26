/**
 * Test fixture for tests/components/button/button.test.tsx — a screen exercising the rebuilt
 * Button across variants, sizes, shapes, states and the icon contract. Lives in
 * tests/fixtures/ with the other component fixtures.
 */

import type { ButtonShape, ButtonSize, ButtonVariant } from '../../src/index'

import { mount, Scroll, signal, Text, View } from 'nsh'
import {
  Button,

} from '../../src/index'
import { BaselineTheme } from './test-theme'

function Counter(props: {
  id: string
  label?: string
  variant?: ButtonVariant
  size?: ButtonSize
  shape?: ButtonShape
}) {
  const count = signal(0)
  return (
    <View style={{ flexDirection: 'row', columnGap: 8, alignItems: 'center' }}>
      <Button
        label={props.label ?? props.id}
        variant={props.variant}
        size={props.size}
        shape={props.shape}
        testID={`b-${props.id}`}
        onPress={() => count.update(c => c + 1)}
      />
      <Text testID={`c-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {count()}
      </Text>
    </View>
  )
}

/**
 * A width-bounded button (its parent is 150 wide): a hugging wrapper's `onLayout`
 * reads the button's real frame into the caption (the headless API has no
 * view-frame read) — past the 40dp rest row when the label wraps, 150x40 when
 * it is clipped.
 */
function WrapProbe(props: { onPress?: () => void }) {
  const frame = signal('')
  return (
    <View style={{ width: 150, rowGap: 4 }}>
      <View
        onLayout={({ bounds: b }) => frame.set(`${Math.round(b.size.width)}x${Math.round(b.size.height)}`)}
      >
        <Button
          label="A long label that has to wrap inside a narrow parent"
          fullWidth
          testID="b-wrap"
          onPress={props.onPress}
        />
      </View>
      <Text testID="c-wrap-frame" style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>
        {frame()}
      </Text>
    </View>
  )
}

function ButtonDemoApp() {
  const loading = signal(true)
  const misc = signal(0)
  const selected = signal(false)
  const bump = () => misc.update(c => c + 1)

  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 12, padding: 16 }}>
        {/* Variants */}
        <Counter id="filled" variant="filled" />
        <Counter id="tonal" variant="tonal" />
        <Counter id="outlined" variant="outlined" />
        <Counter id="text" variant="text" />
        <Counter id="elevated" variant="elevated" />

        {/* Sizes (labels double as spanStyle probes of the per-size typescale) */}
        <Counter id="size-xs" label="SXS" size="xs" variant="filled" />
        <Counter id="size-sm" label="SSM" size="sm" variant="filled" />
        <Counter id="size-md" label="SMD" size="md" variant="filled" />
        <Counter id="size-lg" label="SLG" size="lg" variant="filled" />
        <Counter id="size-xl" label="SXL" size="xl" variant="filled" />

        {/* Shape configuration */}
        <Counter id="square-md" label="Square" size="md" shape="square" variant="filled" />

        {/* Icon contract: names (the component sizes + colors them) */}
        <Button
          label="With icon name"
          icon="add"
          trailingIcon="close"
          testID="b-icon-name"
          onPress={bump}
        />

        {/* Toggle icon slot: the selected state paints the caller's asset. */}
        <Button
          label="Save"
          icon="favorite"
          selected={selected()}
          selectedIcon={<Text testID="b-selected-icon">filled</Text>}
          testID="b-toggle-icon"
          onPress={() => selected.update(v => !v)}
        />

        {/* Disabled: press must not change the counter */}
        <Button label="Disabled" disabled testID="b-disabled" onPress={() => misc.update(c => c + 10)} />

        {/* Loading: gated while loading, pressable after the toggle stops it */}
        <Button
          label="Loading"
          loading={loading()}
          testID="b-loading"
          onPress={() => misc.update(c => c + 100)}
        />
        <Button label="Stop loading" size="xs" testID="b-loading-off" onPress={() => loading.set(false)} />

        {/* Width-bounded: the label wraps and the container grows */}
        <WrapProbe onPress={bump} />

        <Text testID="c-misc" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {misc()}
        </Text>
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <ButtonDemoApp />
  </BaselineTheme>
))
