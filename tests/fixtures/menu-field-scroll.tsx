/**
 * Test fixture for tests/components/menu/menu-field-scroll.test.tsx — a menu's
 * scroll, gated on what it measures: a menu that fits mounts no Scroll (flat or
 * grouped, so nothing clips its groups' shadows), one that overflows its cap
 * does and is held to the room the Overlay has on its side. The rows cover the
 * field forms (flat and grouped `ExposedDropdown`s), the
 * `menu={{ scrollable: false }}` opt-out on `FieldMenuBox` and on the option
 * field built on it, and an anchored `<Menu scrollable>` with and without a
 * `maxHeight`.
 *
 * Every menu here rides the native Overlay, so no Scroll hosts the triggers
 * (there is no headless clip band to clear). The rows start 40dp down: the
 * room under every anchor is then LESS than the window-formula cap a menu
 * takes before the Overlay places it, so a menu that ignored its room would
 * reach past the window. `RoomProbe` is the control: a bare Overlay under a
 * trigger-sized anchor in the second row, echoing the room the Overlay
 * reports on its side.
 */

import type { JSX, ViewRef } from 'nsh'
import type { FieldMenuBoxScope } from '../../src/index'

import { mount, Overlay, signal, Text, View } from 'nsh'
import {
  Button,
  ExposedDropdown,
  FieldMenuBox,
  Menu,
  MenuGap,
  MenuGroup,
  MenuItem,
  MenuSectionLabel,
} from '../../src/index'
import { BaselineTheme } from './test-theme'

/** More rows than a landscape phone has room for under a field. */
const MANY = Array.from({ length: 12 }, (_, index) => `Option ${String(index + 1).padStart(2, '0')}`)
const TWENTY = Array.from({ length: 20 }, (_, index) => `Item ${String(index + 1).padStart(2, '0')}`)
/** Two labeled groups of four: with their labels, taller than a landscape phone's room. */
const GROUPED = [
  'Apple',
  'Apricot',
  'Banana',
  'Blueberry',
  'Basil',
  'Chive',
  'Mint',
  'Parsley',
]
/** A trigger's height, for the probe's anchor: it must end where its row's triggers do. */
const TRIGGER_HEIGHT = 40

function Echo(props: { testID: string, children?: JSX.Element }) {
  return (
    <View testID={props.testID}>
      <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>{props.children}</Text>
    </View>
  )
}

/** The column a field and its echo sit in. */
function FieldColumn(props: { children?: JSX.Element }): JSX.Element {
  return <View style={{ width: 240, flexDirection: 'column', rowGap: 6 }}>{props.children}</View>
}

/** An exposed dropdown with built-in rows; `scrollable` undefined leaves the menu prop alone. */
function DropdownRow(props: {
  id: string
  options: readonly string[]
  scrollable?: boolean
}) {
  const value = signal('')
  return (
    <FieldColumn>
      <ExposedDropdown
        label={props.id}
        testID={props.id}
        value={value()}
        options={props.options}
        menu={props.scrollable === undefined
          ? undefined
          : { scrollable: props.scrollable }}
        onChange={next => value.set(next)}
      />
      <Echo testID={`${props.id}-echo`}>{`picked ${value() || 'none'}`}</Echo>
    </FieldColumn>
  )
}

/** An exposed dropdown whose rows are two `MenuGroup`s (custom `children`). */
function GroupedDropdown() {
  const value = signal('none')
  return (
    <FieldColumn>
      <ExposedDropdown
        label="Grouped"
        testID="dd-grouped"
        value={value()}
        onChange={next => value.set(next)}
      >
        {scope => (
          <>
            <MenuGroup testID="dd-grouped-group-fruit">
              <MenuSectionLabel label="Fruit" />
              {GROUPED.slice(0, 4).map((option, index) => (
                <MenuItem
                  label={option}
                  selected={scope.value() === option}
                  testID={`dd-grouped-opt-${index}`}
                  onPress={() => scope.select(option)}
                />
              ))}
            </MenuGroup>
            <MenuGap />
            <MenuGroup testID="dd-grouped-group-herbs">
              <MenuSectionLabel label="Herbs" />
              {GROUPED.slice(4).map((option, index) => (
                <MenuItem
                  label={option}
                  selected={scope.value() === option}
                  testID={`dd-grouped-opt-${index + 4}`}
                  onPress={() => scope.select(option)}
                />
              ))}
            </MenuGroup>
          </>
        )}
      </ExposedDropdown>
      <Echo testID="dd-grouped-echo">{`picked ${value()}`}</Echo>
    </FieldColumn>
  )
}

/** A `FieldMenuBox` of its own (a plain trigger) opting out of the scroll. */
function BoxOptOut() {
  const picked = signal('none')
  return (
    <View style={{ width: 200, flexDirection: 'column', rowGap: 6 }}>
      <FieldMenuBox
        menu={{ scrollable: false }}
        menuTestID="box-noscroll-menu"
        trigger={(box: FieldMenuBoxScope) => (
          <View
            role="button"
            accessibilityLabel="Open box"
            testID="box-noscroll"
            onPress={() => box.openMenu()}
            style={{
              padding: 12,
              borderWidth: 1,
              borderColor: '#cccccc',
              borderRadius: 8,
            }}
          >
            <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Open box</Text>
          </View>
        )}
      >
        {(box: FieldMenuBoxScope) => (
          <>
            {MANY.map((option, index) => (
              <MenuItem
                label={option}
                testID={`box-noscroll-opt-${index}`}
                onPress={() => {
                  picked.set(option)
                  box.close()
                }}
              />
            ))}
          </>
        )}
      </FieldMenuBox>
      <Echo testID="box-noscroll-echo">{`picked ${picked()}`}</Echo>
    </View>
  )
}

/** A standalone anchored `<Menu scrollable>`, under its own trigger. */
function AnchoredScrollMenu(props: { id: string, maxHeight?: number }): JSX.Element {
  const open = signal(false)
  const picked = signal('none')
  let host: ViewRef | undefined
  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      <View style={{ position: 'relative' }} ref={node => (host = node)}>
        <Button
          variant="outlined"
          label={`Open ${props.id}`}
          testID={`dx-${props.id}`}
          onPress={() => open.set(true)}
        />
      </View>
      <Menu
        anchor={host}
        open={open()}
        onDismiss={() => open.set(false)}
        scrollable
        maxHeight={props.maxHeight}
        testID={`mx-${props.id}`}
      >
        {TWENTY.map((label, index) => (
          <MenuItem
            label={label}
            testID={`mx-${props.id}-${index}`}
            onPress={() => {
              picked.set(label)
              open.set(false)
            }}
          />
        ))}
      </Menu>
      <Echo testID={`mx-${props.id}-echo`}>{`picked ${picked()}`}</Echo>
    </View>
  )
}

/** The control: the room the Overlay has under an anchor in the second row. */
function RoomProbe() {
  const room = signal<number | null>(null)
  let host: ViewRef | undefined
  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      <View
        ref={node => (host = node)}
        style={{ position: 'relative', width: 1, height: TRIGGER_HEIGHT }}
      />
      <Overlay
        anchor={host}
        placement="bottom"
        align="start"
        offset={8}
        onPosition={e => room.set(e.available.height)}
        style={{ width: 1, height: 1, pointerEvents: 'none' }}
      >
        <View style={{ width: 1, height: 1 }} />
      </Overlay>
      <Echo testID="room-probe">{`room ${room() ?? 'none'}`}</Echo>
    </View>
  )
}

function LandscapeScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        columnGap: 24,
        paddingHorizontal: 16,
        paddingTop: 40,
      }}
      >
        <DropdownRow id="dd-scroll" options={MANY} />
        <GroupedDropdown />
        <DropdownRow id="dd-noscroll" options={MANY} scrollable={false} />
      </View>
      <View style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        columnGap: 24,
        paddingHorizontal: 16,
        marginTop: 16,
      }}
      >
        <AnchoredScrollMenu id="cap" />
        <AnchoredScrollMenu id="cap-max" maxHeight={480} />
        <AnchoredScrollMenu id="cap-min" maxHeight={120} />
        <BoxOptOut />
        <RoomProbe />
      </View>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <LandscapeScreen />
  </BaselineTheme>
))
