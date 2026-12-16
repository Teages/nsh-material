/**
 * Fixture for the rich tooltip's NEUTRAL wrapper and its HOVER-ONLY trigger
 * (`tests/components/rich-tooltip/rich-tooltip.test.tsx`).
 *
 * The neutral wrapper is out of the accessibility tree and the Tab order
 * (`accessible={false}`, `focusable={false}`), so the Button inside is the one
 * element and the one focus stop; the pointer hover still reveals the
 * transient rich tooltip. This is the plain tooltip's neutral contract applied
 * to the rich variant — the hub's rich tooltip is normally anchored to a
 * control, whose own role/name/focus must survive.
 *
 * A neutral wrapper takes no press of its own either, and `trigger="hover"`
 * makes one of any wrapper. Around a BARE tile nothing in the tooltip then
 * hears a press, so a tap falls through to the surface BEHIND it: that surface
 * (`kb-rich-neutral-behind`) counts what comes through, which is how a test
 * sees that the wrapper took none. It is no Tab stop itself, so a traversal
 * goes Button → the Button after the tiles, over every wrapper on the way.
 *
 * The hover-only trigger also wraps a CONTROL (a Button of its own, outside
 * that surface): the Button keeps its press, and the tooltip steps aside for
 * it — a pointer going down hides the tooltip and cancels a reveal in flight.
 */

import { mount, signal, Text, View } from 'nsh'
import { Button, RichTooltip } from '../../src/index'
import { BaselineTheme } from './test-theme'

const ROW_TEXT = { fontSize: 14, lineHeight: 20, color: '#000000' }

const presses = signal(0)
const through = signal(0)
const pinActions = signal(0)
const afterPresses = signal(0)
const hoverPresses = signal(0)

/** A bare 48pt tile: no press, focus or name of its own. */
function Tile(props: { id: string, label: string }) {
  return (
    <View
      testID={props.id}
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

function RichNeutralScreen() {
  return (
    <View style={{ padding: 24, rowGap: 12, backgroundColor: '#fffbfe' }}>
      {/* Somewhere else for the pointer to go, above every pill: no press, no tooltip. */}
      <View style={{ flexDirection: 'row', columnGap: 8 }}>
        <View testID="kb-rich-hover-away" style={{ width: 48, height: 48, backgroundColor: '#eeeeee' }} />
        <Text testID="kb-rich-neutral-through" style={ROW_TEXT}>{`through presses:${through()}`}</Text>
      </View>

      <RichTooltip text="Neutral rich tip" wrapper="neutral" testID="kb-rich-neutral">
        <Button
          variant="outlined"
          size="sm"
          label="Neutral rich anchor"
          testID="kb-rich-neutral-button"
          onPress={() => presses.update(n => n + 1)}
        />
      </RichTooltip>
      <Text testID="kb-rich-neutral-presses">{`neutral presses:${presses()}`}</Text>

      {/* The surface behind the bare tiles: it hears the press a neutral (or hover-only) wrapper
          lets through, and is no Tab stop. */}
      <View
        onPress={() => through.update(n => n + 1)}
        focusable={false}
        accessible={false}
        testID="kb-rich-neutral-behind"
        style={{ rowGap: 12 }}
      >
        <RichTooltip text="Neutral tile tip" wrapper="neutral" testID="kb-rich-neutral-tile">
          <Tile id="kb-rich-neutral-tile-anchor" label="Neutral tile" />
        </RichTooltip>
        <RichTooltip
          text="Neutral persistent tip"
          wrapper="neutral"
          action={{
            label: 'Undo',
            onPress: () => pinActions.update(n => n + 1),
          }}
          testID="kb-rich-neutral-pin"
        >
          <Tile id="kb-rich-neutral-pin-anchor" label="Persistent tile" />
        </RichTooltip>
        {/* The pointer alone reveals this one, after its delay, whatever `wrapper` says (the
            default here): no press, long press or focus of the wrapper's own. */}
        <RichTooltip text="Hover only" trigger="hover" delay={400} testID="kb-rich-hover">
          <Tile id="kb-rich-hover-anchor" label="Hover only" />
        </RichTooltip>
      </View>
      <Text testID="kb-rich-neutral-pin-actions" style={ROW_TEXT}>{`pin actions:${pinActions()}`}</Text>

      {/* The stop after the tiles: a traversal must reach it over every wrapper above. */}
      <Button
        variant="outlined"
        size="sm"
        label="After the tiles"
        testID="kb-rich-hover-after-button"
        onPress={() => afterPresses.update(n => n + 1)}
      />
      <Text testID="kb-rich-hover-after-presses">{`after presses:${afterPresses()}`}</Text>

      {/* The hover-only trigger around a control of its own: the Button's press is the Button's, and
          the tooltip gets out of its way. Its pill opens below, over nothing a test needs. */}
      <RichTooltip text="Hover with a button" trigger="hover" delay={400} testID="kb-rich-hover-btn">
        <Button
          variant="outlined"
          size="sm"
          label="Hover button anchor"
          testID="kb-rich-hover-btn-control"
          onPress={() => hoverPresses.update(n => n + 1)}
        />
      </RichTooltip>
      <Text testID="kb-rich-hover-btn-presses" style={ROW_TEXT}>{`hover button presses:${hoverPresses()}`}</Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <RichNeutralScreen />
  </BaselineTheme>
))
