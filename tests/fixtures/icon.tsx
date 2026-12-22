/**
 * Icon slot fixture: the slot host, then the components that take an icon.
 *
 * `Host` feeds one `RenderIconSlot` from signals (the slot value, its size, its
 * colour and its stroke hint) and switches the slot between two constructors, an
 * element, an `<If>` and nothing; a second host takes a ternary. Each probe
 * (`probe`) shows the props it receives, counts its own mounts and unmounts,
 * and keeps a state only a remount loses.
 *
 * `Buttons` and `Bars` cover the component slots with both slot forms: Button's
 * toggle weight hint and loading slot, IconButton's, TopAppBar's leading and
 * action discrimination and names, and the default glyphs of SearchBar and of
 * the navigation rail's menu (the house glyph when no slot is given, the slot
 * when one is).
 */

import type { JSX } from 'nsh'
import type { IconProps, IconSlot } from '../../src/index'
import { cleanup, mount, Scroll, signal, Text, View } from 'nsh'
import { isIconConstructor, RenderIconSlot } from '../../src/foundation/icon-slot'
import { Button, IconButton, NavigationRail, SearchBar, TopAppBar } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

const TEXT = { fontSize: 14, lineHeight: 20, color: '#000000' }

/** Every probe's mounts and unmounts, by label. */
const life = signal<Record<string, { builds: number, disposed: number }>>({})

function countLife(label: string, event: 'builds' | 'disposed') {
  life.update((all) => {
    const mine = all[label] ?? { builds: 0, disposed: 0 }
    return {
      ...all,
      [label]: { ...mine, [event]: mine[event] + 1 },
    }
  })
}

/**
 * A probe icon: an icon's footprint, `<label>-probe`, a square of the size it is given whose
 * whole area is pressable (`<label>-icon`: pressing it flips a state of the probe's own,
 * `<label>-state`, "<label> fresh" until pressed, "<label> kept" after). Over the square, as
 * overlays a clipping host may cut (and never takes a press), `<label>-props` reads
 * `label:size|color|strokeWidth` (a dash for no hint).
 */
function probe(label: string): (props: IconProps) => JSX.Element {
  return (props) => {
    countLife(label, 'builds')
    cleanup(() => countLife(label, 'disposed'))
    const kept = signal(false)
    return (
      <View testID={`${label}-probe`} style={{ width: props.size, height: props.size }}>
        <View
          testID={`${label}-icon`}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
          }}
          onPress={() => kept.update(v => !v)}
        />
        <Text
          testID={`${label}-props`}
          style={[
            TEXT,
            {
              position: 'absolute',
              top: 0,
              left: 0,
              pointerEvents: 'none',
            },
          ]}
        >
          {`${label}:${props.size}|${props.color}|${props.strokeWidth ?? '-'}`}
        </Text>
        <Text
          testID={`${label}-state`}
          style={[
            TEXT,
            {
              position: 'absolute',
              top: 20,
              left: 0,
              pointerEvents: 'none',
            },
          ]}
        >
          {`${label} ${kept()
            ? 'kept'
            : 'fresh'}`}
        </Text>
      </View>
    )
  }
}

/** Slot values a caller holds: a const, the same function every time it is read. */
const PROBE_A = probe('a')
const PROBE_B = probe('b')
const PROBE_BUTTON = probe('button')
const PROBE_SELECTED = probe('selected')
const PROBE_LOADING = probe('loading')
const PROBE_ICON_BUTTON = probe('icon-button')
const PROBE_LEADING = probe('leading')
const PROBE_ACTION = probe('action')
const PROBE_RAW = probe('raw')
const PROBE_UNNAMED = probe('unnamed')
const PROBE_SEARCH = probe('search')
const PROBE_MENU = probe('menu')
const PROBE_MENU_EXPANDED = probe('menu-expanded')
const PROBE_DESTINATION = testIcon('destination')

/** A press target with no chrome: it flips a signal and mounts nothing. */
function Switch(props: { testID: string, label: string, onPress: () => void }) {
  return (
    <View testID={props.testID} onPress={props.onPress} style={{ padding: 4 }}>
      <Text style={TEXT}>{props.label}</Text>
    </View>
  )
}

/** The mounts and unmounts of every probe so far. */
function LifeCaption() {
  return <Text testID="c-life" style={TEXT}>{`life ${JSON.stringify(life())}`}</Text>
}

function Host() {
  const slot = signal<IconSlot | undefined>(PROBE_A)
  const color = signal('#444444')
  const size = signal(24)
  const strokeWidth = signal<number | undefined>(undefined)
  const inside = signal(false)
  const either = signal(false)
  const plain = <View testID="plain-icon" style={{ width: 24, height: 24 }} />
  const memo = <If when={inside()}><Text>memo</Text></If>
  return (
    <View style={{ rowGap: 8 }}>
      <View testID="host">
        <RenderIconSlot
          slot={slot()}
          size={size()}
          color={color()}
          strokeWidth={strokeWidth()}
        />
      </View>
      <View testID="either-host">
        <RenderIconSlot
          slot={either()
            ? <View testID="either-yes" style={{ width: 24, height: 24 }} />
            : <View testID="either-no" style={{ width: 24, height: 24 }} />}
          size={24}
          color={color()}
        />
      </View>
      <Text testID="memo-shape" style={TEXT}>
        {`memo ${typeof memo}:${typeof memo === 'function'
          ? memo.length
          : -1}:${isIconConstructor(memo)}`}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 8 }}>
        <Switch testID="set-a" label="slot a" onPress={() => slot.set(PROBE_A)} />
        <Switch testID="set-b" label="slot b" onPress={() => slot.set(PROBE_B)} />
        <Switch testID="set-plain" label="element" onPress={() => slot.set(plain)} />
        <Switch
          testID="set-thunk"
          label="thunk"
          onPress={() => slot.set(
            <If when={inside()} else={<Text testID="thunk-else" style={TEXT}>thunk else</Text>}>
              <Text testID="thunk-then" style={TEXT}>thunk then</Text>
            </If>,
          )}
        />
        <Switch testID="set-none" label="none" onPress={() => slot.set(undefined)} />
        <Switch testID="recolor" label="recolor" onPress={() => color.set('#bb0000')} />
        <Switch testID="grow" label="grow" onPress={() => size.set(32)} />
        <Switch testID="embolden" label="embolden" onPress={() => strokeWidth.set(2.5)} />
        <Switch testID="flip" label="flip" onPress={() => inside.update(v => !v)} />
        <Switch testID="flip-either" label="either" onPress={() => either.update(v => !v)} />
      </View>
    </View>
  )
}

function Buttons() {
  const selected = signal(false)
  const disabled = signal(false)
  const loading = signal(false)
  const iconButtonSelected = signal(false)
  const presses = signal(0)
  const bump = () => presses.update(n => n + 1)
  return (
    <View style={{ rowGap: 8 }}>
      <Button
        testID="btn"
        label="Constructor"
        icon={PROBE_BUTTON}
        selected={selected()}
        disabled={disabled()}
        onPress={bump}
      />
      <Button
        testID="btn-selected"
        label="Supplied"
        icon={testIcon('unselected')}
        selectedIcon={PROBE_SELECTED}
        selected
        onPress={bump}
      />
      <Button
        testID="btn-element"
        label="Element"
        icon={<View testID="btn-element-icon" style={{ width: 24, height: 24 }} />}
        onPress={bump}
      />
      <Button
        testID="btn-loading"
        label="Loading"
        icon={PROBE_LOADING}
        loading={loading()}
        onPress={bump}
      />
      <IconButton
        testID="ib"
        icon={PROBE_ICON_BUTTON}
        accessibilityLabel="Icon button"
        selected={iconButtonSelected()}
        onPress={bump}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 8 }}>
        <Switch testID="btn-select" label="select" onPress={() => selected.update(v => !v)} />
        <Switch testID="btn-disable" label="disable" onPress={() => disabled.update(v => !v)} />
        <Switch testID="btn-load" label="load" onPress={() => loading.update(v => !v)} />
        <Switch testID="ib-select" label="ib select" onPress={() => iconButtonSelected.update(v => !v)} />
      </View>
      <Text testID="c-presses" style={TEXT}>{`button pressed ${presses()}`}</Text>
    </View>
  )
}

function Bars() {
  const leadingPresses = signal(0)
  const customPresses = signal(0)
  const actionPresses = signal(0)
  const menuClicks = signal(0)
  const query = signal('')
  const bumpLeading = () => leadingPresses.update(n => n + 1)
  const bumpAction = () => actionPresses.update(n => n + 1)
  const bumpMenu = () => menuClicks.update(n => n + 1)
  const onQuery = ({ value }: { value: string }) => query.set(value)
  const customLeading = (
    <View
      testID="bar-custom-element"
      style={{ width: 48, height: 48 }}
      onPress={() => customPresses.update(n => n + 1)}
    />
  )
  return (
    <View style={{ rowGap: 8 }}>
      <TopAppBar
        testID="bar"
        title="Slots"
        leading={PROBE_LEADING}
        onLeadingPress={bumpLeading}
        actions={[
          { icon: PROBE_ACTION, accessibilityLabel: 'Star', onPress: bumpAction },
          PROBE_RAW,
        ]}
        actionLabels={['Star', 'Share']}
      />
      <TopAppBar
        testID="bar-named"
        title="Named"
        leading={PROBE_LEADING}
        leadingAccessibilityLabel="Back"
        onLeadingPress={bumpLeading}
        actions={[
          { icon: PROBE_UNNAMED, onPress: bumpAction },
          PROBE_RAW,
        ]}
      />
      <TopAppBar
        testID="bar-custom"
        title="Element"
        leading={customLeading}
        onLeadingPress={bumpLeading}
      />
      <SearchBar
        testID="search"
        value={query()}
        onChange={onQuery}
        leadingIcon={PROBE_SEARCH}
      />
      <SearchBar
        testID="search-default"
        value={query()}
        onChange={onQuery}
      />
      <SearchBar
        testID="search-none"
        value={query()}
        onChange={onQuery}
        leadingIcon={null}
      />
      <NavigationRail
        testID="rail"
        items={[
          { id: 'inbox', label: 'Inbox', icon: PROBE_DESTINATION },
        ]}
        value="inbox"
        menu={{ onClick: bumpMenu }}
      />
      <NavigationRail
        testID="rail-icon"
        items={[
          { id: 'inbox', label: 'Inbox', icon: PROBE_DESTINATION },
        ]}
        value="inbox"
        menu={{ icon: PROBE_MENU, onClick: bumpMenu }}
      />
      <NavigationRail
        testID="rail-slot"
        items={[
          { id: 'inbox', label: 'Inbox', icon: PROBE_DESTINATION },
        ]}
        value="inbox"
        variant="expanded"
        menu={{ icon: PROBE_MENU, expandedIcon: PROBE_MENU_EXPANDED }}
      />
      <View style={{ flexDirection: 'row', columnGap: 8 }}>
        <Text testID="c-leading" style={TEXT}>{`leading pressed ${leadingPresses()}`}</Text>
        <Text testID="c-custom" style={TEXT}>{`element pressed ${customPresses()}`}</Text>
        <Text testID="c-action" style={TEXT}>{`action pressed ${actionPresses()}`}</Text>
        <Text testID="c-menu" style={TEXT}>{`menu clicked ${menuClicks()}`}</Text>
      </View>
    </View>
  )
}

function IconDemoApp() {
  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ rowGap: 16, padding: 16 }}>
        <LifeCaption />
        <Host />
        <Buttons />
        <Bars />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <IconDemoApp />
  </BaselineTheme>
))
