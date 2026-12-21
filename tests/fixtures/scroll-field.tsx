/**
 * Test fixture for tests/components/scroll-field/scroll-field.test.tsx — the
 * generic ScrollField (androidx ScrollField.kt, the M3 scroll-field spec) with
 * the rows a playground cannot hold: the caller's imperative handle, a
 * controlled value change on a mounted wheel, the paired hour/minute and
 * amount/unit fields, the unknobbed `renderItem` slot and — each on its own
 * screen (`host.params.screen = "keyboard"` / `"edges"`), so the Tab walk
 * starts on it — the first-Tab keyboard flows: the paired text entry, and the
 * end and page keys at a finite list's edges. Every caption echoes
 * the component's committed index through its real onValueChange. The wheel's
 * drag, tap, wrap and disabled gate are driven through
 * `playgrounds/scroll-field/` (`./scroll-field-playground.test.tsx`).
 */

import type { ScrollFieldHandle, ScrollFieldTokenContract } from '../../src/index'

import { host, mount, Scroll, signal, Text, View } from 'nsh'
import { Button, SCROLL_FIELD_TOKEN_NAME, SCROLL_FIELD_TOKENS, ScrollField, scrollFieldColors, useCompTokens } from '../../src/index'
import { BaselineTheme } from './test-theme'

function Caption(props: { testID: string, children?: unknown }) {
  return (
    <View testID={props.testID}>
      <Text>{props.children as never}</Text>
    </View>
  )
}

function WheelApp() {
  const tokens = useCompTokens<ScrollFieldTokenContract>(
    SCROLL_FIELD_TOKEN_NAME,
    SCROLL_FIELD_TOKENS,
  )
  const fieldColors = () => scrollFieldColors(tokens)
  const basic = signal(3)
  const wrap = signal(4)
  const hour = signal(9)
  const minute = signal(30)
  const value = signal(5)
  const unit = signal(1)
  const dynamic = signal(2)
  const slot = signal(5)
  const apiValue = signal(3)
  const apiCommits = signal(0)
  const apiStartedAt = signal(0)
  const apiCommittedAt = signal(0)
  let apiAnimating = false
  let apiHandle: ScrollFieldHandle | undefined
  const UNITS = ['mg', 'g', 'kg'] as const

  return (
    <Scroll class="flex-1">
      <View class="flex-col gap-4 p-4">
        <View class="flex-col gap-2">
          <ScrollField
            testID="sf-basic"
            count={10}
            value={basic()}
            onValueChange={next => basic.set(next)}
            width={120}
            accessibilityLabel="Basic value 0 to 9"
          />
          <Caption testID="sf-basic-caption">basic:{basic()}</Caption>
        </View>

        <View class="flex-col gap-2">
          <ScrollField
            count={5}
            value={wrap()}
            onValueChange={next => wrap.set(next)}
            width={120}
            accessibilityLabel="Wrapping value 0 to 4"
          />
          <Caption testID="sf-wrap-caption">wrap:{wrap()}</Caption>
        </View>

        <View class="flex-row items-start gap-3">
          <ScrollField
            testID="sf-hour"
            count={24}
            value={hour()}
            onValueChange={next => hour.set(next)}
            formatItem={index => String(index).padStart(2, '0')}
            width={88}
            accessibilityLabel="Hour 0 to 23"
          />
          <View class="pt-12">
            <Text>:</Text>
          </View>
          <ScrollField
            testID="sf-minute"
            count={60}
            value={minute()}
            onValueChange={next => minute.set(next)}
            formatItem={index => String(index).padStart(2, '0')}
            width={88}
            accessibilityLabel="Minute 0 to 59"
          />
        </View>
        <Caption testID="sf-time-caption">
          {String(hour()).padStart(2, '0')}:{String(minute()).padStart(2, '0')}
        </Caption>

        <View class="flex-row items-start gap-3">
          <ScrollField
            testID="sf-value"
            count={10}
            value={value()}
            onValueChange={next => value.set(next)}
            width={88}
            accessibilityLabel="Amount 0 to 9"
          />
          <ScrollField
            testID="sf-unit"
            values={UNITS}
            value={unit()}
            onValueChange={next => unit.set(next)}
            width={88}
            accessibilityLabel="Unit"
          />
        </View>
        <Caption testID="sf-unit-caption">
          {value()} {UNITS[unit()] ?? '?'}
        </Caption>

        <View class="flex-col gap-2">
          <ScrollField
            testID="sf-api"
            handleRef={(handle) => {
              apiHandle = handle
            }}
            count={10}
            value={apiValue()}
            onValueChange={(next) => {
              apiCommits.update(n => n + 1)
              if (apiAnimating)
                apiCommittedAt.set(Date.now())
              apiValue.set(next)
            }}
            width={120}
            accessibilityLabel="API value 0 to 9"
          />
          <Caption testID="sf-api-caption">{`api:${apiValue()} commits:${apiCommits()}`}</Caption>
          <Caption testID="sf-api-ms">{`api-ms:${apiCommittedAt() - apiStartedAt()}`}</Caption>
          <View class="flex-row flex-wrap gap-2">
            <Button
              label="Instant 7"
              variant="tonal"
              onPress={() => apiHandle?.scrollToOption(7)}
              testID="sf-api-instant"
            />
            <Button
              label="Animate 8"
              variant="tonal"
              onPress={() => {
                apiStartedAt.set(Date.now())
                apiCommittedAt.set(0)
                apiAnimating = true
                void apiHandle?.animateScrollToOption(8).then(() => {
                  apiAnimating = false
                })
              }}
              testID="sf-api-animate"
            />
            <Button
              label="Animate then set 2"
              variant="outlined"
              onPress={() => {
                apiStartedAt.set(Date.now())
                apiCommittedAt.set(0)
                apiAnimating = true
                void apiHandle?.animateScrollToOption(8).then(() => {
                  apiAnimating = false
                })
                apiValue.set(2)
              }}
              testID="sf-api-interrupt"
            />
          </View>
        </View>

        <ScrollField
          testID="sf-dynamic"
          count={10}
          value={dynamic()}
          onValueChange={next => dynamic.set(next)}
          width={120}
          accessibilityLabel="Dynamic value"
        />
        <Caption testID="sf-dynamic-caption">dynamic:{dynamic()}</Caption>
        <Button
          label="Set 8"
          variant="tonal"
          onPress={() => dynamic.set(8)}
          testID="sf-dynamic-set"
        />

        {/* The caller's row slot: each row names its option, how far it sits toward the
            selected slot (the live selection, in percent) and whether it is the committed
            one — the values a custom row interpolates along. */}
        <ScrollField
          testID="sf-slot"
          count={10}
          value={slot()}
          onValueChange={next => slot.set(next)}
          width={120}
          accessibilityLabel="Slot value"
          renderItem={(index, selected, enabled, selection) => (
            <Text>
              {`slot:${index}:${Math.round(selection * 100)}:${selected
                ? 'S'
                : '-'}${enabled
                ? ''
                : 'x'}`}
            </Text>
          )}
        />
        <Caption testID="sf-slot-caption">slot:{slot()}</Caption>
        {/* Color probes: the token resolver's real mounted values (the
            headless API reads text spans only). */}
        <Caption testID="sf-colors">container:{fieldColors().container} content:{fieldColors().content} selected:{fieldColors().selectedContent} disabledContainer:{fieldColors().disabledContainer} disabledContent:{fieldColors().disabledContent}</Caption>

      </View>
    </Scroll>
  )
}

/**
 * The first-Tab keyboard screen: ONE field with the paired text entry allowed, so Tab lands on
 * the wheel and Space swaps it for the entry. The caption echoes the committed option and the
 * mode through the component's own callbacks.
 */
function KeyboardApp() {
  const entry = signal(9)
  const mode = signal('scroll')
  return (
    <Scroll class="flex-1">
      <View class="flex-col gap-2 p-4">
        <ScrollField
          testID="sf-kb-entry"
          count={10}
          value={entry()}
          onValueChange={next => entry.set(next)}
          allowTextInput
          onModeChange={next => mode.set(next)}
          width={120}
          accessibilityLabel="Entry value 0 to 9"
        />
        <Caption testID="sf-kb-caption">entry:{entry()} mode:{mode()}</Caption>
      </View>
    </Scroll>
  )
}

/**
 * The first-Tab keyboard screen for the end and page keys: ONE finite field, so Tab lands on the
 * wheel and its edges are a few keys away.
 */
function EdgesApp() {
  const edge = signal(5)
  return (
    <Scroll class="flex-1">
      <View class="flex-col gap-2 p-4">
        <ScrollField
          testID="sf-edge"
          count={10}
          looping={false}
          value={edge()}
          onValueChange={next => edge.set(next)}
          height={200}
          width={120}
          accessibilityLabel="Edge value 0 to 9"
        />
        <Caption testID="sf-edge-caption">edge:{edge()}</Caption>
      </View>
    </Scroll>
  )
}

/** Which screen a test opens: the whole catalog of rows, or one keyboard screen alone. */
const screen = String(host.params.screen ?? 'all')

mount(() => (
  <BaselineTheme>
    {screen === 'keyboard'
      ? <KeyboardApp />
      : screen === 'edges'
        ? <EdgesApp />
        : <WheelApp />}
  </BaselineTheme>
))
