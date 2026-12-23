/**
 * IconButton as a Menu trigger — the `expanded` contract, on the two flows that tell it apart.
 *
 * ROW A (the keyboard flow): the trigger anchors an in-place Menu that returns the focus to it
 * after a keyboard dismissal. The screen's own Escape binding is made while the app root
 * renders, BEFORE any tooltip or menu can bind the key, so it is the OLDER binding: nsh runs
 * the newest binding that may fire, which is exactly how a tooltip shown at the wrong moment
 * steals an Escape. Each trigger's `onFocus`/`onBlur` is logged, so a returned or a kept focus
 * is an event in the log, not a guess.
 *
 * ROW B (the prop, with the focus kept): the trigger toggles the surface it reports itself —
 * Space on the focused button flips `expanded` and the focus stays put — the case where a
 * reveal suppressed only by a blur would slip through.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/accessibility.md (the trigger
 *   reports whether its surface is open)
 * - src/components/menu/menu.tsx (`cancel`, and `returnFocus` after the exit)
 */

import type { ViewRef } from 'nsh'

import { keymap, mount, signal, Text, View } from 'nsh'
import { Button, IconButton, Menu, MenuItem } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

function IconButtonMenuApp() {
  const menuOpen = signal(false)
  const expanded = signal(false)
  const events = signal<string[]>([])
  const log = (msg: string) => events.update(all => [...all, msg])
  keymap.bind('escape', () => log('escape'), { when: 'always' })
  let trigger: ViewRef | undefined

  return (
    <View class="flex-col gap-3 p-4">
      {/* Row A */}
      <View class="relative">
        <IconButton
          ref={(node) => {
            trigger = node
          }}
          variant="standard"
          icon={testIcon('more-vert')}
          accessibilityLabel="More options"
          tooltip="Open the options menu"
          expanded={menuOpen()}
          testID="ib-menu"
          onPress={() => menuOpen.update(open => !open)}
          onFocus={() => log('menu-focus')}
          onBlur={() => log('menu-blur')}
        />
        <Menu
          open={menuOpen()}
          onDismiss={() => {
            menuOpen.set(false)
            log('menu-dismiss')
          }}
          returnFocus={() => trigger?.focus()}
          testID="mx-menu"
        >
          <MenuItem label="Rename" testID="mx-menu-rename" />
          <MenuItem label="Delete" testID="mx-menu-delete" />
        </Menu>
      </View>
      {/* A stop after row A, so Tab can leave its trigger and come back (a view is a stop
          when it takes presses). */}
      <Button testID="ib-menu-after" label="After" onPress={() => {}} />

      {/* Row B */}
      <IconButton
        variant="standard"
        icon={testIcon('star')}
        accessibilityLabel="Starred"
        tooltip="Toggle the star"
        expanded={expanded()}
        testID="ib-expanded"
        onPress={() => expanded.update(open => !open)}
        onFocus={() => log('expanded-focus')}
        onBlur={() => log('expanded-blur')}
      />
      {/* A stop after row B, for the same reason. */}
      <Button testID="ib-expanded-after" label="Last" onPress={() => {}} />

      <Text testID="ib-menu-events">{`log:${events().join('|')}`}</Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <IconButtonMenuApp />
  </BaselineTheme>
))
