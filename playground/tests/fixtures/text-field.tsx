/**
 * Test fixture for tests/components/text-field/text-field.test.tsx — mirrors
 * playground/fixtures/checkbox.tsx: a screen exercising the rebuilt text field across
 * both variants, the full state matrix (rest/hover/focus, the three error
 * groups, disabled), the new prefix/suffix/counter/multiline/icon-name
 * capabilities and the exported `textFieldColors` resolver.
 *
 * EVIDENCE BOUNDARY (same approach as playground/fixtures/checkbox.tsx): the
 * headless API reads TEXT spans only — every color assertion runs through
 * resolver probes bound to the component's own `textFieldColors` RESOLVER and
 * the two component token trees (comp.filledTextField.* /
 * comp.outlinedTextField.*, bound with
 * useCompTokens). They verify the resolver's VALUES and REACTIVITY, not
 * that the real nodes visually render those colors. Probes are queried as `id:<probeID> >> text:<probeID>` and
 * carry every resolved value as the probe text's COLOR — the headless engine
 * does not populate span backgroundColor (verified dead mechanism).
 * Numeric resolver outputs (ring width, indicator height) ride VALUE probes
 * whose text is `<id>: <number>`. Structure/null-ness is pinned field-wise on
 * the design data in the tests (no theme read). Behavior (typing, gating, the
 * counter) runs on the REAL components below; the error toggle is a plain press
 * HOST flipping the signal the field and its probes read.
 */

import type { AnimatedColor, FilledTextFieldTokenContract, OutlinedTextFieldTokenContract, TextFieldColorState, TextFieldTokenSet, TextFieldVariant } from '@teages/native-shell-material'
import type { JSX } from 'nsh'

import {

  FILLED_TEXT_FIELD_TOKEN_NAME,
  FILLED_TEXT_FIELD_TOKENS,

  OUTLINED_TEXT_FIELD_TOKEN_NAME,
  OUTLINED_TEXT_FIELD_TOKENS,

  TextField,
  textFieldColors,

  useCompTokens,
} from '@teages/native-shell-material'
import { mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the header —
 * span backgroundColor is a dead mechanism headlessly). The AnimatedColor
 * leaves (label/input/prefix/suffix/supporting/indicator) ride the same
 * slot — a Text `color` accepts an AnimatedNode.
 */
function Probe(props: { id: string, color: AnimatedColor | string | null }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color ?? undefined }}>{props.id}</Text>
    </View>
  )
}

/**
 * A value probe for a numeric resolver output (ring width, indicator
 * height); the number rides the TEXT as `<id>: <n>` so assertions cannot
 * cross rows.
 */
function Num(props: { id: string, value: number }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>{`${props.id}: ${props.value}`}</Text>
    </View>
  )
}

/**
 * A press host: a plain button-shaped View that flips its signal (the
 * field itself takes no presses — the hub defines no pressed rows).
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
 * One interactive field with its own state and echo captions (prefixed
 * with the id so assertions cannot cross rows).
 */
function FieldRow(props: {
  id: string
  initial?: string
  render: (value: () => string, set: (next: string) => void) => JSX.Element
}) {
  const value = signal(props.initial ?? '')
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      {props.render(() => value(), (next: string) => value.set(next))}
      <Text testID={`caption-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`echo-${props.id}: ${value()}`}
      </Text>
    </View>
  )
}

/**
 * A measurement probe: proves the onLayout bounds path (the mechanism
 * that sizes the outlined notch) reports headlessly — the value must be
 * the text's advance width (> 0).
 */
function MeasuredLabel(props: { id: string, text: string }) {
  const w = signal(0)
  return (
    <View style={{ flexDirection: 'row', columnGap: 6, alignItems: 'center' }}>
      <Text
        style={{ fontSize: 12, lineHeight: 16 }}
        onLayout={b => w.set(b.size.width)}
      >
        {props.text}
      </Text>
      <Num id={props.id} value={w()} />
    </View>
  )
}

function TextFieldDemoApp() {
  const tokens: TextFieldTokenSet = {
    filled: useCompTokens<FilledTextFieldTokenContract>(
      FILLED_TEXT_FIELD_TOKEN_NAME,
      FILLED_TEXT_FIELD_TOKENS,
    ),
    outlined: useCompTokens<OutlinedTextFieldTokenContract>(
      OUTLINED_TEXT_FIELD_TOKEN_NAME,
      OUTLINED_TEXT_FIELD_TOKENS,
    ),
  }
  const c = (variant: TextFieldVariant, state: TextFieldColorState) =>
    textFieldColors(variant, state, tokens)
  // The error toggle: a press host flips the signal a REAL field and the
  // reactive probes share (proves the resolver read re-resolves on a
  // live prop change, not just on literal arguments).
  const err = signal(false)
  const errValue = signal('m3')

  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 14, padding: 16 }}>
        {/* ── Real fields (behavior: typing, floating, counter, gating) ── */}
        <FieldRow
          id="basic"
          render={(value, set) => (
            <View style={{ flexDirection: 'column', rowGap: 6 }}>
              <TextField
                testID="tf-basic"
                label="Name"
                value={value()}
                onChange={set}
                supportingText="Pick something short"
              />
              {/* The floating rest mirrors the component's rule
                  (focused or populated — headless typing proves the
                  populated path). */}
              <Text
                testID="caption-floating"
                style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}
              >
                {`floating: ${value() !== ''
                  ? 'yes'
                  : 'no'}`}
              </Text>
            </View>
          )}
        />
        <FieldRow
          id="filled"
          render={(value, set) => (
            <TextField
              testID="tf-filled"
              variant="filled"
              label="Email"
              leadingIcon="mail"
              trailingIcon="search"
              value={value()}
              onChange={set}
            />
          )}
        />
        <View style={{ flexDirection: 'column', rowGap: 12 }}>
          <Toggle id="toggle-error" label="toggle" onPress={() => err.set(!err())} />
          <TextField
            testID="tf-error"
            label="Username"
            value={errValue()}
            onChange={next => errValue.set(next)}
            error={err()}
            supportingText="Error message lands here"
          />
          <Text testID="caption-error" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {`error: ${err()}`}
          </Text>
        </View>
        <FieldRow
          id="disabled"
          render={value => (
            <TextField testID="tf-disabled" label="Frozen" value={value()} disabled />
          )}
        />
        <FieldRow
          id="counter"
          render={(value, set) => (
            <TextField
              testID="tf-counter"
              label="Amount"
              prefix="$"
              suffix=".00"
              maxChars={12}
              supportingText="Price"
              value={value()}
              onChange={set}
            />
          )}
        />
        <FieldRow
          id="multiline"
          render={(value, set) => (
            <TextField testID="tf-multiline" label="Bio" multiline value={value()} onChange={set} />
          )}
        />

        {/* ── Resolver probes — the outlined set (rest rows; the hub's
            outlined set has NO state layer and a transparent container) ── */}
        <Probe id="probe-outlined-rest-outline" color={c('outlined', {}).outline ?? 'transparent'} />
        <Probe id="probe-outlined-rest-label" color={c('outlined', {}).label} />
        <Probe id="probe-outlined-rest-input" color={c('outlined', {}).input} />
        <Probe id="probe-outlined-rest-placeholder" color={c('outlined', {}).placeholder} />
        <Probe id="probe-outlined-rest-prefix" color={c('outlined', {}).prefix} />
        <Probe id="probe-outlined-rest-suffix" color={c('outlined', {}).suffix} />
        <Probe id="probe-outlined-rest-leading-icon" color={c('outlined', {}).leadingIcon} />
        <Probe id="probe-outlined-rest-trailing-icon" color={c('outlined', {}).trailingIcon} />
        <Probe id="probe-outlined-rest-supporting" color={c('outlined', {}).supporting} />
        <Probe id="probe-outlined-rest-caret" color={c('outlined', {}).caret} />
        <Num id="probe-outlined-rest-ring" value={c('outlined', {}).outlineWidth - 1} />

        {/* Outlined hover: the outline AND the label darken to on-surface
            (genuine variant data — the filled hover label stays
            on-surface-variant); no state-layer row exists. */}
        <Probe id="probe-outlined-hover-outline" color={c('outlined', { hovered: true }).outline ?? 'transparent'} />
        <Probe id="probe-outlined-hover-label" color={c('outlined', { hovered: true }).label} />
        {/* Outlined focus: primary outline at 3dp (the hub row that beats
            androidx's 2dp) + primary label. */}
        <Probe id="probe-outlined-focus-outline" color={c('outlined', { focused: true }).outline ?? 'transparent'} />
        <Probe id="probe-outlined-focus-label" color={c('outlined', { focused: true }).label} />
        <Num id="probe-outlined-focus-ring" value={c('outlined', { focused: true }).outlineWidth - 1} />
        {/* Outlined error: error outline/label/trailing icon/supporting;
            the width follows the interaction rows (1dp unfocused — the
            androidx thickness rule). */}
        <Probe id="probe-outlined-error-outline" color={c('outlined', { error: true }).outline ?? 'transparent'} />
        <Probe id="probe-outlined-error-label" color={c('outlined', { error: true }).label} />
        <Probe id="probe-outlined-error-trailing-icon" color={c('outlined', { error: true }).trailingIcon} />
        <Probe id="probe-outlined-error-supporting" color={c('outlined', { error: true }).supporting} />
        <Num id="probe-outlined-error-ring" value={c('outlined', { error: true }).outlineWidth - 1} />
        {/* Error + focus: 3dp error ring, error caret. */}
        <Probe
          id="probe-outlined-error-focus-outline"
          color={c('outlined', { error: true, focused: true }).outline ?? 'transparent'}
        />
        <Probe id="probe-outlined-error-focus-caret" color={c('outlined', { error: true, focused: true }).caret} />
        <Num
          id="probe-outlined-error-focus-ring"
          value={c('outlined', { error: true, focused: true }).outlineWidth - 1}
        />
        {/* Error + hover: the on-error-container group (outline, label,
            trailing icon). */}
        <Probe
          id="probe-outlined-error-hover-outline"
          color={c('outlined', { error: true, hovered: true }).outline ?? 'transparent'}
        />
        <Probe
          id="probe-outlined-error-hover-label"
          color={c('outlined', { error: true, hovered: true }).label}
        />
        <Probe
          id="probe-outlined-error-hover-trailing-icon"
          color={c('outlined', { error: true, hovered: true }).trailingIcon}
        />
        {/* Outlined disabled: on-surface @0.12 outline, @0.38 content. */}
        <Probe
          id="probe-outlined-disabled-outline"
          color={c('outlined', { disabled: true }).outline ?? 'transparent'}
        />
        <Probe id="probe-outlined-disabled-label" color={c('outlined', { disabled: true }).label} />
        <Probe id="probe-outlined-disabled-input" color={c('outlined', { disabled: true }).input} />
        <Probe
          id="probe-outlined-disabled-supporting"
          color={c('outlined', { disabled: true }).supporting}
        />

        {/* ── Resolver probes — the filled set (container + indicator +
            the hover state layer, which exists ONLY in the hub — androidx
            has no filled state-layer rows) ── */}
        <Probe id="probe-filled-rest-container" color={c('filled', {}).container ?? 'transparent'} />
        <Probe id="probe-filled-rest-indicator" color={c('filled', {}).indicator ?? 'transparent'} />
        <Probe id="probe-filled-rest-label" color={c('filled', {}).label} />
        <Probe id="probe-filled-rest-state-layer" color={c('filled', {}).stateLayer ?? 'transparent'} />
        <Probe id="probe-filled-rest-caret" color={c('filled', {}).caret} />
        <Num id="probe-filled-rest-height" value={c('filled', {}).indicatorHeight} />
        {/* Filled hover: the indicator recolors to on-surface at 1dp; the
            layer rides hoverStyle (pre-blended on the container). */}
        <Probe id="probe-filled-hover-indicator" color={c('filled', { hovered: true }).indicator ?? 'transparent'} />
        <Probe
          id="probe-filled-hover-state-layer"
          color={c('filled', { hovered: true }).stateLayer ?? 'transparent'}
        />
        <Num id="probe-filled-hover-height" value={c('filled', { hovered: true }).indicatorHeight} />
        {/* Filled focus: primary indicator at 2dp, primary label. */}
        <Probe id="probe-filled-focus-indicator" color={c('filled', { focused: true }).indicator ?? 'transparent'} />
        <Probe id="probe-filled-focus-label" color={c('filled', { focused: true }).label} />
        <Num id="probe-filled-focus-height" value={c('filled', { focused: true }).indicatorHeight} />
        {/* Filled error: error indicator/label/trailing icon/supporting;
            1dp unfocused (androidx thickness rule — the legacy build drew
            2px regardless). */}
        <Probe id="probe-filled-error-indicator" color={c('filled', { error: true }).indicator ?? 'transparent'} />
        <Probe id="probe-filled-error-label" color={c('filled', { error: true }).label} />
        <Probe id="probe-filled-error-trailing-icon" color={c('filled', { error: true }).trailingIcon} />
        <Probe id="probe-filled-error-supporting" color={c('filled', { error: true }).supporting} />
        <Num id="probe-filled-error-height" value={c('filled', { error: true }).indicatorHeight} />
        {/* Error + hover: on-error-container group. Error + focus: the
            error caret row. */}
        <Probe
          id="probe-filled-error-hover-indicator"
          color={c('filled', { error: true, hovered: true }).indicator ?? 'transparent'}
        />
        <Probe
          id="probe-filled-error-hover-label"
          color={c('filled', { error: true, hovered: true }).label}
        />
        <Probe
          id="probe-filled-error-focus-caret"
          color={c('filled', { error: true, focused: true }).caret}
        />
        {/* Filled disabled: on-surface @0.04 container, @0.38 indicator
            and content (NOT the legacy sys-generic 12%). */}
        <Probe
          id="probe-filled-disabled-container"
          color={c('filled', { disabled: true }).container ?? 'transparent'}
        />
        <Probe
          id="probe-filled-disabled-indicator"
          color={c('filled', { disabled: true }).indicator ?? 'transparent'}
        />
        <Probe id="probe-filled-disabled-label" color={c('filled', { disabled: true }).label} />
        <Probe id="probe-filled-disabled-input" color={c('filled', { disabled: true }).input} />
        <Num id="probe-filled-disabled-height" value={c('filled', { disabled: true }).indicatorHeight} />

        {/* ── Reactive probes: the error toggle above drives these through
            the REAL field's prop (flipping proves the resolver read is
            live, not frozen at mount). */}
        <Probe
          id="probe-reactive-rest-label"
          color={c('outlined', {
            error: err(),
          }).label}
        />
        <Probe
          id="probe-reactive-error-trailing"
          color={c('outlined', {
            error: err(),
          }).trailingIcon}
        />

        {/* ── The notch's measurement primitive: the onLayout advance
            width of a body-small label text (the same read the outlined
            notch's gap sizing uses). */}
        <MeasuredLabel id="probe-label-width" text="Name" />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <TextFieldDemoApp />
  </BaselineTheme>
))
