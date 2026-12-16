/**
 * Test fixture for tests/components/rich-tooltip/rich-tooltip-content.test.tsx — the rich
 * tooltip's caller-facing body and trigger controls: a `content` body in place of the text, the
 * hover `delay` (a fresh reveal's — a hand-off from another tooltip skips it), and `disabled`.
 * Lives in tests/fixtures/.
 *
 * The controls sit FIRST: a pill opens below its anchor, so nothing a test has to press while a
 * tooltip shows may stand under one. Every tooltip shares the `dx-off` toggle, so a test can turn
 * one off while it is showing; the transient rows carry a long explicit window, so no auto-hide
 * races the toggles. The toggle is the screen's first pressable and `rc-tap`'s wrapper the second:
 * from a fresh start the second Tab lands on that wrapper (the keyboard focus is a reveal channel).
 */

import { mount, signal, Text, View } from 'nsh'
import { RichTooltip } from '../../src/index'
import { BaselineTheme } from './test-theme'

const ROW_TEXT = { fontSize: 14, lineHeight: 20, color: '#000000' }

/** The wrapped content: a 48pt tile the hover and the presses land on. */
function Tile(props: { id: string, label: string }) {
  return (
    <View
      testID={`${props.id}-anchor`}
      style={{
        height: 48,
        width: 160,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#eeeeee',
      }}
    >
      <Text style={ROW_TEXT}>{props.label}</Text>
    </View>
  )
}

function RichTooltipContentApp() {
  const actions = signal(0)
  const dismissals = signal(0)
  const off = signal(false)
  const bump = () => actions.update(n => n + 1)
  const dismissed = () => dismissals.update(n => n + 1)

  return (
    <View style={{
      flex: 1,
      backgroundColor: '#ffffff',
      padding: 16,
      rowGap: 16,
    }}
    >
      <View style={{ flexDirection: 'row', columnGap: 8 }}>
        <View
          role="button"
          testID="dx-off"
          onPress={() => off.update(value => !value)}
          style={{ padding: 8, backgroundColor: '#dddddd' }}
        >
          <Text style={ROW_TEXT}>{off()
            ? 'Tooltips off'
            : 'Tooltips on'}
          </Text>
        </View>
        {/* Somewhere else for the pointer to go: no press, no tooltip. */}
        <View testID="rc-away" style={{ width: 48, height: 48, backgroundColor: '#eeeeee' }} />
      </View>

      {/* A persistent tooltip: a tap, a long press or the keyboard focus reveals it. */}
      <RichTooltip
        headline="Archive"
        text="Moved to your archive"
        action={{ label: 'Undo', onPress: bump }}
        disabled={off()}
        onDismiss={dismissed}
        testID="rc-tap"
      >
        <Tile id="rc-tap" label="Tap anchor" />
      </RichTooltip>

      {/* A `content` body with an action, neither headline nor text. */}
      <RichTooltip
        content={(
          <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 8 }}>
            <Text testID="rc-body" style={ROW_TEXT}>Saved 2 minutes ago</Text>
            <View
              role="button"
              testID="rc-pin"
              onPress={bump}
              style={{ padding: 4 }}
            >
              <Text style={ROW_TEXT}>Pin</Text>
            </View>
          </View>
        )}
        accessibilityLabel="Save status"
        action={{ label: 'Done', onPress: bump }}
        disabled={off()}
        onDismiss={dismissed}
        testID="rc-content"
      >
        <Tile id="rc-content" label="Content anchor" />
      </RichTooltip>

      {/* A headline over a `content` body: the body line is the caller's. */}
      <RichTooltip
        headline="Save status"
        content={<Text testID="rc-mixed-body" style={ROW_TEXT}>Saved 2 minutes ago</Text>}
        disabled={off()}
        onDismiss={dismissed}
        testID="rc-mixed"
      >
        <Tile id="rc-mixed" label="Mixed anchor" />
      </RichTooltip>

      {/* The hover channels: no delay (the default), a delay, and a transient that can be turned
          off while it shows. A second delayed one follows the first: the pointer moving on from one
          to the other is a hand-off (the next reveals at once), not a fresh reveal. */}
      <RichTooltip text="At once" disabled={off()} onDismiss={dismissed} testID="rc-now">
        <Tile id="rc-now" label="Now anchor" />
      </RichTooltip>
      <RichTooltip
        text="After a delay"
        delay={400}
        disabled={off()}
        onDismiss={dismissed}
        testID="rc-delay"
      >
        <Tile id="rc-delay" label="Delay anchor" />
      </RichTooltip>
      <RichTooltip
        text="Next after a delay"
        delay={400}
        disabled={off()}
        onDismiss={dismissed}
        testID="rc-next"
      >
        <Tile id="rc-next" label="Next anchor" />
      </RichTooltip>
      <RichTooltip
        text="Still up"
        autoHideMs={60000}
        disabled={off()}
        onDismiss={dismissed}
        testID="rc-off"
      >
        <Tile id="rc-off" label="Off anchor" />
      </RichTooltip>

      <Text testID="c-rc" style={ROW_TEXT}>
        {`actions:${actions()} dismissals:${dismissals()}`}
      </Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <RichTooltipContentApp />
  </BaselineTheme>
))
