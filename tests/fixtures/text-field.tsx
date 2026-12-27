/**
 * Test fixture for tests/components/text-field/text-field.test.tsx — what the
 * text fields playground cannot hold: the onLayout frame probes (the notch's
 * measurement primitive and its hugged label box, the dense and fixed-height
 * text areas), the caller's trailing-control slot, a ref-driven focus, the
 * prefix/suffix names the caller spells, the appearance rows (the indicator
 * anatomy), and the supporting text read as the input's description. The prop combinations are driven through the playground
 * (tests/components/text-field/text-field-playground.test.tsx).
 *
 * `host.params.screen = "click"` mounts the click-to-focus screen alone (the Tab walk starts on
 * its first stop): a button, one field per shape the box takes, the secure field (a pressable
 * INSIDE the box), a disabled field, a button, and the caption each field's focus and the caller's
 * `onPress` write.
 */

import type { InputRef, JSX } from 'nsh'

import { host, mount, Scroll, signal, Text, View } from 'nsh'
import { Button, SecureTextField, TextField } from '../../src/index'
import { BaselineTheme } from './test-theme'

/** A value probe for a numeric reading; the number rides the TEXT as `<id>: <n>`. */
function Num(props: { id: string, value: number }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>{`${props.id}: ${props.value}`}</Text>
    </View>
  )
}

/** One field with its own state and echo caption (prefixed with the id so assertions cannot cross rows). */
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

/** Secure field: the first Tab stop is its input, the next its visibility button. */
function SecureRow() {
  const visible = signal(false)
  const focused = signal(false)
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <SecureTextField
        testID="tf-secure"
        label="Password"
        value="secret"
        visible={visible()}
        onVisibleChange={next => visible.set(next)}
        onFocusChange={next => focused.set(next)}
      />
      <Text testID="caption-secure" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`secure-visible: ${visible()
          ? 'yes'
          : 'no'} focused: ${focused()
          ? 'yes'
          : 'no'}`}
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

/** Appearance: populated fields so the labels float; each variant in both appearances. */
function AppearanceRow() {
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <TextField testID="tf-expressive-filled" variant="filled" label="Name" value="Ada" />
      <TextField testID="tf-baseline-filled" variant="filled" appearance="baseline" label="Name" value="Ada" />
      <TextField testID="tf-expressive-outlined" variant="outlined" label="Name" value="Ada" />
      <TextField testID="tf-baseline-outlined" variant="outlined" appearance="baseline" label="Name" value="Ada" />
    </View>
  )
}

/** Supporting text as the input's description: none, helper, then error. */
function DescribedByRow() {
  const mode = signal(0)
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <TextField
        testID="tf-described"
        label="Email"
        value=""
        supportingText={mode() === 0
          ? undefined
          : mode() === 1
            ? 'Enter your work email'
            : 'Enter a valid email address'}
        error={mode() === 2}
      />
      <Button
        testID="tf-described-next"
        label="Next"
        onPress={() => mode.update(n => (n + 1) % 3)}
      />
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
        style={{
          fontSize: 12,
          lineHeight: 16,
          fontWeight: 400,
          letterSpacing: 0.4,
        }}
        onLayout={({ bounds: b }) => w.set(b.size.width)}
      >
        {props.text}
      </Text>
      <Num id={props.id} value={w()} />
    </View>
  )
}

function TextFieldDemoApp() {
  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 14, padding: 16 }}>
        <SecureRow />
        {/* Prefix and suffix names are the caller's spelling: no knob carries them. */}
        <FieldRow
          id="counter"
          initial="42"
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
        <ReadOnlyRow />
        <TrailingErrorRow />
        <DensityRow />
        <TextAreaRow />
        <AppearanceRow />
        <DescribedByRow />

        {/* ── The notch's measurement primitive: the onLayout advance
            width of a body-small label text (the same read the outlined
            notch's gap sizing uses). */}
        <TextField testID="tf-notch" label="Name" value="" />
        <MeasuredLabel id="probe-label-width" text="Name" />
      </View>
    </Scroll>
  )
}

/**
 * The click-to-focus screen: the box around the input is the input's press target. A button
 * before the fields and one after frame the Tab walk; each field reports its focus as one letter
 * (`o` outlined, `f` filled, `b` baseline, `s` secure) and the caller's `onPress` presses are
 * listed in order, so a press on a box, on the input itself and on the toggle inside the box each
 * leave their own trace.
 */
function ClickApp() {
  const outlined = signal(false)
  const filled = signal(false)
  const baseline = signal(false)
  const secure = signal(false)
  const visible = signal(false)
  const presses = signal<string[]>([])
  const press = (name: string) => presses.update(all => [...all, name])
  const yn = (on: boolean) => (on ? 'yes' : 'no')
  const buttonStyle = { padding: 8, backgroundColor: '#eeeeee' } as const
  const buttonText = { fontSize: 14, lineHeight: 20, color: '#000000' } as const
  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 14, padding: 16 }}>
        <View role="button" testID="tf-click-before" accessibilityLabel="Before" onPress={() => press('before')} style={buttonStyle}>
          <Text style={buttonText}>Before</Text>
        </View>
        <TextField
          testID="tf-click-outlined"
          label="Outlined"
          value=""
          onFocusChange={next => outlined.set(next)}
          onPress={() => press('outlined')}
        />
        <TextField
          testID="tf-click-filled"
          variant="filled"
          label="Filled"
          value=""
          onFocusChange={next => filled.set(next)}
          onPress={() => press('filled')}
        />
        <TextField
          testID="tf-click-baseline"
          appearance="baseline"
          label="Baseline"
          value=""
          onFocusChange={next => baseline.set(next)}
          onPress={() => press('baseline')}
        />
        <SecureTextField
          testID="tf-click-secure"
          label="Password"
          value="secret"
          visible={visible()}
          onVisibleChange={next => visible.set(next)}
          onFocusChange={next => secure.set(next)}
          onPress={() => press('secure')}
        />
        <TextField
          testID="tf-click-disabled"
          label="Disabled"
          value=""
          disabled
          onPress={() => press('disabled')}
        />
        <View role="button" testID="tf-click-after" accessibilityLabel="After" onPress={() => press('after')} style={buttonStyle}>
          <Text style={buttonText}>After</Text>
        </View>
        <Text testID="caption-click" style={buttonText}>
          {`o:${yn(outlined())} f:${yn(filled())} b:${yn(baseline())} s:${yn(secure())} v:${yn(visible())} presses:${presses().join('|') || 'none'}`}
        </Text>
      </View>
    </Scroll>
  )
}

/** Which screen a test opens: the catalog of rows, or the click-to-focus screen alone. */
const screen = String(host.params.screen ?? 'all')

mount(() => (
  <BaselineTheme>
    {screen === 'click'
      ? <ClickApp />
      : <TextFieldDemoApp />}
  </BaselineTheme>
))
