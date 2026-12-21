/**
 * SearchView's public surface types: the props, the variant/layout unions and the built-in result row.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{SearchView,Scrim}Tokens.kt
 */

import type { JSX } from 'nsh'
import type { SearchBarVariant } from '../search-bar'

export type SearchViewVariant = SearchBarVariant
export type SearchViewLayout = 'fullScreen' | 'docked'

export interface SearchResultItem {
  id: string
  /** The row’s visible and spoken name. */
  label: string
  /** Pressed from the row (Enter/Space on the focused row). */
  onPress?: () => void
}

export interface SearchViewProps {
  /** Controlled expansion state. Set true to open and false to start the exit. */
  open: boolean
  /** Requests close on back, scrim press, Escape, or a native modal dismissal attempt. */
  onOpenChange?: (open: boolean) => void
  /** The controlled query text. */
  query: string
  /** Called with the next text on every edit (and with "" on clear). */
  onChange?: (e: { value: string }) => void
  /** Shown while the query is empty (the header's supporting-text rows). */
  placeholder?: string
  /** Caller-rendered suggestions or results in a scroll area. Use List for roving keyboard focus. */
  results?: JSX.Element
  /**
   * Built-in rows with one Tab stop, arrow and Home/End navigation, and
   * Enter/Space activation. Ignored when `results` is supplied.
   */
  resultItems?: SearchResultItem[]
  /**
   * Polite announcement when results appear or the query or message changes.
   * Defaults to "Search results updated".
   */
  resultsAnnouncement?: string
  /** Caller-rendered replacement for the default clear action. It owns its appearance and handlers. */
  trailing?: JSX.Element
  /** Reports the submitted query without requesting closure. */
  onSubmit?: (query: string) => void
  /** `contained` (default, embedded SearchBar) or `divided` (flat header and divider). */
  variant?: SearchViewVariant
  /** `fullScreen` (default, fills the window) or `docked` (popup with a scrim). */
  layout?: SearchViewLayout
  /** Reports when the header input gains or loses focus. Blur leaves the view open. */
  onFocusChange?: (focused: boolean) => void
  /** Spoken name of the query field. Defaults to the hinted search text. */
  accessibilityLabel?: string
  /** Returns keyboard focus to the trigger after the view finishes closing. */
  returnFocus?: () => void
  testID?: string
  /** Extra classes, merged after the component's own (can override). */
  class?: string
  /** Extra style, merged over the component's own. */
  style?: any
}

/** The surface's own props: the root's one close path and the exit report. */
export type SearchSurfaceProps = SearchViewProps & {
  onClose: () => void
  onExited: () => void
}
