/**
 * ListItem's roving-focus membership: the flat run over the list's ELEMENTS this row joins, the
 * flat-run indices its primary/action elements take, and the refs that bind them.
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ListItem,ListItemDefaults,SwipeToDismissBox}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ListTokens.kt
 */

import type { ViewRef } from 'nsh'
import type { ListContextValue } from './context'
import type { ListItemProps } from './types'

import { cleanup, effect, signal, untracked } from 'nsh'

export function createListItemRoving(
  props: ListItemProps,
  list: ListContextValue | undefined,
  row: {
    multiAction: () => boolean
    interactive: () => boolean
  },
) {
  const { multiAction, interactive } = row
  // The row's roving-focus membership — a FLAT run over the list's ELEMENTS: a single-action
  // interactive row registers itself; a multi-action row registers its primary action (when it
  // has a press) then each action.
  const rowIndex = signal(-1)
  const multiIndices = signal<number[]>([])
  let rowNode: ViewRef | undefined
  effect(() => {
    if (list === undefined)
      return
    // Read the membership inputs first so the effect still tracks them.
    const multi = multiAction()
    const interactiveNow = interactive()
    const disabled = props.disabled === true
    const onPress = props.onPress
    const actions = props.actions
    // Registration mutates the parent list's registry and this row's indices; those writes
    // are imperative bookkeeping, so keep them outside the effect's tracking scope.
    const unregisterEffect = untracked(() => {
      if (!multi) {
        // A single-action row is only an element when it takes presses.
        if (!interactiveNow)
          return undefined
        const index = list.register(() => props.disabled === true)
        rowIndex.set(index)
        if (rowNode !== undefined) {
          list.remember(index, rowNode)
          list.roving.itemProps(index).ref(rowNode)
        }
        return () => list.unregister(index)
      }
      // A multi-action row's ELEMENTS are its actions: an actions-only row still joins the flat
      // run; a disabled row registers nothing.
      if (disabled)
        return undefined
      const indices: number[] = []
      if (onPress !== undefined)
        indices.push(list.register(() => props.disabled === true))
      for (const action of actions ?? [])
        indices.push(list.register(() => props.disabled === true || action.disabled === true))
      multiIndices.set(indices)
      return () => {
        for (const index of indices)
          list.unregister(index)
        multiIndices.set([])
      }
    })
    if (unregisterEffect !== undefined)
      cleanup(unregisterEffect)
  })
  const rovingItem = () => (list !== undefined && rowIndex() >= 0
    ? list.roving.itemProps(rowIndex())
    : undefined)
  const focusStop = () => (list !== undefined && rowIndex() >= 0
    ? list.roving.isStop(rowIndex())
    : undefined)

  /** The PRIMARY action's flat-run index (multi-action form, when it presses). */
  const primaryIndex = () => (props.onPress !== undefined
    ? multiIndices()[0]
    : undefined)
  /** A supplementary action's flat-run index (primary shifts the actions by one). */
  const actionIndex = (offset: number) =>
    multiIndices()[(props.onPress !== undefined
      ? 1
      : 0) + offset]
  const multiItem = (index: number | undefined) =>
    (list !== undefined && index !== undefined
      ? list.roving.itemProps(index)
      : undefined)
  /** Remembers the element for the web arrow-focus pass, then the roving ref. */
  const bindRef = (index: number | undefined) => (node: ViewRef) => {
    if (list !== undefined && index !== undefined)
      list.remember(index, node)
    if (list !== undefined && index !== undefined)
      list.roving.itemProps(index).ref(node)
  }
  const multiStop = (index: number | undefined) =>
    (list !== undefined && index !== undefined
      ? list.roving.isStop(index)
      : undefined)
  const onRef = (node: ViewRef) => {
    rowNode = node
    const index = rowIndex()
    if (index >= 0)
      list?.remember(index, node)
    rovingItem()?.ref(node)
  }

  return {
    rowIndex,
    multiIndices,
    rovingItem,
    focusStop,
    primaryIndex,
    actionIndex,
    multiItem,
    bindRef,
    multiStop,
    onRef,
  }
}
