/**
 * Menu's keyboard model: the arrows within the focused panel, Left/Right across the
 * submenu chain, Enter/Space activation, Escape and type-ahead.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

import type { MenuModel } from './model'

import { cleanup, effect, keymap } from 'nsh'

export function bindMenuKeys(model: MenuModel) {
  // The menu's keyboard model: the arrows move WITHIN the focused panel, Right opens
  // the focused row's submenu and moves into it, Left closes it back. Bound only while
  // a row holds the menu focus; `notEditing` keeps a filtering field's keys.
  effect(() => {
    if (!model.props.open || !model.focusWithin())
      return
    const panelOf = () => model.activeRow()?.panel ?? null
    const move = (delta: 1 | -1) => {
      const list = model.focusableRowsOf(panelOf())
      if (list.length === 0)
        return
      const current = model.activeRow()
      const at = current
        ? list.indexOf(current)
        : -1
      const next = at < 0
        ? (delta > 0
            ? 0
            : list.length - 1)
        : (at + delta + list.length) % list.length
      model.focusRow(list[next])
    }
    const bindings: Record<string, () => void> = {
      up: () => move(-1),
      down: () => move(1),
      home: () => {
        const list = model.focusableRowsOf(panelOf())
        if (list.length > 0)
          model.focusRow(list[0])
      },
      end: () => {
        const list = model.focusableRowsOf(panelOf())
        if (list.length > 0)
          model.focusRow(list[list.length - 1])
      },
      left: () => {
        const panel = panelOf()
        if (panel == null) {
          // The root panel: Left closes whatever submenu is open.
          if (model.menuContext.path().length > 0)
            model.menuContext.closeAll()
          return
        }
        // Inside a submenu: close it and return to the row that opened it.
        model.menuContext.closeFrom(panel)
        model.focusRow(model.parentRowOf(panel))
      },
      right: () => {
        const row = model.activeRow()
        if (!row?.hasSubmenu())
          return
        if (model.menuContext.path().includes(row.token)) {
          // Already open (hover, press, or an earlier Right): move into it.
          model.menuContext.focusPanel(row.token)
          return
        }
        row.openSubmenu()
      },
      escape: model.cancel,
    }
    // Type-ahead: within the focused panel, re-pressing a letter cycles its matches.
    let lastLetter = ''
    for (const letter of 'abcdefghijklmnopqrstuvwxyz') {
      bindings[letter] = () => {
        const matches = model.focusableRowsOf(panelOf())
          .filter(row => row.label().toLowerCase().startsWith(letter))
        if (matches.length === 0)
          return
        const current = model.activeRow()
        const at = current
          ? matches.indexOf(current)
          : -1
        const next = letter === lastLetter && at >= 0
          ? matches[(at + 1) % matches.length]
          : matches[0]
        lastLetter = letter
        model.focusRow(next)
      }
    }
    const unbind = keymap.bind(bindings, { when: 'notEditing' })
    // Enter/Space select the focused row. Bound as the focus' own keys
    // (`forFocus`), not only via the platform's press-on-Enter path: a
    // disabled row can hold the menu's roving focus while the platform's
    // own focus stays on the previous enabled row, and a menuitem that
    // received accessibility focus never gets the platform press.
    const unbindActivation = keymap.bind(
      {
        enter: () => model.activeRow()?.activate(),
        space: () => model.activeRow()?.activate(),
      },
      { when: 'notEditing', forFocus: true },
    )
    cleanup(() => {
      unbind()
      unbindActivation()
    })
  })
  effect(() => {
    if (!model.props.open || !model.focusWithin() || !model.props.dismissOnTab)
      return
    const leave = () => model.props.onDismiss?.()
    cleanup(keymap.bind({ 'tab': leave, 'shift+tab': leave }, { passThrough: true }))
  })
}
