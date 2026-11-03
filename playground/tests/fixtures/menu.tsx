/**
 * Test fixture for the tests/components/menu/ suites — a screen exercising the rebuilt
 * anchored dropdown across both align values, the item states (selected /
 * disabled), the trailing slots + divider anatomy, the dismissal paths
 * (outside-press catcher / Escape / item press) and probe Texts bound to
 * the menu token nodes + menuItemColors with the component token tree (the
 * panel, its fill
 * and the state layers draw on Views, unreadable by spanStyle). Lives in
 * playground/.
 *
 * HOSTING (SCROLL-CLIP rule; playground/fixtures/fab-menu.tsx precedent): the anchored
 * menus ride the legacy API — a `relative` parent inside the Scroll — so they
 * cannot be root-hosted like the full-screen overlays; the demo keeps every
 * upward-opening panel (and its trigger) below ≥184dp of scroll content (the
 * 200dp top spacer + the first section), since headless `shown()` clips a
 * vertical Scroll's content above the scroll content origin.
 */

import type { AnimatedColor, ListTokenContract, MenuTokenContract } from '@teages/native-shell-material'
import type { JSX } from 'nsh'
import { Button, LIST_TOKENS, Menu, MENU_TOKEN_NAME, MENU_TOKENS, MenuDivider, MenuItem, menuItemColors, useCompTokens } from '@teages/native-shell-material'
import { mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

function Caption(props: { children: string }) {
  return <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>{props.children}</Text>
}

/**
 * Probe Texts bound to the colors resolvers (the panel fill, the selection
 * fill and the state layers draw on Views — span-unreadable; the resolver values
 * ride the probe text's COLOR, per the encoded-probe precedent). Each probe
 * reads the SAME resolver the rows paint with, at an explicit interaction
 * state, so the per-state token rows are observable headlessly.
 */
function ProbeRow() {
  const tokens = useCompTokens<MenuTokenContract>(MENU_TOKEN_NAME, MENU_TOKENS)
  const list = useCompTokens<ListTokenContract>('list', LIST_TOKENS)
  const plain = () => menuItemColors({}, list, tokens)
  const hover = () => menuItemColors({ interaction: 'hover' }, list, tokens)
  const focus = () => menuItemColors({ interaction: 'focus' }, list, tokens)
  const pressed = () => menuItemColors({ interaction: 'pressed' }, list, tokens)
  const sel = () => menuItemColors({ selected: true }, list, tokens)
  const off = () => menuItemColors({ disabled: true }, list, tokens)
  const probe = (id: string, color: () => AnimatedColor | string | null): JSX.Element => (
    <View testID={`p-${id}`}>
      <Text style={{ fontSize: 14, lineHeight: 20, color: color() ?? '#00000000' }}>{`p-${id}`}</Text>
    </View>
  )
  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      {probe('container', () => tokens.container.color())}
      {probe('label', () => plain().label)}
      {probe('icon', () => plain().leadingIcon)}
      {probe('trailing-icon', () => plain().trailingIcon)}
      {probe('trailing-text', () => plain().trailingText)}
      {probe('hover', () => hover().stateLayer)}
      {probe('focus', () => focus().stateLayer)}
      {probe('pressed', () => pressed().stateLayer)}
      {probe('hover-bg', () => plain().hoverBackground)}
      {probe('focus-bg', () => plain().focusBackground)}
      {probe('ripple', () => plain().ripple)}
      {probe('sel-label', () => sel().label)}
      {probe('sel-container', () => sel().container)}
      {probe('sel-state-layer', () => sel().stateLayer)}
      {probe('off-label', () => off().label)}
      {probe('off-icon', () => off().leadingIcon)}
      {probe('off-trailing-icon', () => off().trailingIcon)}
    </View>
  )
}

function MenuDemoApp() {
  const sortOpen = signal(false)
  const sortPick = signal('List view')
  const choiceOpen = signal(false)
  const choice = signal('—')
  const events = signal<string[]>([])
  const log = (msg: string) => events.update(e => [...e, msg])

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <Scroll style={{ flex: 1 }}>
        <View style={{ flexDirection: 'column', rowGap: 24, padding: 16 }}>
          {/* Headless screen engine: scroll content ABOVE the content
              origin is clipped (nsh-testing screen.rs shown()) — the
              first row's controls must sit below the scroll origin
              (≥184dp of content above it; fab-menu precedent). The
              upward-opening menu below relies on this too. */}
          <View style={{ height: 200 }} />

          {/* 1 — default align (below the trigger): sort menu with a
              selected row, a divider group and a rich trailing row */}
          <Caption>Sort menu (default: hangs below)</Caption>
          <View style={{ flexDirection: 'row', columnGap: 16, alignItems: 'center' }}>
            <View class="relative">
              <Button
                variant="outlined"
                label="Open sort"
                testID="dx-sort-open"
                onPress={() => {
                  sortOpen.set(true)
                  log('open')
                }}
              />
              <Menu
                open={sortOpen()}
                onDismiss={() => {
                  sortOpen.set(false)
                  log('dismiss')
                }}
                testID="mx-sort"
              >
                <MenuItem
                  label="List view"
                  selected={sortPick() === 'List view'}
                  testID="mx-sort-list"
                  onPress={() => {
                    sortPick.set('List view')
                    sortOpen.set(false)
                    log('list')
                  }}
                />
                <MenuItem
                  label="Grid view"
                  selected={sortPick() === 'Grid view'}
                  testID="mx-sort-grid"
                  onPress={() => {
                    sortPick.set('Grid view')
                    sortOpen.set(false)
                    log('grid')
                  }}
                />
                <MenuDivider testID="mx-sort-divider" />
                <MenuItem
                  label="Rename"
                  icon="edit"
                  trailingText="F2"
                  testID="mx-sort-rename"
                  onPress={() => log('rename')}
                />
                <MenuItem
                  label="Delete"
                  icon="delete"
                  disabled
                  testID="mx-sort-delete"
                  onPress={() => log('delete')}
                />
              </Menu>
            </View>
            <Caption>{`Picked: ${sortPick()}`}</Caption>
          </View>

          {/* 2 — align="top" (hangs above the trigger): sits well below the
              scroll content origin so the upward panel never clips */}
          <Caption>Choice menu (align top: hangs above)</Caption>
          <View style={{ flexDirection: 'row', columnGap: 16, alignItems: 'center' }}>
            <View class="relative">
              <Button
                variant="outlined"
                label="Open choice"
                testID="dx-choice-open"
                onPress={() => {
                  choiceOpen.set(true)
                  log('open-choice')
                }}
              />
              <Menu
                open={choiceOpen()}
                align="top"
                onDismiss={() => {
                  choiceOpen.set(false)
                  log('dismiss-choice')
                }}
                testID="mx-choice"
              >
                <MenuItem
                  label="Choice A"
                  testID="mx-choice-a"
                  onPress={() => {
                    choice.set('A')
                    choiceOpen.set(false)
                    log('a')
                  }}
                />
                <MenuItem
                  label="Choice B"
                  testID="mx-choice-b"
                  trailingIcon="arrow-forward"
                  onPress={() => {
                    choice.set('B')
                    choiceOpen.set(false)
                    log('b')
                  }}
                />
              </Menu>
            </View>
            <Caption>{`Choice: ${choice()}`}</Caption>
          </View>

          {/* Colors resolver probes — the md.comp.menu token rows (see the
              header's evidence boundary). */}
          <Caption>Menu colors</Caption>
          <ProbeRow />
        </View>
      </Scroll>

      <Text testID="ev" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {events().length
          ? events().join('|')
          : 'no events'}
      </Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <MenuDemoApp />
  </BaselineTheme>
))
