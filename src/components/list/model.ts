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
import type { ListContextValue, SwipePressContextValue } from './context'
import type { ListTokenContract } from './tokens'
import type { ListItemProps } from './types'

import { computed, effect, signal } from 'nsh'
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
    swipePress: SwipePressContextValue | undefined
  },
) {
  // nsh looks a context up once: the caller binds `tokens`/`md`/`list` in the component body, so
  // the model takes them as arguments rather than looking anything up itself.
  const { tokens, md, list, swipePress } = deps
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
  // FIXME(nsh): interaction treats any focus as focused, swapping headline, supporting
  // text and Canvas/Image icon tokens on pointer focus too. Needs a JS focus-visible
  // flag/event from nsh (group-focus-visible/ cannot tint Canvas/Image icons or
  // override reactive inline token styles).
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
  /** A horizontal swipe around the row has begun: the row's press and long press are cancelled. */
  const dragCancelled = () => swipePress?.pressingCancelled() === true
  // A press that the swipe took over ends its ink and pressed state at once, not on release.
  effect(() => {
    if (!dragCancelled() || !pressed())
      return
    pressed.set(false)
    ripple.touchProps.onPressUp()
  })
  /** The row's press, once the swipe has not cancelled it. */
  const wrappedPress = ripple.wrapOnPress((e) => {
    props.onPress?.(e)
  })
  const onPress = (e: Parameters<typeof wrappedPress>[0]) => {
    if (!dragCancelled())
      wrappedPress(e)
  }
  /** The row's long press, cancelled once the swipe has claimed the gesture. */
  const onLongPress = (e?: Parameters<NonNullable<ListItemProps['onLongPress']>>[0]) => {
    if (!dragCancelled())
      props.onLongPress?.(e)
  }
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

  /** A pressable row in a selection model is the radio/checkbox; no press means no selection role. */
  const selectable = () => selectionMode() !== undefined && props.onPress != null
  /**
   * The row's own role: the selection model's radio/checkbox on a pressable row,
   * else a button for a press or long-press listener; a row with neither is
   * `none` so it gets no selection role or tab stop it cannot activate.
   */
  const rowRole = () => {
    if (selectable()) {
      return selectionMode() === 'single'
        ? 'radio'
        : 'checkbox'
    }
    return props.onPress != null || props.onLongPress != null
      ? 'button'
      : 'none'
  }
  /** A row the keyboard should be able to land on (pressable or long-pressable). */
  const keyRow = () =>
    props.onPress != null || props.onLongPress != null
  /** The row's state: CHECKED in a selection model, else the plain button states. */
  const rowState = () => (selectable()
    ? {
        checked: props.selected ?? false,
        disabled: props.disabled,
      }
    : {
        selected: props.selected ?? false,
        disabled: props.disabled,
        expanded: props.expanded,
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
    dragCancelled,
    onPress,
    onLongPress,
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
