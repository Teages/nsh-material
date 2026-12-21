/**
 * The FAB menu's reactive read model: the anchor's and the rows' state reads over props and the
 * three token trees, and the signals the panel and the dismissal paths write. Every member is a
 * closure over the same props object — the component body runs once, so a style expression is where
 * a read becomes a dependency. Placement stays out: the render layers call `./layout` and
 * `./geometry` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/fab-menu/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButtonMenu.kt
 */

import type { ViewRef } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { ExtendedFabTokenContract, FabSpecTokenContract } from '../fab/tokens'
import type { FabMenuColors } from './colors'
import type { FabMenuTokenContract } from './tokens'
import type { FabMenuProps } from './types'

import { computed, Keyboard, platform, signal, windowSize } from 'nsh'
import { fabMetrics } from '../fab/tokens'
import { fabMenuAnchorColors, fabMenuAnchorLayerOpacity, fabMenuAnchorShadow } from './anchor-colors'
import { fabMenuItemColors, fabMenuItemSet } from './colors'
import { fabMenuCloseMetrics, fabMenuItemMetrics } from './data'
import { fabMenuContentHeight, fabMenuMaxHeight } from './geometry'
import { createFabMenuPhase } from './phase'

export function createFabMenuModel(
  props: FabMenuProps,
  tokens: ComponentTokenTree<FabMenuTokenContract>,
  fabTokens: ComponentTokenTree<FabSpecTokenContract>,
  extendedFabTokens: ComponentTokenTree<ExtendedFabTokenContract>,
  md: BaseTheme,
) {
  /** The WEB presentation: the baseline Menu family anchored to the FAB. */
  const web = platform.os === 'web'
  /** Whether the anchor is in its OPEN close-button form (never on the web). */
  const openCloseButton = () => !web && props.open
  /** The room above the anchor as the Overlay last placed the column; `null` until then. */
  const availableHeight = signal<number | null>(null)
  /** Bumped on every (re-)placement of the column, so the catcher re-measures its anchor hole. */
  const placed = signal(0)
  /** The root's and the anchor's view nodes, written by their refs and read by the panel and the focus passes. */
  const rootHost: { node: ViewRef | undefined } = { node: undefined }
  const anchorHost: { node: ViewRef | undefined } = { node: undefined }
  const phase = createFabMenuPhase(props, web)

  // The closed anchor's metrics flip with the label: a LABELED anchor reads
  // md.comp.extended-fab's size sets, a bare one the regular comp.fab row.
  const closed = computed(() =>
    fabMetrics(fabTokens, extendedFabTokens, props.size ?? 'regular', props.label != null),
  )
  /** The OPEN close-button row. */
  const close = computed(() => fabMenuCloseMetrics(tokens))
  /** The item row's size/type/elevation rows. */
  const menuItem = computed(() => fabMenuItemMetrics(tokens))
  /** The anchor's colour-state inputs: its current form and colorway. */
  const anchorState = () => ({
    open: openCloseButton(),
    variant: props.fabVariant,
    labeled: props.label != null,
  })

  const anchorShadow = computed(() =>
    fabMenuAnchorShadow(anchorState(), tokens, fabTokens, extendedFabTokens),
  )
  /** One anchor interaction-state opacity: the open set's own sys row, the closed anchor the FAB set's. */
  const anchorLayerOpacity = (state: 'hovered' | 'focused' | 'pressed'): number =>
    fabMenuAnchorLayerOpacity(state, anchorState(), tokens, fabTokens, extendedFabTokens)
  const anchorColors = () =>
    fabMenuAnchorColors(anchorState(), tokens, fabTokens, extendedFabTokens)
  // disabledStyle only reaches the container, so the content color is read here.
  const disabledContainer = () => tokens.disabled.containerColor()
  const anchorContent = () =>
    props.disabled
      ? tokens.disabled.contentColor()
      : anchorColors().content
  const anchorLabel = () =>
    props.disabled
      ? tokens.disabled.contentColor()
      : (anchorColors().label ?? anchorColors().content)
  const labelTypeStyle = computed(() => closed().type ?? undefined)
  /** The Scroll's cap: the measured room above the anchor, or the window formula before placement. */
  const scrollCap = () =>
    availableHeight()
    ?? fabMenuMaxHeight(
      windowSize().height,
      close().height,
      close().betweenSpace,
    )

  // Every dismissal request funnels here: an outside press (the Overlay's
  // `onPressOutside`, which excludes the anchor) and Escape / the back button.
  const dismiss = () => {
    if (props.open && !props.disabled) {
      Keyboard.dismiss()
      props.onChange?.(false)
    }
  }
  /**
   * Whether the rows overflow the Scroll's cap. Only an overflowing menu mounts
   * the clipping wrapper and the Scroll, so a menu that fits paints its rows'
   * outer focus rings and elevation shadows unclipped.
   */
  const scrollable = () =>
    fabMenuContentHeight(
      props.items.length,
      menuItem().height,
      menuItem().betweenSpace,
    ) > scrollCap()

  /** A pressed row (native or web) picks its action, then closes the menu. */
  const select = (id: string) => {
    Keyboard.dismiss()
    if (web)
      anchorHost.node?.focus()
    props.onAction?.(id)
    props.onChange?.(false)
  }
  /** Whether the row for `id` is disabled (the caller's gate, enabled by default). */
  const itemDisabled = (id: string) => props.itemDisabled?.(id) ?? false
  /** One row's colors: the set for the `fabVariant`, disabled = the md.sys.state defaults. */
  const itemColors = (id: string): FabMenuColors =>
    fabMenuItemColors(
      {
        disabled: itemDisabled(id),
        variant: props.fabVariant,
      },
      tokens,
    )
  /** The list-item set: the interaction rows' elevations and state-layer alphas. */
  const itemSet = () => fabMenuItemSet(tokens, props.fabVariant)

  return {
    ...phase,
    props,
    md,
    web,
    openCloseButton,
    availableHeight,
    placed,
    rootHost,
    anchorHost,
    closed,
    close,
    menuItem,
    anchorShadow,
    anchorLayerOpacity,
    anchorColors,
    disabledContainer,
    anchorContent,
    anchorLabel,
    labelTypeStyle,
    scrollCap,
    scrollable,
    dismiss,
    select,
    itemDisabled,
    itemColors,
    itemSet,
  }
}

export type FabMenuModel = ReturnType<typeof createFabMenuModel>
