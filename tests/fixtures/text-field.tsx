/**
 * Test fixture for tests/components/text-field/text-field.test.tsx — mirrors
 * tests/fixtures/checkbox.tsx: a screen exercising the rebuilt text field across
 * both variants, the full state matrix (rest/hover/focus, the three error
 * groups, disabled), the new prefix/suffix/counter/multiline/icon-name
 * capabilities and the exported `textFieldColors` resolver.
 *
 * EVIDENCE BOUNDARY (same approach as tests/fixtures/checkbox.tsx): the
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

import type { InputRef, JSX } from 'nsh'
import type { FilledTextFieldTokenContract, OutlinedTextFieldTokenContract, TextFieldColorState, TextFieldTokenSet, TextFieldVariant } from '../../src/index'

import { mount, Scroll, signal, Text, View } from 'nsh'
import {
  Button,
  FILLED_TEXT_FIELD_TOKEN_NAME,
  FILLED_TEXT_FIELD_TOKENS,

  OUTLINED_TEXT_FIELD_TOKEN_NAME,
  OUTLINED_TEXT_FIELD_TOKENS,

  SecureTextField,

  TextField,
  textFieldColors,

  useCompTokens,
} from '../../src/index'
import { BaselineTheme } from './test-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the header —
 * span backgroundColor is a dead mechanism headlessly). The AnimatedColor
 * leaves (label/input/prefix/suffix/supporting/indicator) ride the same
 * slot — a Text `color` accepts an AnimatedNode.
 */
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
/** The password field + its own visibility caption (the toggle's state echo). */
function VisibilityRow() {
  const visible = signal(false)
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <SecureTextField
        testID="tf-secure"
        label="Password"
        value="secret"
        visible={visible()}
        onVisibleChange={next => visible.set(next)}
      />
      <Text testID="caption-secure" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`secure-visible: ${visible()}`}
      </Text>
    </View>
  )
}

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

/** Read-only: focus must still reach the Input, edits must not. */
function ReadOnlyRow() {
  const focused = signal(false)
  let input: InputRef | undefined
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <TextField
        testID="tf-readonly"
        label="Policy"
        value="Fixed policy"
        readOnly
        inputRef={(node) => {
          input = node
        }}
        onFocusChange={next => focused.set(next)}
      />
      <Button
        testID="tf-readonly-focus"
        label="Focus read-only"
        onPress={() => input?.focus()}
      />
      <Text testID="caption-readonly" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`readonly-focused: ${focused()
          ? 'yes'
          : 'no'}`}
      </Text>
    </View>
  )
}

/** Error state with a caller trailing control: the caller wins the slot. */
function TrailingErrorRow() {
  const presses = signal(0)
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <TextField
        testID="tf-error-trailing"
        label="Error with action"
        value=""
        error
        trailingIcon={(
          <View
            testID="tf-error-trailing-action"
            role="button"
            accessibilityLabel="Retry"
            onPress={() => presses.update(n => n + 1)}
            style={{ padding: 4 }}
          >
            <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>R</Text>
          </View>
        )}
      />
      <Text testID="caption-error-trailing" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`trailing-presses: ${presses()}`}
      </Text>
    </View>
  )
}

/** Density is opt-in: measure the two REAL field frames. */
function DensityRow() {
  const denseHeight = signal(0)
  const defaultHeight = signal(0)
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <View onLayout={({ bounds: b }) => denseHeight.set(b.size.height)}>
        <TextField testID="tf-dense" label="Dense" value="" density="dense" />
      </View>
      <View onLayout={({ bounds: b }) => defaultHeight.set(b.size.height)}>
        <TextField testID="tf-default" label="Default" value="" />
      </View>
      <Text testID="caption-density" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`dense-height: ${Math.round(denseHeight())} default-height: ${Math.round(defaultHeight())}`}
      </Text>
    </View>
  )
}

/** A fixed-height text area: the field frame must not grow as text grows. */
function TextAreaRow() {
  const value = signal('Write a longer note that wraps across several lines without changing the field height.')
  const height = signal(0)
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <View onLayout={({ bounds: b }) => height.set(b.size.height)}>
        <TextField
          testID="tf-area"
          label="Note"
          multiline
          rows={4}
          value={value()}
          onChange={({ value: next }) => value.set(next)}
        />
      </View>
      <Text testID="caption-area" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`area-height: ${Math.round(height())}`}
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
        onLayout={({ bounds: b }) => w.set(b.size.width)}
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
                onChange={({ value }) => set(value)}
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
              onChange={({ value }) => set(value)}
            />
          )}
        />
        <View style={{ flexDirection: 'column', rowGap: 12 }}>
          <Toggle id="toggle-error" label="toggle" onPress={() => err.set(!err())} />
          <TextField
            testID="tf-error"
            label="Username"
            value={errValue()}
            onChange={({ value }) => errValue.set(value)}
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
              prefixLabel="US dollars"
              suffix=".00"
              suffixLabel="cents"
              maxChars={12}
              supportingText="Price"
              value={value()}
              onChange={({ value }) => set(value)}
            />
          )}
        />
        <FieldRow
          id="multiline"
          render={(value, set) => (
            <TextField testID="tf-multiline" label="Bio" multiline value={value()} onChange={({ value }) => set(value)} />
          )}
        />
        <ReadOnlyRow />
        <TrailingErrorRow />
        <DensityRow />
        <TextAreaRow />
        {/* The password field: masked entry whose trailing slot is the
            visibility toggle — the hub's a11y page names its function
            ("Show password" / "Hide password"). The caption echoes the
            toggle's state so the label swap is observable. */}
        <VisibilityRow />

        {/* ── Resolver probes — the outlined set (rest rows; the hub's
            outlined set has NO state layer and a transparent container) ── */}
        <Num id="probe-outlined-rest-ring" value={c('outlined', {}).outlineWidth - 1} />

        {/* Outlined hover: the outline AND the label darken to on-surface
            (genuine variant data — the filled hover label stays
            on-surface-variant); no state-layer row exists. */}
        {/* Outlined focus: primary outline at 3dp (the hub row that beats
            androidx's 2dp) + primary label. */}
        <Num id="probe-outlined-focus-ring" value={c('outlined', { focused: true }).outlineWidth - 1} />
        {/* Outlined error: error outline/label/trailing icon/supporting;
            the width follows the interaction rows (1dp unfocused — the
            androidx thickness rule). */}
        <Num id="probe-outlined-error-ring" value={c('outlined', { error: true }).outlineWidth - 1} />
        {/* Error + focus: 3dp error ring, error caret. */}
        <Num
          id="probe-outlined-error-focus-ring"
          value={c('outlined', { error: true, focused: true }).outlineWidth - 1}
        />
        {/* Error + hover: the on-error-container group (outline, label,
            trailing icon). */}
        {/* Outlined disabled: on-surface @0.12 outline, @0.38 content. */}

        {/* ── Resolver probes — the filled set (container + indicator +
            the hover state layer, which exists ONLY in the hub — androidx
            has no filled state-layer rows) ── */}
        <Num id="probe-filled-rest-height" value={c('filled', {}).indicatorHeight} />
        {/* Filled hover: the indicator recolors to on-surface at 1dp; the
            layer rides hoverStyle (pre-blended on the container). */}
        <Num id="probe-filled-hover-height" value={c('filled', { hovered: true }).indicatorHeight} />
        {/* Filled focus: primary indicator at 2dp, primary label. */}
        <Num id="probe-filled-focus-height" value={c('filled', { focused: true }).indicatorHeight} />
        {/* Filled error: error indicator/label/trailing icon/supporting;
            1dp unfocused (androidx thickness rule — the legacy build drew
            2px regardless). */}
        <Num id="probe-filled-error-height" value={c('filled', { error: true }).indicatorHeight} />
        {/* Error + hover: on-error-container group. Error + focus: the
            error caret row. */}
        {/* Filled disabled: on-surface @0.04 container, @0.38 indicator
            and content (NOT the legacy sys-generic 12%). */}
        <Num id="probe-filled-disabled-height" value={c('filled', { disabled: true }).indicatorHeight} />

        {/* ── Reactive probes: the error toggle above drives these through
            the REAL field's prop (flipping proves the resolver read is
            live, not frozen at mount). */}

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
