/**
 * Navigation drawer's reactive read model for the content column and its destination rows: the
 * entry filter, the group's one-Tab-stop roving focus, the item inset and the row nodes the open
 * edge focuses. Every member is a closure over the SAME props object — the component body runs
 * once, so a style expression is where a read becomes a dependency. Placement math stays out: each
 * render layer calls `./layout` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

import type { ViewRef } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { NavigationDrawerTokenContract } from './tokens'
import type {
  NavigationDrawerEntry,
  NavigationDrawerItem,
  NavigationDrawerProps,
} from './types'

import { signal } from 'nsh'
import { rovingFocus, rovingWebHandoff } from '../../foundation/roving-focus'

export function createNavigationDrawerModel(
  props: NavigationDrawerProps,
  tokens: ComponentTokenTree<NavigationDrawerTokenContract>,
  md: BaseTheme,
) {
  // nsh looks a context up once: the caller binds `tokens`/`md` in the component body, so the
  // model takes them as arguments rather than looking anything up itself.
  /** The measurements table's 12dp indicator padding, derived from the container and pill rows. */
  const itemInset = () => (tokens.container.width() - tokens.activeIndicator.width()) / 2
  const isItemEntry = (entry: NavigationDrawerEntry): entry is NavigationDrawerItem =>
    !('kind' in entry)
  // No `items` (the caller's `children` form) is an empty destination list: the roving group then
  // has no stop, and binds no arrows.
  const itemEntries = () => (props.items ?? []).filter(isItemEntry)
  /** ONE Tab stop (foundation/roving-focus): Up/Down move the focus, wrap stays off. */
  const roving = rovingFocus({
    count: () => itemEntries().length,
    orientation: 'vertical',
    wrap: false,
    disabled: index => itemEntries()[index]?.disabled === true,
  })
  // Web re-focuses the row the arrows moved the stop to: `focusable` lands one commit later.
  const handoff = rovingWebHandoff(roving)
  /** This destination's index among the item entries. */
  const itemIndex = (item: NavigationDrawerItem) =>
    itemEntries().findIndex(entry => entry.id === item.id)
  /** The row nodes, by item index (the open edge focuses the roving group's active one). */
  const itemNodes: (ViewRef | undefined)[] = []
  /** Bumped when a row reports its node: the open edge's pass waits for the active row's. */
  const itemNodesChanged = signal(0)
  /** A row reports its node. */
  const reportItemNode = (index: number, node: ViewRef) => {
    itemNodes[index] = node
    itemNodesChanged.set(itemNodesChanged() + 1)
  }
  /** The active destination's node — the roving group's ONE Tab stop — once its row reported it. */
  const activeItemNode = () => {
    itemNodesChanged()
    const active = roving.active()
    return active < 0
      ? undefined
      : itemNodes[active]
  }

  return {
    props,
    tokens,
    md,
    itemInset,
    roving,
    /** The `ref`/`onFocus`/`onBlur` a row carries (the roving binding plus web's handoff). */
    itemProps: handoff.itemProps,
    itemIndex,
    itemNodes,
    reportItemNode,
    activeItemNode,
  }
}

export type NavigationDrawerModel = ReturnType<typeof createNavigationDrawerModel>
