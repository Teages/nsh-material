/**
 * The list's shared contract for its rows: the selection model, the visual set and the roving
 * focus the container hands down through one context.
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ListItem,ListItemDefaults,SwipeToDismissBox}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ListTokens.kt
 */

import type { ViewRef } from 'nsh'
import type { RovingFocus } from '../../foundation/roving-focus'
import type { ListSelectionMode } from './types'

import { context } from 'nsh'

/** The list's shared contract for its rows: the selection model, the visual set and the roving focus. */
export interface ListContextValue {
  /** `single` → rows are radios, `multiple` → rows are checkboxes. */
  selectionMode: () => ListSelectionMode | undefined
  /** The baseline visual set (square rows, no expressive shape ladder). */
  baseline: () => boolean
  roving: RovingFocus
  /** Joins the roving registry (returns the row's index). */
  register: (disabled: () => boolean) => number
  unregister: (index: number) => void
  /** The element nodes the arrows move (web focuses them after the tab stop updates). */
  remember: (index: number, node: ViewRef | undefined) => void
  enter: () => void
  /** The keyboard focus left element `index`; leaving the stop itself drops the keymap. */
  leave: (index: number) => void
}

export const listContext = context<ListContextValue | undefined>(undefined)

/** The horizontal swipe around a row: once it begins, the row cancels its pending press and long press. */
export interface SwipePressContextValue {
  /** A horizontally dominant move has begun (before or at the pan claim). */
  pressingCancelled: () => boolean
}

export const swipePressContext = context<SwipePressContextValue | undefined>(undefined)

/** One row's handle in a list's positional registry. */
export interface ListRowPosition {
  /** This row's zero-based index in the scope. */
  index: () => number
  /** The scope's row count. */
  count: () => number
  /** Reports this row's top offset within its scope's parent (reorders dynamic rows). */
  reportLayout: (y: number) => void
}

/** A list scope's row-position registry (a List, or an expand group's inner rows). */
export interface ListRowScope {
  /** Registers one row in body (= tree) order; the caller disposes it with the row. */
  register: () => ListRowPosition & { dispose: () => void }
}

export const listRowScopeContext = context<ListRowScope | undefined>(undefined)

/**
 * A wrapper's (SwipeToDismiss) owned row position handed down to the row inside it, so the wrapper
 * and its child share one list slot instead of counting twice.
 */
export const listRowPositionContext = context<ListRowPosition | undefined>(undefined)
