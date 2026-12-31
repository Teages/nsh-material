/**
 * Tabs' reactive read model: the row's measured frames, the scroll and focus signals, the selection
 * action and the reads over props they are combined with. Every member is a closure over the SAME
 * props object — the component body runs once, so a style expression is where a read becomes a
 * dependency. Placement math stays out: the render layers call `./layout` and `./data` with these
 * reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/tabs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tab,TabRow}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Primary,Secondary}NavigationTabTokens.kt
 */

import type { Bounds, ScrollRef, ViewRef } from 'nsh'
import type { TabPosition, TabsProps, TabsTokenTrees, TabsVariant } from './types'
import { computed, LayoutAnimation, signal } from 'nsh'
import { layoutAnimationAllowed } from '../../foundation/motion'
import { fixedTabWidth } from './geometry'

export function createTabsModel(props: TabsProps, tokens: TabsTokenTrees) {
  // nsh looks a context up once: the caller binds `tokens` in the component body, so the model
  // takes it as an argument rather than looking anything up itself.
  const variant = (): TabsVariant => props.variant ?? 'primary'
  // Scrollable is mount-time configuration (structural, not reactive).
  const scrollable = () => props.scrollable ?? false

  // The horizontal Scroll's real state (scrollable rows only): viewport width, offset, and
  // the last focused/selected tab waiting for a layout.
  const viewportWidth = signal(0)
  const scrollX = signal(0)
  // The pending scroll target lives in a plain holder: requests come from event handlers
  // and the scroll effect clears them, so no signal is written from an effect. The epoch
  // below is the handler-driven re-run trigger the scroll effect tracks.
  const pendingScroll: { id: string | null } = {
    id: scrollable()
      ? props.value
      : null,
  }
  /** Bumped when a handler asks to scroll a tab into view. */
  const scrollRequest = signal(0)
  /** The Scroll's node, written by the entry's `ref` callback and read by the scroll-into-view. */
  const scrollHost: { node: ScrollRef | undefined } = { node: undefined }
  const requestScroll = (id: string) => {
    if (!scrollable())
      return
    pendingScroll.id = id
    scrollRequest.update(n => n + 1)
  }
  // Which tab holds the keyboard focus (drives the arrow bindings). The tablist itself is a
  // pure container and not a stop — a labelled/pressable non-container tablist would be ONE
  // accessibility element on iOS and hide every tab.
  const focusedId = signal<string | null>(null)
  // The tab cells' root views: the arrow keys move the real keyboard focus with them.
  const tabNodes: Record<string, ViewRef | undefined> = {}
  const registerNode = (id: string, node: ViewRef | undefined) => {
    tabNodes[id] = node
  }
  const focusTab = (id: string) => tabNodes[id]?.focus()
  const onTabFocusChange = (id: string, isFocused: boolean) => {
    if (isFocused) {
      focusedId.set(id)
      requestScroll(id)
    }
    else if (focusedId() === id) {
      focusedId.set(null)
    }
  }
  // Per-tab layout origins (parent-relative frames). Drives the sliding indicator; empty until
  // the first layout pass (the inline fallback renders).
  const layouts = signal<Record<string, Bounds>>({})
  // The first (natural) width of each fixed tab; the fixed row caps every tab at the widest. The
  // cache is keyed by the items' layout-affecting content: a hot `items` switch with the same ids
  // must remeasure instead of keeping the previous set's widths.
  const intrinsicWidths = signal<{ key: string, widths: Record<string, number> }>({ key: '', widths: {} })
  const rowWidth = signal(0)
  // The items key last read during render (fixedWidth): onLayout runs outside the reactive
  // render, where re-reading `props.items` would rebuild the caller's JSX elements with no scope.
  let activeLayoutKey = ''

  const itemsLayoutKey = (): string => {
    const parts: string[] = [
      variant(),
    ]
    for (const tab of props.items) {
      parts.push([
        tab.id,
        tab.label ?? '',
        typeof tab.icon === 'string'
          ? tab.icon
          : (tab.icon === undefined
              ? ''
              : 'element'),
        tab.iconPosition ?? 'top',
        tab.badge === undefined
          ? ''
          : 'badge',
      ].join('\u0000'))
    }
    activeLayoutKey = parts.join('\u0001')
    return activeLayoutKey
  }

  const intrinsicWidthsForItems = () => {
    const stored = intrinsicWidths()
    return stored.key === itemsLayoutKey()
      ? stored.widths
      : {}
  }

  const reportLayout = (id: string, bounds: Bounds) => {
    // The first pass measures the natural (un-capped) cell width; later onLayouts report the
    // capped fixed width and must not feed back into it.
    if (!scrollable()) {
      const key = activeLayoutKey
      intrinsicWidths.update((stored) => {
        const widths = stored.key === key
          ? stored.widths
          : {}
        if (widths[id] !== undefined)
          return stored
        return {
          key,
          widths: { ...widths, [id]: bounds.size.width },
        }
      })
    }
    layouts.update(all => ({ ...all, [id]: bounds }))
  }

  /** Fixed-row tab width: the widest intrinsic tab, capped by the row slot. */
  const fixedWidth = computed(() => {
    if (scrollable())
      return 0
    return fixedTabWidth({
      ids: props.items.map(item => item.id),
      intrinsicWidths: intrinsicWidthsForItems(),
      rowWidth: rowWidth(),
    })
  })

  // The custom indicator's measured frames: laid-out tabs in items order, tablist coordinates.
  const positions = computed<TabPosition[]>(() => {
    const all = layouts()
    const out: TabPosition[] = []
    for (const tab of props.items) {
      const bounds = all[tab.id]
      if (bounds !== undefined) {
        out.push({ id: tab.id, x: bounds.origin.x, width: bounds.size.width })
      }
    }
    return out
  })

  // Selection from a press or an arrow key. While the row is unmeasured (inline fallback) the
  // bar remounts inside the active tab — animate the remount with a spring.
  const select = (id: string) => {
    if (!props.indicator && layouts()[id] === undefined && layoutAnimationAllowed())
      LayoutAnimation.spring()
    props.onChange?.(id)
    requestScroll(id)
  }

  // The sliding bar renders once the SELECTED tab has a layout.
  const selectedHasLayout = () => layouts()[props.value] !== undefined
  /** A custom `indicator` is mounted: the default machinery stands down. */
  const customIndicator = () => props.indicator !== undefined
  /** This tab id is the controlled selection. */
  const isActive = (id: string) => props.value === id

  return {
    props,
    tokens,
    scrollHost,
    viewportWidth,
    scrollX,
    pendingScroll,
    scrollRequest,
    requestScroll,
    focusedId,
    registerNode,
    focusTab,
    onTabFocusChange,
    layouts,
    rowWidth,
    reportLayout,
    fixedWidth,
    positions,
    variant,
    scrollable,
    select,
    selectedHasLayout,
    customIndicator,
    isActive,
  }
}

export type TabsModel = ReturnType<typeof createTabsModel>
