/**
 * Test fixture for the icon-button cases in tests/components/button/button.test.tsx — mirrors
 * playground/fixtures/button.tsx.
 *
 * COLOR PROBES — EVIDENCE BOUNDARY: the probes call the
 * component's own `iconButtonColors` resolver, so they verify the RESOLVER's
 * values and reactivity only — NOT that the real IconButton nodes visually
 * update (selected/disabled/theme). Component visuals are covered by the
 * Actions CDP verification. One probe
 * (`probe-toggle-content`) is additionally bound to the same `selected` signal
 * the toggle IconButton displays — still a resolver read, not the component's
 * node.
 *
 * MECHANICS: spanStyle reads TEXT spans, and a bare top-level `<Text testID>`
 * registers no span range (only NESTED texts do), so each probe is a View
 * carrying the testID around a Text whose literal content is the probe id —
 * queried as `id:<id> >> text:<id>` (the button tests' proven `id:b-filled >>
 * text:filled` mechanism).
 *
 * CONTAINER PROBES ARE COLOR-ENCODED: this engine build
 * does not populate spanStyle().backgroundColor from a nested Text's
 * backgroundColor style, so EVERY probe encodes its value in the span's `color`:
 * content probes carry the resolved content/icon color, container probes carry
 * the resolved CONTAINER color (same IDs). Tests assert `.color` only. Rendered
 * container/hover/selected visuals are covered by the CDP verification.
 */

import type { IconButtonTokenContract, IconButtonVariant } from '@teages/native-shell-material'

import { createColorScheme, defineMaterialTheme, ICON_BUTTON_TOKENS, IconButton, iconButtonColors, schemeTheme, useCompTokens } from '@teages/native-shell-material'
import { colorScheme, mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/**
 * The app theme registering the component under the hub's namespace, so the
 * fixture can prove a SCOPED override of a state row reaches the same resolver
 * the button consumes.
 */
const iconButtonApp = defineMaterialTheme<{ iconButton: IconButtonTokenContract }>({
  comp: { iconButton: ICON_BUTTON_TOKENS },
})

/**
 * A resolver probe bound in ITS OWN theme scope (so a provider override is
 * visible to the `useCompTokens` read).
 */
function ScopedPressedProbe(props: { id: string, variant: IconButtonVariant, selected?: boolean }) {
  const tokens = useCompTokens<IconButtonTokenContract>('iconButton', ICON_BUTTON_TOKENS)
  return (
    <Probe
      id={props.id}
      color={iconButtonColors(props.variant, { selected: props.selected }, tokens).pressed.color}
    />
  )
}

/**
 * A text probe for one resolved color, ENCODED IN THE SPAN's `color`
 * (spanStyle reads it via `id:<id> >> text:<id>`; this engine build does not
 * surface a span backgroundColor — see the header).
 */
function Probe(props: { id: string, color: string }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color }}>
        {props.id}
      </Text>
    </View>
  )
}

/** A static (non-toggle) icon button with a named icon and testID. */
function Row(props: {
  id: string
  variant: IconButtonVariant
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  width?: 'narrow' | 'default' | 'wide'
  selected?: boolean
  disabled?: boolean
  onPress?: () => void
}) {
  return (
    <IconButton
      variant={props.variant}
      size={props.size}
      width={props.width}
      selected={props.selected}
      disabled={props.disabled}
      icon="favorite"
      testID={props.id}
      onPress={props.onPress}
    />
  )
}

/**
 * ONE IconButton whose size/width flip AFTER mount: each press cycles
 * xs/narrow → lg/wide → sm/default. A hugging wrapper's `onLayout` reads
 * the button's REAL rendered frame into the caption text — the headless
 * API has no direct view-frame read (see the header), so this text is
 * the observable that fails if the component ever captures size/width
 * once at mount (component bodies run once; the resolution must sit in
 * the component's `computed`s).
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
        onLayout={e => frame.set(`${Math.round(e.size.width)}x${Math.round(e.size.height)}`)}
      >
        {/* phase() reads INSIDE the JSX expressions — a body-level capture
            would freeze the probe at phase 0 (bodies run once). */}
        <IconButton
          variant="filled"
          size={phases[phase()].size}
          width={phases[phase()].width}
          icon="favorite"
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
  const taps = signal(0)
  const selected = signal(false)
  const bump = () => taps.update(c => c + 1)
  const tokens = useCompTokens<IconButtonTokenContract>('iconButton', ICON_BUTTON_TOKENS)
  const colors = (v: IconButtonVariant, state?: { selected?: boolean, disabled?: boolean }) =>
    iconButtonColors(v, state ?? {}, tokens)

  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 12, padding: 16 }}>
        {/* Static variant buttons: unselected + selected (named icons —
            the component sizes and colors them). */}
        <View style={{ flexDirection: 'row', columnGap: 8 }}>
          <Row id="ib-standard" variant="standard" onPress={bump} />
          <Row id="ib-filled" variant="filled" onPress={bump} />
          <Row id="ib-tonal" variant="tonal" onPress={bump} />
          <Row id="ib-outlined" variant="outlined" onPress={bump} />
          <Row id="ib-tinted" variant="tinted" onPress={bump} />
          <Row id="ib-standard-selected" variant="standard" selected onPress={bump} />
          <Row id="ib-filled-selected" variant="filled" selected onPress={bump} />
          <Row id="ib-tonal-selected" variant="tonal" selected onPress={bump} />
          <Row id="ib-outlined-selected" variant="outlined" selected onPress={bump} />
          <Row id="ib-tinted-selected" variant="tinted" selected onPress={bump} />
        </View>

        {/* Toggle: the caller flips `selected` from onPress (controlled,
            like Button's contract); the caption echoes it. */}
        <View style={{ flexDirection: 'row', columnGap: 8, alignItems: 'center' }}>
          <IconButton
            variant="filled"
            icon="favorite"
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
          {/* Bound to the same `selected` signal the toggle displays: the
              resolver's colors must flip with it (resolver reactivity —
              not the IconButton's own node, see the header). */}
          <Probe
            id="probe-toggle-content"
            color={colors('filled', {
              selected: selected(),
            }).content}
          />
        </View>

        {/* Disabled (unselected + selected): presses must be gated. */}
        <View style={{ flexDirection: 'row', columnGap: 8 }}>
          <Row id="ib-disabled" variant="filled" disabled onPress={bump} />
          <Row id="ib-disabled-selected" variant="outlined" selected disabled onPress={bump} />
          <Row id="ib-tinted-disabled" variant="tinted" disabled onPress={bump} />
        </View>

        {/* Expressive size/width configurations: non-default values must
            render and stay pressable (geometry itself is asserted as pure
            token math in button.test.tsx — the headless API reads spans,
            not View frames). */}
        <View style={{ flexDirection: 'row', columnGap: 8, alignItems: 'center' }}>
          <Row id="ib-size-xs" variant="filled" size="xs" onPress={bump} />
          <Row id="ib-size-lg" variant="filled" size="lg" onPress={bump} />
          <Row id="ib-width-narrow" variant="filled" width="narrow" onPress={bump} />
          <Row id="ib-width-wide" variant="filled" width="wide" onPress={bump} />
        </View>

        {/* The post-mount size/width flip probe (see the component's
            comment) — pairs with the dynamic reactivity test. */}
        <DynamicGeometryProbe />

        {/* Press counter shared by every pressable icon button. */}
        <Text testID="c-taps" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Taps: ${taps()}`}
        </Text>

        {/* Content probes (color = the icon color) — unselected and
            selected per variant. The transparent states' null containers
            are proven by the pure resolver test in button.test.tsx. */}
        <View style={{ flexDirection: 'row', columnGap: 8 }}>
          <Probe id="probe-standard-content" color={colors('standard').content} />
          <Probe id="probe-filled-content" color={colors('filled').content} />
          <Probe id="probe-tonal-content" color={colors('tonal').content} />
          <Probe id="probe-outlined-content" color={colors('outlined').content} />
          <Probe id="probe-tinted-content" color={colors('tinted').content} />
          <Probe id="probe-standard-sel-content" color={colors('standard', { selected: true }).content} />
          <Probe id="probe-filled-sel-content" color={colors('filled', { selected: true }).content} />
          <Probe id="probe-tonal-sel-content" color={colors('tonal', { selected: true }).content} />
          <Probe id="probe-outlined-sel-content" color={colors('outlined', { selected: true }).content} />
          <Probe id="probe-tinted-sel-content" color={colors('tinted', { selected: true }).content} />
        </View>

        {/* Container probes — the resolved CONTAINER color encoded in
            the span's `color` (see the header; these states all have a
            container per the token data). */}
        <View style={{ flexDirection: 'row', columnGap: 8 }}>
          <Probe id="probe-filled-container" color={colors('filled').container ?? ''} />
          <Probe id="probe-tonal-container" color={colors('tonal').container ?? ''} />
          <Probe id="probe-tinted-container" color={colors('tinted').container ?? ''} />
          <Probe id="probe-filled-sel-container" color={colors('filled', { selected: true }).container ?? ''} />
          <Probe id="probe-tonal-sel-container" color={colors('tonal', { selected: true }).container ?? ''} />
          <Probe id="probe-outlined-sel-container" color={colors('outlined', { selected: true }).container ?? ''} />
          <Probe id="probe-tinted-sel-container" color={colors('tinted', { selected: true }).container ?? ''} />
        </View>

        {/* Disabled probes: filled (content + container), the standard
            variant's disabled container (hub states caption; see the
            JSON's standard.sourceNote), and the outlined toggle's
            selected disabled container — all color-encoded. */}
        <View style={{ flexDirection: 'row', columnGap: 8 }}>
          <Probe
            id="probe-filled-disabled-content"
            color={colors('filled', { disabled: true }).content}
          />
          <Probe
            id="probe-filled-disabled-container"
            color={colors('filled', { disabled: true }).container ?? ''}
          />
          <Probe
            id="probe-tinted-disabled-container"
            color={colors('tinted', { disabled: true }).container ?? ''}
          />
          <Probe
            id="probe-outlined-sel-disabled-container"
            color={colors('outlined', { selected: true, disabled: true }).container ?? ''}
          />
        </View>

        {/* Interaction-row probes: the state-layer COLOR per state and toggle
            row (the opacity rides the resolver's returned opacity — pinned as
            pure token math in button.test.tsx). */}
        <View style={{ flexDirection: 'row', columnGap: 8 }}>
          <Probe id="probe-filled-hover-layer" color={colors('filled').hovered.color} />
          <Probe id="probe-filled-focus-layer" color={colors('filled').focused.color} />
          <Probe
            id="probe-filled-sel-hover-layer"
            color={colors('filled', { selected: true }).hovered.color}
          />
          <Probe
            id="probe-outlined-sel-pressed-layer"
            color={colors('outlined', { selected: true }).pressed.color}
          />
        </View>

        {/* Scoped override of one state row: the base scope and a nested
            provider overriding `comp.iconButton.filled.selected.pressed.stateLayer
            .color`
            each bind their own `useCompTokens`, so the resolver read differs
            only by the scope (the same read the IconButton performs). */}
        <View style={{ flexDirection: 'row', columnGap: 8 }}>
          <ScopedPressedProbe id="probe-base-pressed-layer" variant="filled" selected />
          <iconButtonApp.Provider
            reference={schemeTheme(createColorScheme('#6750a4'), colorScheme() === 'dark'
              ? 'dark'
              : 'light').reference}
            system={schemeTheme(createColorScheme('#6750a4'), colorScheme() === 'dark'
              ? 'dark'
              : 'light').system}
            components={{
              iconButton: {
                filled: {
                  selected: {
                    pressed: {
                      stateLayer: { color: '#00ff00' },
                    },
                  },
                },
              },
            }}
          >
            <ScopedPressedProbe id="probe-ov-pressed-layer" variant="filled" selected />
          </iconButtonApp.Provider>
        </View>
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <IconButtonDemoApp />
  </BaselineTheme>
))
