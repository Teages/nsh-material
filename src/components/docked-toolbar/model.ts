/**
 * The docked toolbar's reactive read model: the signals the run's measurement and the scroll exit
 * write, the overflow report, and the reads over props and tokens they are combined with. Every
 * member is a closure over the SAME props object — the component body runs once, so a style
 * expression is where a read becomes a dependency. Placement math stays out: each render layer calls
 * `./layout` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 *   (FlexibleBottomAppBar, BottomAppBarDefaults)
 */

import type { Bounds } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type {
  DockedToolbarActionItem,
  DockedToolbarDividerItem,
  DockedToolbarSlotItem,
} from './item-model'
import type { ToolbarTokenContract } from './tokens'
import type { DockedToolbarProps } from './types'

import { computed, effect, signal, windowSize } from 'nsh'
import {
  dockedToolbarBetweenSpace,
  dockedToolbarOverflowCapacity,
  dockedToolbarResolvedDensity,
} from './geometry'
import {
  isDockedToolbarActionItem,
  isDockedToolbarDividerItem,
  isDockedToolbarSlotItem,
} from './item-model'
import { dockedToolbarJustifyContent, ITEM_CELL } from './layout'

/** One row of the docked run, after capacity/kind resolution. */
export type DockedToolbarRunRow
  = | { kind: 'action', item: DockedToolbarActionItem, rovingIndex: number }
    | { kind: 'slot', item: DockedToolbarSlotItem }
    | { kind: 'divider', item: DockedToolbarDividerItem }

export function createDockedToolbarModel(
  props: DockedToolbarProps,
  tokens: ComponentTokenTree<ToolbarTokenContract>,
) {
  // nsh looks a context up once: the caller binds `tokens` in the component body, so the model takes
  // it as an argument rather than looking anything up itself.
  const measuredWidth = signal(0)
  // The FAB is arbitrary JSX, so its real slot width feeds the capacity (56dp is
  // only the first-layout fallback); the wrapper is flexShrink:0 so a wide FAB
  // overflows the bar instead of compressing the slot.
  const fabSlotWidth = signal(0)
  // The scroll-exit origin at mount: the delta start for the exit-always behaviour.
  const initialOffset = props.scrollOffset ?? 0
  const exitState = computed<{ offset: number, hidden: boolean }>((prev) => {
    const behavior = props.scrollBehavior ?? 'fixed'
    const offset = props.scrollOffset ?? 0
    if (behavior !== 'exit-always')
      return { offset, hidden: false }
    const previousOffset = prev?.offset ?? initialOffset
    const previousHidden = prev?.hidden ?? false
    const delta = offset - previousOffset
    if (Math.abs(delta) < 0.5)
      return { offset, hidden: previousHidden }
    if (delta > 0 && offset > 0)
      return { offset, hidden: true }
    if (delta < 0)
      return { offset, hidden: false }
    return { offset, hidden: previousHidden }
  })
  /** The bar hides on a growing scroll offset and re-enters on a shrinking one. */
  const hidden = computed(() => exitState().hidden)
  const variant = () => props.variant ?? 'standard'
  const arrangement = () => props.arrangement ?? 'start'
  /**
   * A toolbar reporting a selected id (`value` and/or `onChange`) is a toggle group;
   * without either, actions are momentary buttons and overflow rows are plain menu items.
   */
  const selectable = () => props.value !== undefined || props.onChange !== undefined
  const actionItems = (): DockedToolbarActionItem[] => props.items.filter(isDockedToolbarActionItem)
  const density = () => dockedToolbarResolvedDensity(props.density, windowSize().width)
  const betweenSpace = () => dockedToolbarBetweenSpace(density(), tokens.docked.container.maxSpacing())
  const availableWidth = () => measuredWidth()
  const capacity = () => {
    const padding
      = tokens.docked.container.leadingSpace() + tokens.docked.container.trailingSpace()
    // The FAB occupies a real child slot: reserve its MEASURED width + the
    // between-space gap, falling back to the published 56dp row before first layout.
    const measuredFab = fabSlotWidth()
    const fabReserve
      = props.fab != null
        ? (measuredFab > 0
            ? measuredFab
            : tokens.floating.fab.container.width())
          + tokens.floating.fab.betweenSpace()
        : 0
    return dockedToolbarOverflowCapacity({
      count: actionItems().length,
      available: availableWidth(),
      itemMain: ITEM_CELL,
      overflowMain: ITEM_CELL,
      betweenSpace: betweenSpace(),
      padding,
      fabReserve,
    })
  }
  const visibleCount = () => (props.overflow === 'none'
    ? actionItems().length
    : capacity())
  const hiddenActions = () => actionItems().slice(visibleCount())
  const overflowing = () => props.overflow !== 'none' && hiddenActions().length > 0
  /**
   * The run's rows in caller order. Only ACTIONS obey the capacity; a slot or
   * divider always renders. The roving index counts the visible ACTIONS only.
   */
  const rows = () => {
    const visible = visibleCount()
    const out: DockedToolbarRunRow[] = []
    let actionIndex = 0
    let rovingIndex = 0
    for (const item of props.items) {
      if (isDockedToolbarDividerItem(item)) {
        out.push({ kind: 'divider', item })
        continue
      }
      if (isDockedToolbarSlotItem(item)) {
        out.push({ kind: 'slot', item })
        continue
      }
      const index = actionIndex++
      if (index >= visible)
        continue
      out.push({
        kind: 'action',
        item,
        rovingIndex: rovingIndex++,
      })
    }
    return { rows: out, rovingCount: rovingIndex }
  }
  /**
   * Compact spreads the run EVENLY (guidelines.md:269 supersedes the arrangement
   * ends); comfortable keeps the caller's `arrangement`.
   */
  const justify = () => (density() === 'compact'
    ? 'space-between'
    : dockedToolbarJustifyContent(arrangement()))

  let prevReport = ''
  effect(() => {
    const visible = visibleCount()
    const hiddenCount = actionItems().length - visible
    const key = `${props.fab != null
      ? 'fab'
      : 'nofab'}:${visible}:${hiddenCount}`
    if (key === prevReport)
      return
    prevReport = key
    props.onOverflowChange?.({
      visible,
      hidden: hiddenCount,
      overflow: hiddenCount > 0,
    })
  })

  const press = (id: string) => {
    props.onItemPress?.(id)
    props.onChange?.(id)
  }

  // Only the FAB wrapper reports here: re-reading the JSX prop in a callback would
  // build the element outside the render pass, where no theme is in reach.
  const handleFabLayout = ({ bounds }: { bounds: Bounds }) => {
    fabSlotWidth.set(bounds.size.width)
    props.onFabLayout?.(bounds)
  }

  return {
    props,
    measuredWidth,
    hidden,
    variant,
    selectable,
    betweenSpace,
    hiddenActions,
    overflowing,
    rows,
    justify,
    press,
    handleFabLayout,
  }
}

export type DockedToolbarModel = ReturnType<typeof createDockedToolbarModel>
