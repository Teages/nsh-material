/**
 * FloatingToolbar's reactive read model: the signals the measurement and the scroll behaviours write,
 * and the reads over props and tokens they are combined with. Every member is a closure over the SAME
 * props object — the component body runs once, so a style expression is where a read becomes a
 * dependency. Placement math stays out: each render layer calls `./layout` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingToolbar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/FloatingToolbarTokens.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { FloatingToolbarItem } from '../toolbar/action-model'
import type { ToolbarTokenContract } from './tokens'
import type { FloatingToolbarProps, FloatingToolbarVariant } from './types'

import { computed, screenReaderEnabled, signal } from 'nsh'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { floatingToolbarOverflowCapacity } from './geometry'
import { CONTENT_PADDING, ITEM_CELL } from './layout'

/**
 * The screen-reader forced-expansion rule (androidx FloatingToolbar.kt's touch
 * exploration): the caller's `expanded` OR a running screen reader, never rewritten.
 */
export function floatingToolbarEffectiveExpanded(input: {
  expanded: boolean
  screenReader: boolean
}): boolean {
  return input.expanded || input.screenReader
}

export function createFloatingToolbarModel(
  props: FloatingToolbarProps,
  tokens: ComponentTokenTree<ToolbarTokenContract>,
  md: BaseTheme,
) {
  // nsh looks a context up once: the caller binds `tokens` and the theme in the component body, so
  // the model takes them as arguments rather than looking anything up itself.
  // Without `maxSize` the overflow input is the measured frame; a host that pins
  // it keeps the budget stable while rows hide. `measureMain` is the only writer.
  const measuredMain = signal(0)
  const availableMain = () => props.maxSize ?? measuredMain()
  /** Caller slots' and the FAB's measured main-axis sizes, reserved in the overflow budget. */
  const leadingMain = signal(0)
  const trailingMain = signal(0)
  const contentMain = signal(0)
  const fabMain = signal(0)
  // The scroll behaviours' delta origin at mount.
  const initialOffset = props.scrollOffset ?? 0
  /**
   * Exit-always visibility (guidelines §Behavior "animate offscreen"): a growing
   * offset hides the toolbar, a shrinking one re-enters. Suspended under a screen
   * reader — a disappearing control breaks touch exploration.
   */
  const exitState = computed<{ offset: number, hidden: boolean }>((prev) => {
    const behavior = props.scrollBehavior ?? 'fixed'
    const offset = props.scrollOffset ?? 0
    if (behavior !== 'exit-always')
      return { offset, hidden: false }
    if (screenReaderEnabled())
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
  const hidden = computed(() => exitState().hidden)

  const horiz = () => props.direction !== 'vertical'
  const mode = () => props.overflow ?? 'none'
  const variant = (): FloatingToolbarVariant => props.variant ?? 'standard'
  const effectiveExpanded = () =>
    floatingToolbarEffectiveExpanded({
      expanded: props.expanded,
      screenReader: screenReaderEnabled(),
    })
  const betweenSpace = () => tokens.floating.container.betweenSpace()
  const crossSize = () =>
    horiz()
      ? tokens.floating.horizontal.container.height()
      : tokens.floating.vertical.container.width()
  const containerRadius = () => cornerRadiusFrom(md, tokens.floating.container.shape(), crossSize())
  const inPillReservedMain = () => leadingMain() + trailingMain() + contentMain()
  /**
   * Without `maxSize` the budget is the pill's own measured frame; the paired FAB
   * is a sibling OUTSIDE the pill, so it is not part of that frame and only the
   * in-pill caller slots are reserved. With `maxSize` the host pins the run, and
   * the FAB + its gap (`fabMain`, measured in `./fab`) are budgeted too
   * (androidx's ToolbarToFabGap).
   */
  const reservedMain = () => props.maxSize === undefined
    ? inPillReservedMain()
    : inPillReservedMain() + fabMain()

  const capacity = () =>
    floatingToolbarOverflowCapacity({
      count: props.items.length,
      available: availableMain(),
      itemMain: ITEM_CELL,
      overflowMain: ITEM_CELL,
      betweenSpace: betweenSpace(),
      // androidx's symmetric ContentPadding (the hub publishes only the
      // leading/trailing rows).
      padding: CONTENT_PADDING,
      reserved: reservedMain(),
    })
  const visibleCount = () => (mode() === 'menu'
    ? capacity()
    : props.items.length)
  const visibleItems = () => props.items.slice(0, visibleCount())
  const hiddenItems = () => props.items.slice(visibleCount())
  const overflowing = () => mode() === 'menu' && hiddenItems().length > 0

  const collapseItem = () =>
    props.collapseAction === undefined
      ? undefined
      : props.items.find(item => item.id === props.collapseAction)
  /** Collapse keeps only `collapseAction`; a missing or unmatched id leaves the toolbar fixed. */
  const collapseState = computed<{ offset: number, collapsed: boolean }>((prev) => {
    const behavior = props.scrollBehavior ?? 'fixed'
    const offset = props.scrollOffset ?? 0
    if (behavior !== 'collapse')
      return { offset, collapsed: false }
    if (screenReaderEnabled() || collapseItem() === undefined)
      return { offset, collapsed: false }
    const previousOffset = prev?.offset ?? initialOffset
    const previousCollapsed = prev?.collapsed ?? false
    const delta = offset - previousOffset
    if (Math.abs(delta) < 0.5)
      return { offset, collapsed: previousCollapsed }
    if (delta > 0 && offset > 0)
      return { offset, collapsed: true }
    if (delta < 0)
      return { offset, collapsed: false }
    return { offset, collapsed: previousCollapsed }
  })
  const collapsed = computed(() => collapseState().collapsed)
  const collapseActive = () => collapsed() && collapseItem() !== undefined
  /**
   * The pill's own measured main-axis frame, the overflow budget's input when the
   * caller pins no `maxSize`. A collapsed pill frames the survivor alone, so the
   * frame it reports is not the run the budget fits into: taking it fits 0 actions
   * (64dp) and the restored run can never grow back out of it, because the frame the
   * budget reads is the frame the budget renders. The last uncollapsed frame stands.
   */
  const measureMain = (main: number) => {
    if (!collapseActive())
      measuredMain.set(main)
  }
  /**
   * The actions in the run. Collapse keeps the survivor in THIS list (same Each,
   * same key) so the leaving actions unmount instead of a copy fading in beside them.
   */
  const shownItems = (): FloatingToolbarItem[] => {
    if (collapseActive()) {
      const survivor = collapseItem()
      return survivor === undefined
        ? []
        : [survivor]
    }
    return mode() === 'menu'
      ? visibleItems()
      : props.items
  }

  /** The item labels are in the tree: the caller's expansion, or the collapsed survivor alone. */
  const labelsVisible = () => effectiveExpanded() || collapseActive()
  const selectable = () => props.value !== undefined
  const selected = (id: string) => collapseActive()
    ? id === props.collapseAction
    : props.value === id
  const disabled = (id: string) => props.disabledIds?.includes(id) ?? false
  const itemTestID = (id: string) => (props.testID
    ? `${props.testID}-${id}`
    : id)
  const press = (id: string) => {
    props.onItemPress?.(id)
    props.onChange?.(id)
  }

  return {
    props,
    measureMain,
    leadingMain,
    trailingMain,
    contentMain,
    fabMain,
    hidden,
    collapsed,
    horiz,
    mode,
    variant,
    effectiveExpanded,
    labelsVisible,
    betweenSpace,
    crossSize,
    containerRadius,
    visibleCount,
    collapseItem,
    collapseActive,
    hiddenItems,
    overflowing,
    shownItems,
    selectable,
    selected,
    disabled,
    itemTestID,
    press,
  }
}

export type FloatingToolbarModel = ReturnType<typeof createFloatingToolbarModel>
