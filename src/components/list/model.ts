/**
 * ListItem's reactive read model: the signals a pointer or a press writes and the colour, shape,
 * role and navigation reads over props and tokens they are combined with. Every member is a
 * closure over the SAME props object — the component body runs once, so a style expression is
 * where a read becomes a dependency.
 * Placement math stays out: each render layer calls `./data` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ListItem,ListItemDefaults,SwipeToDismissBox}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ListTokens.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { ListContextValue } from './context'
import type { ListTokenContract } from './tokens'
import type { ListItemProps } from './types'

import { computed, signal } from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { listItemColors } from './colors'
import { listItemLines } from './data'
import { createListItemRoving } from './roving'

export function createListItemModel(
  props: ListItemProps,
  deps: {
    tokens: ComponentTokenTree<ListTokenContract>
    md: BaseTheme
    list: ListContextValue | undefined
  },
) {
  // nsh looks a context up once: the caller binds `tokens`/`md`/`list` in the component body, so
  // the model takes them as arguments rather than looking anything up itself.
  const { tokens, md, list } = deps
  const ripple = createRipple()
  /** The selection model the container declares: rows become radios or checkboxes. */
  const selectionMode = () => list?.selectionMode()
  // The baseline visual set: square rows, corner.large only while selected.
  const baseline = () => list?.baseline() === true
  // Supplementary trailing actions: the row stops being one element so each action stays reachable.
  const multiAction = () => (props.actions?.length ?? 0) > 0
  // The interaction rows are per-state leaves; track the row's own state so those rows reach
  // the real Text/Icon consumers.
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)
  // FIXME(nsh): `interaction` treats focus as a state whatever moved it, so a press
  // that focuses a row still swaps the headline, supporting text and icons to their
  // focus rows. The keyboard-only gate needs a focus-visible signal for these children
  // (a host's `focusVisibleStyle` cannot colour them).
  const interaction = () =>
    props.disabled
      ? 'rest'
      : pressed()
        ? 'pressed'
        : focused()
          ? 'focus'
          : hovered()
            ? 'hover'
            : 'rest'
  const interactive = () => props.onPress != null && !props.disabled
  /** The dragged state: caller-driven and BASELINE-ONLY; a disabled row is never dragged. */
  const dragged = () => baseline() && props.dragged === true && props.disabled !== true
  const colors = computed(() =>
    listItemColors(
      {
        selected: props.selected,
        disabled: props.disabled,
        interaction: interaction(),
        dragged: dragged(),
      },
      tokens,
    ),
  )
  // Reactive accessor: the reads must stay inside JSX expressions.
  const lines = () => listItemLines(props)
  // The baseline set has ONE rest row and ONE selected row and no state ladder.
  const baselineRadius = () =>
    cornerRadiusFrom(
      md,
      props.selected
        ? tokens.listItem.selected.container.shape()
        : tokens.listItem.container.shape(),
      0,
    )
  const radiusRest = () =>
    baseline()
      ? baselineRadius()
      : props.selected
        ? cornerRadiusFrom(
            md,
            props.disabled
              ? tokens.listItem.selected.disabled.container.expressive.shape()
              : tokens.listItem.selected.container.expressive.shape(),
            0,
          )
        : cornerRadiusFrom(
            md,
            props.disabled
              ? tokens.listItem.disabled.container.expressive.shape()
              : tokens.listItem.container.expressive.shape(),
            0,
          )
  const radiusHover = () =>
    baseline()
      ? baselineRadius()
      : props.selected
        ? cornerRadiusFrom(md, tokens.listItem.selected.hovered.container.expressive.shape(), 0)
        : cornerRadiusFrom(md, tokens.listItem.hovered.container.expressive.shape(), 0)
  const radiusFocus = () =>
    baseline()
      ? baselineRadius()
      : props.selected
        ? cornerRadiusFrom(md, tokens.listItem.selected.focused.container.expressive.shape(), 0)
        : cornerRadiusFrom(md, tokens.listItem.focused.container.expressive.shape(), 0)
  const radiusPressed = () =>
    baseline()
      ? baselineRadius()
      : props.selected
        ? cornerRadiusFrom(md, tokens.listItem.selected.pressed.container.expressive.shape(), 0)
        : cornerRadiusFrom(md, tokens.listItem.pressed.container.expressive.shape(), 0)

  /** The row's own accessible name (the visible text in reading order); in the multi-action form, the primary action's. */
  const accessibilityName = () =>
    [
      props.overline,
      props.headline,
      props.supporting,
      props.trailingText,
    ]
      .filter((part): part is string => part != null && part !== '')
      .join(', ')

  const roving = createListItemRoving(props, list, { multiAction, interactive })

  /**
   * The row's own role: the selection model's radio/checkbox, else a button. A
   * row with no press is `none` so a host that treats every press-listener as a
   * button does not put it in the tab order.
   */
  const rowRole = () => {
    if (selectionMode() === 'single')
      return 'radio'
    if (selectionMode() === 'multiple')
      return 'checkbox'
    return props.onPress != null || props.onLongPress != null
      ? 'button'
      : 'none'
  }
  /** A row the keyboard should be able to land on (press, long-press, or selection). */
  const keyRow = () =>
    props.onPress != null || props.onLongPress != null || selectionMode() !== undefined
  /** The row's state: CHECKED in a selection model, else the plain button states. */
  const rowState = () => (selectionMode() === undefined
    ? {
        selected: props.selected ?? false,
        disabled: props.disabled,
        expanded: props.expanded,
      }
    : {
        checked: props.selected ?? false,
        disabled: props.disabled,
      })

  return {
    props,
    tokens,
    list,
    ripple,
    hovered,
    focused,
    pressed,
    selectionMode,
    baseline,
    multiAction,
    interaction,
    interactive,
    dragged,
    colors,
    lines,
    radiusRest,
    radiusHover,
    radiusFocus,
    radiusPressed,
    accessibilityName,
    ...roving,
    rowRole,
    keyRow,
    rowState,
  }
}

export type ListItemModel = ReturnType<typeof createListItemModel>
