/**
 * Menu's surface model: the signals a row, a key or the open pass writes, the row registry
 * and keyboard focus model built on them, and the values the panel resolves through the
 * token trees. Every member is a closure over the same props object — the surface body
 * runs once, so a style expression is where a read becomes a dependency. Placement stays
 * out: the render layers call `./layout` and `./data` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

import type { Motion } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { MenuContextValue, MenuFocusRow } from './context'
import type { MenusTokenContract, MenuTokenContract } from './tokens'
import type { MenuColor, MenuProps, MenuVariant } from './types'

import { effect, Keyboard, platform, setAccessibilityFocus, signal } from 'nsh'

/** The menu's own props plus the unmount report; `{...props}` keeps every prop a getter. */
export type MenuSurfaceProps = MenuProps & { onExited: () => void, onCancel: () => void }

export function createMenuModel(
  props: MenuSurfaceProps,
  input: {
    md: BaseTheme
    tokens: ComponentTokenTree<MenuTokenContract>
    menus: ComponentTokenTree<MenusTokenContract>
    /** The panel's entrance handle (the surface creates it, `./motion` plays it both ways). */
    panel: Motion
  },
) {
  const { md, tokens, menus, panel } = input
  const variant = (): MenuVariant => props.variant ?? 'expressive'
  const color = (): MenuColor => props.color ?? 'standard'
  const expressive = () => variant() === 'expressive'
  // The placement the core actually used (overlay mode only; null until the
  // first placement).
  const placed = signal<'top' | 'bottom' | 'left' | 'right' | null>(null)
  // The open cascading submenu (at most one). The panel drops its clipping while one is
  // open, or the side panel would be cut off at the parent's edge.
  const submenuPath = signal<readonly unknown[]>([])
  const rowsVersion = signal(0)
  const focusWithin = signal(false)
  /** The row holding the keyboard focus, by identity. */
  const activeRow = signal<MenuFocusRow | null>(null)
  /** A panel whose first row should take the focus as soon as it has rows. */
  const pendingPanel = signal<{ panel: unknown | null } | null>(null)
  /** The panel's rows in tree order (row bodies run in tree order). */
  const rows: MenuFocusRow[] = []
  /** Registered groups per panel (`null` = root), in tree order. */
  const groupsVersion = signal(0)
  const groups: { panel: unknown | null }[] = []
  const groupsOf = (panel: unknown | null) => {
    groupsVersion()
    return groups.filter(group => group.panel === panel)
  }
  const rowsOf = (panel: unknown | null) => {
    rowsVersion()
    return rows.filter(row => row.panel === panel)
  }
  /**
   * The rows of one panel the roving focus walks, in order — the arrows' and
   * type-ahead's search space. Disabled rows stay in the chain: the hub says
   * disabled menu items can receive focus but aren't selectable, and only
   * hidden submenu rows are out.
   */
  const focusableRowsOf = (panel: unknown | null) =>
    rowsOf(panel).filter(row => !row.hidden())
  const parentRowOf = (panel: unknown | null) => {
    if (panel == null)
      return null
    rowsVersion()
    return rows.find(row => row.token === panel) ?? null
  }
  const focusRow = (row: MenuFocusRow | null) => {
    activeRow.set(row)
    const node = row?.node()
    if (!row || !node)
      return
    node.focus()
    setAccessibilityFocus(node)
    // Accessibility focus lands on the DOM node without the keyboard `onFocus` the web
    // player requires (`:focus-visible` / `_focusCall`); latch so the keymap installs.
    row.noteFocus()
    if (platform.os === 'web') {
      // Web's `focus()` only moves a view that is already a tab stop, and the stop
      // flips on the next commit.
      setTimeout(() => row.node()?.focus(), 0)
    }
  }
  const settlePanelFocus = (panel: unknown | null) => {
    const list = rowsOf(panel)
    const row = focusableRowsOf(panel)[0] ?? list[0]
    if (!row)
      return false
    focusRow(row)
    return true
  }
  const menuContext: MenuContextValue = {
    path: () => submenuPath(),
    variant,
    color,
    active: () => activeRow(),
    isStop: (row) => {
      const current = focusWithin()
        ? activeRow()
        : null
      if (current)
        return current === row
      return focusableRowsOf(null)[0] === row
    },
    focusWithin: () => focusWithin(),
    setFocus: focused => focusWithin.set(focused),
    noteFocus: (row) => {
      focusWithin.set(true)
      activeRow.set(row)
    },
    focusRow,
    rowsOf,
    parentRowOf,
    focusPanel: panel => pendingPanel.set({ panel }),
    openAt: (token, parent) => {
      const current = submenuPath()
      const at = parent == null
        ? -1
        : current.indexOf(parent)
      submenuPath.set(at >= 0
        ? [
            ...current.slice(0, at + 1),
            token,
          ]
        : [token])
    },
    closeAll: () => submenuPath.set([]),
    closeFrom: (token) => {
      const current = submenuPath()
      const at = current.indexOf(token)
      submenuPath.set(at < 0
        ? current
        : current.slice(0, at))
    },
    registerRow: (row) => {
      rows.push(row)
      rowsVersion.update(n => n + 1)
      return () => {
        const at = rows.indexOf(row)
        if (at < 0)
          return
        rows.splice(at, 1)
        // A row that leaves takes the focus latch with it.
        if (activeRow() === row)
          activeRow.set(null)
        rowsVersion.update(n => n + 1)
      }
    },
    groupCount: panel => groupsOf(panel).length,
    registerGroup: (panel) => {
      const entry = { panel }
      groups.push(entry)
      groupsVersion.update(n => n + 1)
      return {
        index: () => groupsOf(panel).indexOf(entry),
        count: () => groupsOf(panel).length,
        unregister: () => {
          const at = groups.indexOf(entry)
          if (at < 0)
            return
          groups.splice(at, 1)
          groupsVersion.update(n => n + 1)
        },
      }
    },
  }

  // The first row takes the focus on open, disabled rows included: the hub says a
  // disabled menu item can receive focus (it just cannot be selected). Once per open —
  // later registrations must not yank the focus back.
  let focusedForOpen = false
  effect(() => {
    if (!props.open) {
      focusedForOpen = false
      return
    }
    if (focusedForOpen || props.focusOnOpen === false)
      return
    const first = focusableRowsOf(null)[0]
    if (!first)
      return
    focusedForOpen = true
    focusRow(first)
  })

  // The queued panel focus: a submenu's rows register when its panel mounts, so the
  // request waits for them; a request for a panel no longer on the open path is stale.
  effect(() => {
    const pending = pendingPanel()
    if (pending == null)
      return
    if (pending.panel != null && !menuContext.path().includes(pending.panel)) {
      pendingPanel.set(null)
      return
    }
    if (!settlePanelFocus(pending.panel))
      return
    pendingPanel.set(null)
  })

  // The outside-press dismissal, keyboard first: the panel, the field or nothing may
  // hold focus when the press or Escape lands.
  const dismiss = () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }

  return {
    props,
    md,
    tokens,
    menus,
    variant,
    color,
    expressive,
    panel,
    placed,
    submenuPath,
    focusWithin,
    activeRow,
    focusableRowsOf,
    focusRow,
    parentRowOf,
    menuContext,
    dismiss,
    cancel: props.onCancel,
  }
}

export type MenuModel = ReturnType<typeof createMenuModel>
