/**
 * Test fixture for tests/components/menu/menu-field-composable.test.tsx —
 * the composable anchor/scope API: custom `children` (render-prop and static
 * JSX) on the three option fields, controllable `open`/`onOpenChange` and
 * `query`/`onQueryChange`, and direct `FieldMenuBox` composition.
 *
 * Behaviour only: values, selected flags and event logs are echoed as text so
 * assertions cannot cross rows. The token projections and rendered visuals are
 * owned by their declarations and the token suites, never replayed here.
 */

import type { JSX } from 'nsh'
import type { FieldMenuBoxScope } from '../../src/index'

import { mount, Scroll, signal, Text, View } from 'nsh'
import {
  AutocompleteField,
  ExposedDropdown,
  FieldMenuBox,
  MenuGap,
  MenuGroup,
  MenuItem,
  MenuSectionLabel,
  MultiAutocompleteField,
} from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

const FRUIT = ['Apple', 'Banana'] as const
const PLACES = ['Paris', 'Lisbon', 'London', 'Rome'] as const

interface CatalogItem {
  id: string
  label: string
  group: string
}

const CATALOG: CatalogItem[] = [
  { id: 'apple', label: 'Apple', group: 'Fruit' },
  { id: 'apricot', label: 'Apricot', group: 'Fruit' },
  { id: 'banana', label: 'Banana', group: 'Fruit' },
  { id: 'basil', label: 'Basil', group: 'Herbs' },
  { id: 'chive', label: 'Chive', group: 'Herbs' },
]

const CATALOG_GROUPS = ['Fruit', 'Herbs'] as const

function catalogGroups(query: string): { name: string, items: CatalogItem[] }[] {
  const q = query.trim().toLowerCase()
  return CATALOG_GROUPS
    .map(name => ({
      name,
      items: CATALOG.filter(item =>
        item.group === name && (q === '' || item.label.toLowerCase().includes(q))),
    }))
    .filter(group => group.items.length > 0)
}

function filterPlaces(query: string): string[] {
  const q = query.trim().toLowerCase()
  return PLACES.filter(place => q === '' || place.toLowerCase().includes(q))
}

function Caption(props: { testID?: string, children?: JSX.Element }) {
  return (
    <View testID={props.testID}>
      <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>{props.children}</Text>
    </View>
  )
}

function Action(props: { label: string, testID: string, onPress: () => void }) {
  return (
    <View
      role="button"
      accessibilityLabel={props.label}
      testID={props.testID}
      onPress={props.onPress}
      style={{
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderWidth: 1,
        borderColor: '#cccccc',
        borderRadius: 6,
      }}
    >
      <Text style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>{props.label}</Text>
    </View>
  )
}

function ExposedCustomDemo() {
  const value = signal('Apple')
  const events = signal<string[]>([])
  const log = (event: string) => events.update(all => [...all, event])
  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      <Caption>ExposedDropdown custom children</Caption>
      <ExposedDropdown
        label="Exposed custom"
        testID="ex-custom"
        options={['Ignored']}
        value={value()}
        onChange={(next) => {
          value.set(next)
          log(`change:${next}`)
        }}
        onOpenChange={next => log(`open:${next}`)}
      >
        {scope => (
          <>
            <MenuGroup testID="ex-custom-group">
              <MenuSectionLabel
                label="Favorites"
                supportingText="Quick picks"
                testID="ex-custom-section"
              />
              <MenuItem
                label="Apple"
                supportingText="Crisp"
                icon={testIcon('star')}
                selected={scope.value() === 'Apple'}
                testID="ex-custom-apple"
                onPress={() => scope.select('Apple')}
              />
              <MenuItem
                label="Banana"
                supportingText="Ripe"
                icon={testIcon('check')}
                selected={scope.value() === 'Banana'}
                testID="ex-custom-banana"
                onPress={() => scope.select('Banana')}
              />
            </MenuGroup>
            <MenuGap testID="ex-custom-gap" />
            <MenuGroup testID="ex-custom-more">
              <MenuItem
                label="Cherry"
                testID="ex-custom-cherry"
                onPress={() => scope.select('Cherry')}
              />
              <MenuItem
                label="Cancel"
                testID="ex-custom-cancel"
                onPress={() => scope.close()}
              />
            </MenuGroup>
          </>
        )}
      </ExposedDropdown>
      <Caption testID="ex-custom-value">{`ex-custom value: ${value()}`}</Caption>
      <Caption testID="ex-custom-events">{`ex-custom events: ${events().join('|') || 'none'}`}</Caption>
    </View>
  )
}

function ExposedStaticDemo() {
  const value = signal('None')
  const events = signal<string[]>([])
  const log = (event: string) => events.update(all => [...all, event])
  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      <Caption>ExposedDropdown static children</Caption>
      <ExposedDropdown
        label="Exposed static"
        testID="ex-static"
        value={value()}
      >
        <MenuItem
          label="Static A"
          testID="ex-static-a"
          onPress={() => {
            value.set('Static A')
            log('static:A')
          }}
        />
        <MenuItem
          label="Static B"
          testID="ex-static-b"
          onPress={() => {
            value.set('Static B')
            log('static:B')
          }}
        />
      </ExposedDropdown>
      <Caption testID="ex-static-value">{`ex-static value: ${value()}`}</Caption>
      <Caption testID="ex-static-events">{`ex-static events: ${events().join('|') || 'none'}`}</Caption>
    </View>
  )
}

function AutocompleteCustomDemo() {
  const query = signal('')
  const selected = signal<string | undefined>(undefined)
  const events = signal<string[]>([])
  const log = (event: string) => events.update(all => [...all, event])
  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      <Caption>AutocompleteField custom children</Caption>
      <AutocompleteField
        label="Autocomplete custom"
        placeholder="Type to filter"
        testID="ac-custom"
        value={query()}
        selected={selected()}
        options={['Ignored']}
        onChange={(next) => {
          query.set(next)
          log(`change:${next}`)
        }}
        onSelect={(next) => {
          query.set(next)
          selected.set(next)
          log(`select:${next}`)
        }}
      >
        {(scope) => {
          const groups = () => catalogGroups(scope.query())
          return (
            <>
              <If when={groups().length === 0}>
                <MenuItem label="No matches" testID="ac-custom-empty" />
              </If>
              <Each of={groups()} key={group => group.name}>
                {group => (
                  <MenuGroup testID={`ac-custom-group-${group().name.toLowerCase()}`}>
                    <MenuSectionLabel label={group().name} />
                    <Each of={group().items} key={item => item.id}>
                      {item => (
                        <MenuItem
                          label={item().label}
                          supportingText={item().group}
                          selected={scope.selected() === item().label}
                          testID={`ac-custom-${item().id}`}
                          onPress={() => scope.select(item().label)}
                        />
                      )}
                    </Each>
                  </MenuGroup>
                )}
              </Each>
            </>
          )
        }}
      </AutocompleteField>
      <Caption testID="ac-custom-selected">{`ac-custom selected: ${selected() ?? 'none'}`}</Caption>
      <Caption testID="ac-custom-events">{`ac-custom events: ${events().join('|') || 'none'}`}</Caption>
    </View>
  )
}

function AutocompleteBuiltinDemo() {
  const query = signal('')
  const events = signal<string[]>([])
  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      <Caption>AutocompleteField built-in options</Caption>
      <AutocompleteField
        label="Autocomplete builtin"
        placeholder="Type to filter"
        testID="ac-builtin"
        value={query()}
        options={FRUIT}
        onChange={(next) => {
          query.set(next)
          events.update(all => [...all, `change:${next}`])
        }}
      />
      <Caption testID="ac-builtin-events">{`ac-builtin events: ${events().join('|') || 'none'}`}</Caption>
    </View>
  )
}

function MultiCustomDemo() {
  const values = signal<string[]>(['Paris'])
  const query = signal('')
  const events = signal<string[]>([])
  const log = (event: string) => events.update(all => [...all, event])
  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      <Caption>MultiAutocompleteField custom children (controlled query)</Caption>
      <MultiAutocompleteField
        label="Multi custom"
        testID="multi"
        values={values()}
        query={query()}
        onQueryChange={(next) => {
          query.set(next)
          log(`query:${next}`)
        }}
        onChange={(next) => {
          values.set(next)
          log(`values:${next.join(',') || 'none'}`)
        }}
      >
        {(scope) => {
          const matches = () => filterPlaces(scope.query())
          return (
            <>
              <MenuGroup testID="multi-group">
                <MenuSectionLabel label="Places" />
                <Each of={matches()} key={place => place}>
                  {place => (
                    <MenuItem
                      label={place()}
                      selected={scope.values().includes(place())}
                      selectMode="multiple"
                      testID={`multi-opt-${place().toLowerCase()}`}
                      onPress={() => scope.toggle(place())}
                    />
                  )}
                </Each>
              </MenuGroup>
              <If when={scope.query() !== ''}>
                <MenuItem
                  label="Clear filter"
                  testID="multi-clear"
                  onPress={() => scope.clearQuery()}
                />
              </If>
            </>
          )
        }}
      </MultiAutocompleteField>
      <Caption testID="multi-values">{`multi values: ${values().join(',') || 'none'}`}</Caption>
      <Caption testID="multi-query">{`multi query: ${query() || '(empty)'}`}</Caption>
      <Caption testID="multi-events">{`multi events: ${events().join('|') || 'none'}`}</Caption>
    </View>
  )
}

function MultiFreeDemo() {
  const values = signal<string[]>(['Lisbon'])
  const events = signal<string[]>([])
  const log = (event: string) => events.update(all => [...all, event])
  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      <Caption>MultiAutocompleteField custom children (uncontrolled query)</Caption>
      <MultiAutocompleteField
        label="Multi free"
        testID="multi-free"
        values={values()}
        onChange={(next) => {
          values.set(next)
          log(`values:${next.join(',') || 'none'}`)
        }}
      >
        {(scope) => {
          const matches = () => filterPlaces(scope.query())
          return (
            <>
              <MenuItem
                label="Use Rome"
                testID="multi-free-set-rome"
                onPress={() => scope.setQuery('Rome')}
              />
              <MenuItem
                label="Clear query"
                testID="multi-free-clear"
                onPress={() => scope.clearQuery()}
              />
              <Each of={matches()} key={place => place}>
                {place => (
                  <MenuItem
                    label={place()}
                    selected={scope.values().includes(place())}
                    selectMode="multiple"
                    testID={`multi-free-opt-${place().toLowerCase()}`}
                    onPress={() => scope.toggle(place())}
                  />
                )}
              </Each>
            </>
          )
        }}
      </MultiAutocompleteField>
      <Caption testID="multi-free-values">{`multi-free values: ${values().join(',') || 'none'}`}</Caption>
      <Caption testID="multi-free-events">{`multi-free events: ${events().join('|') || 'none'}`}</Caption>
    </View>
  )
}

function ControlledOpenDemo() {
  const exposedOpen = signal(false)
  const acOpen = signal(false)
  const acValue = signal('')
  const multiOpen = signal(false)
  const multiValues = signal<string[]>(['Paris'])
  const disabledOpen = signal(false)
  const events = signal<string[]>([])
  const log = (event: string) => events.update(all => [...all, event])
  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      <Caption>Controlled open / disabled gating</Caption>
      <View style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        columnGap: 6,
        rowGap: 6,
      }}
      >
        <Action label="Ex open" testID="ctrl-ex-open" onPress={() => exposedOpen.set(true)} />
        <Action label="Ex close" testID="ctrl-ex-close" onPress={() => exposedOpen.set(false)} />
        <Action label="Ac open" testID="ctrl-ac-open" onPress={() => acOpen.set(true)} />
        <Action label="Ac close" testID="ctrl-ac-close" onPress={() => acOpen.set(false)} />
        <Action label="Multi open" testID="ctrl-multi-open" onPress={() => multiOpen.set(true)} />
        <Action label="Multi close" testID="ctrl-multi-close" onPress={() => multiOpen.set(false)} />
        <Action label="Disabled open" testID="ctrl-dis-open" onPress={() => disabledOpen.set(true)} />
      </View>
      <ExposedDropdown
        label="Controlled exposed"
        testID="ctrl-ex"
        value="Apple"
        options={FRUIT}
        open={exposedOpen()}
        onOpenChange={(next) => {
          exposedOpen.set(next)
          log(`ex:${next}`)
        }}
      />
      <AutocompleteField
        label="Controlled autocomplete"
        testID="ctrl-ac"
        value={acValue()}
        options={FRUIT}
        onChange={next => acValue.set(next)}
        open={acOpen()}
        onOpenChange={(next) => {
          acOpen.set(next)
          log(`ac:${next}`)
        }}
      />
      <MultiAutocompleteField
        label="Controlled multi"
        testID="ctrl-multi"
        values={multiValues()}
        options={PLACES}
        onChange={next => multiValues.set(next)}
        open={multiOpen()}
        onOpenChange={(next) => {
          multiOpen.set(next)
          log(`multi:${next}`)
        }}
      />
      <ExposedDropdown
        label="Disabled exposed"
        testID="ctrl-dis"
        value="Apple"
        options={FRUIT}
        disabled
        open={disabledOpen()}
        onOpenChange={(next) => {
          disabledOpen.set(next)
          log(`dis:${next}`)
        }}
      />
      <Caption testID="ctrl-events">{`ctrl events: ${events().join('|') || 'none'}`}</Caption>
    </View>
  )
}

function BoxDemo() {
  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      <Caption>FieldMenuBox direct</Caption>
      <FieldMenuBox
        tokenScope="select"
        menu={{ panelLabel: 'Composable menu', scrollable: true }}
        menuTestID="box-menu"
        trigger={(box: FieldMenuBoxScope) => (
          <View
            role="combobox"
            accessibilityLabel="Composable trigger"
            accessibilityState={{
              expanded: box.expanded(),
            }}
            testID="box-trigger"
            onPress={() => box.openMenu()}
            style={{ padding: 10, backgroundColor: '#eeeeee' }}
          >
            <Text testID="box-state" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              {box.expanded()
                ? 'box open'
                : 'box closed'}
            </Text>
          </View>
        )}
      >
        {(box: FieldMenuBoxScope) => (
          <MenuGroup testID="box-group">
            <MenuSectionLabel label="Actions" />
            <MenuItem label="Box one" testID="box-one" onPress={() => box.close()} />
            <MenuItem label="Box two" testID="box-two" onPress={() => box.close()} />
          </MenuGroup>
        )}
      </FieldMenuBox>
      <FieldMenuBox
        tokenScope="none"
        menuTestID="box-none-menu"
        trigger={(box: FieldMenuBoxScope) => (
          <View
            role="button"
            accessibilityLabel="Plain box trigger"
            accessibilityState={{
              expanded: box.expanded(),
            }}
            testID="box-none-trigger"
            onPress={() => box.openMenu()}
            style={{ padding: 10, backgroundColor: '#eeeeee' }}
          >
            <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Open plain box</Text>
          </View>
        )}
      >
        <MenuItem label="Plain row" testID="box-none-row" />
      </FieldMenuBox>
    </View>
  )
}

function ComposableScreen() {
  return (
    <Scroll testID="composable-scroll" style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 16, padding: 16 }}>
        <ExposedCustomDemo />
        <ExposedStaticDemo />
        <AutocompleteCustomDemo />
        <AutocompleteBuiltinDemo />
        <MultiCustomDemo />
        <MultiFreeDemo />
        <ControlledOpenDemo />
        <BoxDemo />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <ComposableScreen />
  </BaselineTheme>
))
