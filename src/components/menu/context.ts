/**
 * Menu's two contexts: the surface's focus model (the open submenu chain, the row
 * registry and the keyboard focus) and the panel token a row sits in.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

import type { ViewRef } from 'nsh'
import type { MenuColor, MenuGroupPosition, MenuVariant } from './types'

import { context } from 'nsh'

/** The submenu context: the open CHAIN from the root item to the deepest submenu. */
export interface MenuContextValue {
  /** The open tokens, root first; [] = no submenu open. */
  path: () => readonly unknown[]
  variant: () => MenuVariant
  color: () => MenuColor
  /** The row holding the keyboard focus (null = none), addressed by identity. */
  active: () => MenuFocusRow | null
  /** The group's one Tab stop: the focused row, else the root panel's first enabled row. */
  isStop: (row: MenuFocusRow) => boolean
  /** Whether a keyboard focus is inside the menu (scopes the extra keymap). */
  focusWithin: () => boolean
  setFocus: (focused: boolean) => void
  /** Latches `row` as the keyboard focus (a row's own onFocus). */
  noteFocus: (row: MenuFocusRow) => void
  /** Moves the keyboard AND accessibility focus to `row`. */
  focusRow: (row: MenuFocusRow | null) => void
  /** The rows of one panel (`null` = the root panel), in tree order. */
  rowsOf: (panel: unknown | null) => MenuFocusRow[]
  /** The row that opened the panel `token` (null for the root panel). */
  parentRowOf: (panel: unknown | null) => MenuFocusRow | null
  /** Focuses the first enabled row of `panel` as soon as it has rows. */
  focusPanel: (panel: unknown | null) => void
  /** Opens `token` below `parent` (null = a root item), keeping the ancestors on the path. */
  openAt: (token: unknown, parent: unknown | null) => void
  /** Closes every submenu ([]). */
  closeAll: () => void
  /** Closes every submenu opened below `parent` (`null` = closes every submenu). */
  closeChildrenOf: (parent: unknown | null) => void
  /** Closes the panel `token` and every panel below it. */
  closeFrom: (token: unknown) => void
  /** Registers one row in body (= tree) order; returns its sync and unregister handles. */
  registerRow: (row: MenuFocusRow) => { sync: () => void, unregister: () => void }
  /** Number of `MenuGroup`s in one panel (`null` = the root panel). */
  groupCount: (panel: unknown | null) => number
  /** Registers a `MenuGroup` in a panel for its positional index and count. */
  registerGroup: (panel: unknown | null) => MenuGroupSlot
}

/** A `MenuGroup`'s positional handle in its panel. */
export interface MenuGroupSlot {
  /** Publishes the registered groups after the component bodies finish. */
  sync: () => void
  index: () => number
  count: () => number
  unregister: () => void
}

/** A group row's positional handle among its group's items. */
export interface MenuGroupItemSlot {
  /** Publishes the registered items after the component bodies finish. */
  sync: () => void
  position: () => MenuGroupPosition
  unregister: () => void
}

/** The group's local row registry: `MenuItem`s register for first/middle/last shapes. */
export interface MenuGroupContextValue {
  registerItem: () => MenuGroupItemSlot
  /** The group's own position among the menu's groups, for concentric row corners. */
  groupPosition: () => MenuGroupPosition
  /** True while a deeper submenu is open: the group's panel is unfocused and morphs. */
  groupInactive: () => boolean
}

/** A row's handle for the surface's focus model: its native view plus its identity. */
export interface MenuFocusRow {
  node: () => ViewRef | undefined
  /** The visible row name for type-ahead. */
  label: () => string
  /** Disabled rows are skipped by arrow/type-ahead movement. */
  disabled: () => boolean
  /** Rows in a closed submenu are present but not reachable. */
  hidden: () => boolean
  /** A cascading row's submenu can be opened by Right. */
  hasSubmenu: () => boolean
  /** Opens this row's submenu and moves the focus into it. */
  openSubmenu: () => void
  /**
   * Latches this row as the keyboard focus: the web player only emits `onFocus` for
   * `:focus-visible` or an in-flight `focus()`, and the open pass moves a11y focus.
   */
  noteFocus: () => void
  /** Enter/Space: the same action as pressing the row. */
  activate: () => void
  /** This row's own submenu token (its identity on the open path). */
  token: unknown
  /** The token of the panel this row sits in (null = the root panel). */
  panel: unknown | null
}

export const MenuContext = context<MenuContextValue>({
  path: () => [],
  variant: () => 'expressive',
  color: () => 'standard',
  active: () => null,
  isStop: () => false,
  focusWithin: () => false,
  setFocus: () => {},
  noteFocus: () => {},
  focusRow: () => {},
  rowsOf: () => [],
  parentRowOf: () => null,
  focusPanel: () => {},
  openAt: () => {},
  closeAll: () => {},
  closeChildrenOf: () => {},
  closeFrom: () => {},
  registerRow: () => ({
    sync: () => {},
    unregister: () => {},
  }),
  groupCount: () => 0,
  registerGroup: () => ({
    sync: () => {},
    index: () => 0,
    count: () => 0,
    unregister: () => {},
  }),
})

/**
 * The token of the submenu panel a MenuItem sits in (null at the root panel).
 */
export const SubmenuScope = context<unknown | null>(null)

/** The enclosing `MenuGroup`'s item registry (null outside a group or in a submenu). */
export const MenuGroupContext = context<MenuGroupContextValue | null>(null)
