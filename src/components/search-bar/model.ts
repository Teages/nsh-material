/**
 * Search bar's reactive read model: the signals the input, the pointer and the measuring slot write,
 * and the reads over props and tokens they are combined with. Every member is a closure over the
 * SAME props object — the component body runs once, so a style expression is where a read becomes a
 * dependency. Placement math stays out: each render layer calls `./layout` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SearchBarTokens.kt
 */

import type { InputRef } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { SearchBarTokenContract } from './tokens'
import type { SearchBarProps } from './types'

import { signal } from 'nsh'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { searchBarDisabledColor, searchBarHoverColor } from './data'
import { searchBarFocusIndicator, searchBarPlaceholderColor } from './tokens'

// NOTE: The divided style publishes no action target size, so it uses the 48dp accessibility minimum.
const ACTION_TARGET = 48
// NOTE: The focused margin lives in SearchView’s set. Reading it here would create a family cycle.
const FOCUSED_MARGIN = 12

export function createSearchBarModel(
  props: SearchBarProps,
  tokens: ComponentTokenTree<SearchBarTokenContract>,
  md: BaseTheme,
) {
  // nsh looks a context up once: the caller binds the token tree and the theme in the component
  // body, so the model takes them as arguments rather than looking anything up itself.
  /** The input's own focus — the pill draws its ring from it. */
  const focused = signal(false)
  /** The pointer over the pill — it picks the hint's hover row. */
  const hovered = signal(false)
  /** The measuring slot's width in px, set by its layout and read by the width budget. */
  const slotWidth = signal(0)
  /** The native input node, written by the input layer's `ref` and read by the clear action. */
  const input: { node: InputRef | null } = { node: null }

  const contained = () => (props.variant ?? 'contained') === 'contained'
  const compact = () => props.density === 'compact'
  /** The contained slot rhythm (pill edge → target → gap): the contained bar's, and the compact pill's. */
  const slotted = () => contained() || compact()
  const clampWidth = () => props.constrainWidth !== false

  /** The leading slot's value: `undefined` is the house search glyph, `null` no leading icon. */
  const leading = () => props.leadingIcon
  const clearActive = () => props.trailingIcon === undefined && props.value !== ''
  const hasLeading = () => props.leadingIcon !== null
  // NOTE: Reserve trailing padding before clear appears so the query does not shift on the first edit.
  const hasTrailingActions = () =>
    props.trailingIcon !== null || (props.trailingActions?.length ?? 0) > 0
  const hasTrailing = () => hasTrailingActions() || props.avatar !== undefined

  const barHeight = () => compact()
    ? tokens.compact.container.height()
    : tokens.container.height()
  // NOTE: Resolve the full corner to a numeric radius so the colour transition stays continuous.
  const barRadius = () => cornerRadiusFrom(md, tokens.container.shape(), barHeight())
  const avatarSize = () => tokens.avatar.size()
  const avatarRadius = () => cornerRadiusFrom(md, tokens.avatar.shape(), tokens.avatar.size())
  const iconSize = () => compact()
    ? tokens.compact.icon.size()
    : tokens.icon.size()
  const actionTarget = () => compact()
    ? tokens.compact.action.targetSize()
    : slotted()
      ? tokens.contained.avatar.targetSize()
      : ACTION_TARGET
  const slotLeadingSpace = () =>
    slotted()
      ? tokens.contained.leadingSpace()
      : tokens.leadingSpace()
  const bareLeadingSpace = () => compact()
    ? tokens.compact.noActions.leadingSpace()
    : slotted()
      ? tokens.contained.noActions.leadingSpace()
      : tokens.leadingSpace()
  const slotTrailingSpace = () =>
    slotted()
      ? tokens.contained.trailingSpace()
      : tokens.trailingSpace()
  const bareTrailingSpace = () => compact()
    ? tokens.compact.noActions.trailingSpace()
    : slotted()
      ? tokens.contained.noActions.trailingSpace()
      : tokens.trailingSpace()
  const iconLabelGap = () =>
    slotted()
      ? tokens.contained.iconLabel.gap()
      : hasLeading()
        ? tokens.leadingIcon.leadingIconLabelSpace()
        : 0
  const labelTrailingGap = () =>
    slotted()
      ? tokens.contained.trailingActions.leadingSpace()
      : hasTrailingActions()
        ? tokens.trailingIcon.labelTrailingIconSpace()
        : 0
  const trailingActionsGap = () => (slotted()
    ? tokens.contained.trailingActions.gap()
    : 0)
  // The compact pill is flush in its host: focus moves no margin, so nothing morphs.
  const margin = () =>
    compact()
      ? tokens.compact.margin()
      : contained()
        ? focused()
          ? FOCUSED_MARGIN
          : tokens.contained.leadingMargin()
        : 0

  const containerColor = () =>
    props.containerColor ?? tokens.container.color()
  const containerElevation = () => compact()
    ? tokens.compact.container.elevation()
    : tokens.container.elevation()
  const hoverColor = () => {
    const base = props.containerColor
    if (base !== undefined && typeof base !== 'string')
      return base
    return searchBarHoverColor(tokens, base)
  }
  const focusRing = () => searchBarFocusIndicator(tokens)
  const inputType = () => tokens.inputText.type()
  const inputTextColor = () =>
    props.disabled
      ? searchBarDisabledColor(tokens.disabled.inputText)
      : tokens.inputText.color()
  const placeholderColor = () =>
    props.disabled
      ? searchBarDisabledColor(tokens.disabled.supportingText)
      : props.labelColor ?? searchBarPlaceholderColor(tokens, hovered())
  const leadingIconColor = () =>
    props.disabled
      ? searchBarDisabledColor(tokens.disabled.leadingIcon)
      : tokens.leadingIcon.color()
  /** One trailing action's glyph colour; the auto-clear and `trailingIcon` pass no `actionDisabled`. */
  const trailingIconColor = (actionDisabled = false) =>
    props.disabled || actionDisabled
      ? searchBarDisabledColor(tokens.disabled.trailingIcon)
      : tokens.trailingIcon.color()
  const hoverOpacity = () => tokens.hover.stateLayer.opacity()
  const pressedOpacity = () => tokens.pressed.stateLayer.opacity()

  /** Returns focus to the input after the clear action empties the query. */
  const focusInput = () => input.node?.focus()

  return {
    props,
    focused,
    hovered,
    slotWidth,
    input,
    contained,
    compact,
    slotted,
    clampWidth,
    leading,
    clearActive,
    hasLeading,
    hasTrailingActions,
    hasTrailing,
    barHeight,
    barRadius,
    avatarSize,
    avatarRadius,
    iconSize,
    actionTarget,
    slotLeadingSpace,
    bareLeadingSpace,
    slotTrailingSpace,
    bareTrailingSpace,
    iconLabelGap,
    labelTrailingGap,
    trailingActionsGap,
    margin,
    containerColor,
    containerElevation,
    hoverColor,
    focusRing,
    inputType,
    inputTextColor,
    placeholderColor,
    leadingIconColor,
    trailingIconColor,
    hoverOpacity,
    pressedOpacity,
    focusInput,
  }
}

export type SearchBarModel = ReturnType<typeof createSearchBarModel>
