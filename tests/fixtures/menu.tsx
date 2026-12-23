/**
 * Test fixture for tests/components/menu/ — the dismissal and keyboard paths
 * of the in-place anchored menu: the outside-press catcher, Escape, the
 * caller-owned selection loop, the roving Up/Down focus and the type-ahead.
 * The prop combinations those suites once drove here (both align values, the
 * item states' gating, the trailing-slot/divider anatomy and the row roles)
 * are `tests/components/menu/menu-playground.test.tsx`'s, driven through the
 * menus playground. Lives in tests/fixtures/.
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
import { Button, Menu, MenuItem } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

function Caption(props: { children: string }) {
  return <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>{props.children}</Text>
}

function MenuDemoApp() {
  const sortOpen = signal(false)
  const sortPick = signal('List view')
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
              (≥184dp of content above it; fab-menu precedent). */}
          <View style={{ height: 200 }} />

          {/* 1 — default align (below the trigger): the sort menu whose
              selected row moves per press */}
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
                <MenuItem
                  label="Rename"
                  icon={testIcon('edit')}
                  trailingText="F2"
                  testID="mx-sort-rename"
                  onPress={() => log('rename')}
                />
                <MenuItem
                  label="Delete"
                  disabled
                  testID="mx-sort-delete"
                  onPress={() => log('delete')}
                />
              </Menu>
            </View>
            <Caption>{`Picked: ${sortPick()}`}</Caption>
          </View>

          {/* 2 — anchored mode (the Overlay): the panel shows above all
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
