/**
 * Test fixture for the tests/components/menu/ suites — a screen exercising the rebuilt
 * anchored dropdown across both align values, the item states (selected /
 * disabled), the trailing slots + divider anatomy, the dismissal paths
 * (outside-press catcher / Escape / item press) and probe Texts bound to
 * the menu token nodes + menuItemColors with the component token tree (the
 * panel, its fill
 * and the state layers draw on Views, unreadable by spanStyle). Lives in
 * tests/fixtures/.
 *
 * HOSTING (SCROLL-CLIP rule; tests/fixtures/fab-menu.tsx precedent): the anchored
 * menus ride the legacy API — a `relative` parent inside the Scroll — so they
 * cannot be root-hosted like the full-screen overlays; the demo keeps every
 * upward-opening panel (and its trigger) below ≥184dp of scroll content (the
 * 200dp top spacer + the first section), since headless `shown()` clips a
 * vertical Scroll's content above the scroll content origin.
 */

import type { ViewRef } from 'nsh'
import { mount, Scroll, signal, Text, View } from 'nsh'
import { Button, Menu, MenuDivider, MenuItem } from '../../src/index'
import { BaselineTheme } from './test-theme'

function Caption(props: { children: string }) {
  return <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>{props.children}</Text>
}

function MenuDemoApp() {
  const sortOpen = signal(false)
  const sortPick = signal('List view')
  const choiceOpen = signal(false)
  const choice = signal('—')
  const anchoredOpen = signal(false)
  let anchored: ViewRef | undefined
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
          {/* zIndex 10 on BOTH levels: the panel is an absolute child of the
              `relative` wrapper, and nsh orders zIndex among siblings
              (styling.md §zIndex) — the row must outrank the later demo blocks
              and the wrapper must outrank the row's caption, or the
              afterwards-painted siblings swallow presses on the panel rows. */}
          <View style={{
            flexDirection: 'row',
            columnGap: 16,
            alignItems: 'center',
            zIndex: 10,
          }}
          >
            <View class="relative" style={{ zIndex: 10 }}>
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

          {/* 3 — anchored mode (the Overlay): the panel shows above all
              other content and an outside press anywhere dismisses it; on
              the desktops the press also goes on to what it landed on
              (the second button logs that). The ref is read when the
              surface first mounts (on open), by then set. */}
          <Caption>Anchored menu (Overlay mode)</Caption>
          <View style={{ flexDirection: 'row', columnGap: 16, alignItems: 'center' }}>
            <View
              class="relative"
              ref={(node: ViewRef) => (anchored = node)}
            >
              <Button
                variant="outlined"
                label="Open anchored"
                testID="dx-anchored-open"
                onPress={() => {
                  anchoredOpen.set(true)
                  log('open-anchored')
                }}
              />
              <Menu
                anchor={anchored}
                open={anchoredOpen()}
                onDismiss={() => {
                  anchoredOpen.set(false)
                  log('dismiss-anchored')
                }}
                testID="mx-anchored"
              >
                <MenuItem
                  label="Anchored A"
                  testID="mx-anchored-a"
                  onPress={() => {
                    anchoredOpen.set(false)
                    log('a-anchored')
                  }}
                />
              </Menu>
            </View>
            <Button
              variant="text"
              label="Outside"
              testID="dx-outside"
              onPress={() => log('outside')}
            />
          </View>

          {/* Colors resolver probes — the md.comp.menu token rows (see the
              header's evidence boundary). */}
          <Caption>Menu colors</Caption>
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
