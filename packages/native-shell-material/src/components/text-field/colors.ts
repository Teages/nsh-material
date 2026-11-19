/**
 * The TextField family's colour resolver: one field state in, the resolved colours and token
 * geometry of both hub namespaces out.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/{specs,guidelines}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {TextField,OutlinedTextField,SecureTextField}.kt
 * - .agents/skills/material-3/references/androidx-material3/internal/TextFieldImpl.kt
 */

import type { TextStyle } from 'nsh'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type { FilledTextFieldTokenContract, OutlinedTextFieldTokenContract } from './tokens'
import type { TextFieldColorState, TextFieldVariant } from './types'
import { withAlpha } from '../../foundation/style'

/** One variant's bound token trees — both hub namespaces. */
export interface TextFieldTokenSet {
  filled: ComponentTokenTree<FilledTextFieldTokenContract>
  outlined: ComponentTokenTree<OutlinedTextFieldTokenContract>
}

/** The resolved colours and token geometry of one field state — everything the renderer draws. */
export interface TextFieldColors {
  /** Container fill; null for the transparent outlined container. */
  container: string | null
  /** Outlined border colour as a Canvas `strokeStyle`; null for filled. */
  outline: string | null
  /** 1dp rest/hover/error/disabled, 3dp focused. */
  outlineWidth: number
  /** Filled bottom indicator colour; null for outlined. */
  indicator: AnimatedColor | null
  /**
   * The assigned `focus.activeIndicator.thickness` if a theme sets it, else the
   * active-indicator height row (1dp, 2dp focused).
   */
  indicatorHeight: number
  /** Filled hover state layer; null on outlined (the hub publishes no such rows). */
  stateLayer: string | null
  /** The resolved sys state-layer opacity for the active interaction. */
  stateLayerOpacity: number
  label: AnimatedColor
  input: AnimatedColor
  placeholder: string
  prefix: AnimatedColor
  suffix: AnimatedColor
  leadingIcon: string
  trailingIcon: string
  supporting: AnimatedColor
  caret: string
  /** The hub's container.height, applied as the minimum — multiline fields grow past it. */
  containerHeight: number
  containerShape: CornerToken
  leadingIconSize: number
  trailingIconSize: number
  /** The label's idle (`type`, size) columns; the float scales down to the populated pair. */
  labelType: TextStyle
  labelSize: number
  labelPopulatedSize: number
  labelPopulatedLineHeight: number
  /** The input typography row, also the prefix/suffix row. */
  inputType: TextStyle
  /** The supporting-text typography row, also the counter. */
  supportingType: TextStyle
}

/**
 * The colour resolver for a field state: disabled > error(focus/hover/rest) > focus > hover > rest —
 * androidx's `when` order with the hub's refined groups. Pure; each token read is tracked.
 */
export function textFieldColors(
  variant: TextFieldVariant,
  state: TextFieldColorState,
  tokens: TextFieldTokenSet,
): TextFieldColors {
  if (variant === 'outlined') {
    const t = tokens.outlined
    const base = {
      containerHeight: t.container.height(),
      containerShape: t.container.shape(),
      leadingIconSize: t.leadingIcon.size(),
      trailingIconSize: t.trailingIcon.size(),
      labelType: t.labelText.type(),
      labelSize: t.labelText.size(),
      labelPopulatedSize: t.labelText.populated.size(),
      labelPopulatedLineHeight: t.labelText.populated.lineHeight(),
      inputType: t.inputText.type(),
      supportingType: t.supportingText.type(),
    }
    const disabled = state.disabled === true
    const error = state.error === true
    const focused = !disabled && state.focused === true
    const hovered = !disabled && !focused && state.hovered === true
    const outlineColor = disabled
      ? withAlpha(t.disabled.outline.color(), t.disabled.outline.opacity())
      : error
        ? focused
          ? t.error.focus.outline.color()
          : hovered
            ? t.error.hover.outline.color()
            : t.error.outline.color()
        : focused
          ? t.focus.outline.color()
          : hovered
            ? t.hover.outline.color()
            : t.outline.color()
    const outlineWidth = disabled
      ? t.disabled.outline.width()
      : focused
        ? t.focus.outline.width()
        : hovered
          ? t.hover.outline.width()
          : t.outline.width()
    const row = disabled
      ? t.disabled
      : error
        ? focused
          ? t.error.focus
          : hovered
            ? t.error.hover
            : t.error
        : focused
          ? t.focus
          : hovered
            ? t.hover
            : null
    return {
      ...base,
      container: null,
      outline: outlineColor,
      outlineWidth,
      indicator: null,
      indicatorHeight: 0,
      stateLayer: null,
      stateLayerOpacity: 0,
      label: disabled
        ? withAlpha(t.disabled.labelText.color(), t.disabled.labelText.opacity())
        : (row ?? t).labelText.color(),
      input: disabled
        ? withAlpha(t.disabled.inputText.color(), t.disabled.inputText.opacity())
        : (row ?? t).inputText.color(),
      // No disabled placeholder row exists — the enabled row carries.
      placeholder: t.inputText.placeholder.color(),
      // No disabled prefix/suffix rows exist — they borrow disabled.inputText.
      prefix: disabled
        ? withAlpha(t.disabled.inputText.color(), t.disabled.inputText.opacity())
        : t.inputText.prefix.color(),
      suffix: disabled
        ? withAlpha(t.disabled.inputText.color(), t.disabled.inputText.opacity())
        : t.inputText.suffix.color(),
      leadingIcon: disabled
        ? withAlpha(t.disabled.leadingIcon.color(), t.disabled.leadingIcon.opacity())
        : (row ?? t).leadingIcon.color(),
      trailingIcon: disabled
        ? withAlpha(t.disabled.trailingIcon.color(), t.disabled.trailingIcon.opacity())
        : (row ?? t).trailingIcon.color(),
      supporting: disabled
        ? withAlpha(t.disabled.supportingText.color(), t.disabled.supportingText.opacity())
        : (row ?? t).supportingText.color(),
      caret: error && focused
        ? t.error.focus.caret.color()
        : t.caret.color(),
    }
  }

  const t = tokens.filled
  const base = {
    containerHeight: t.container.height(),
    containerShape: t.container.shape(),
    leadingIconSize: t.leadingIcon.size(),
    trailingIconSize: t.trailingIcon.size(),
    labelType: t.labelText.type(),
    labelSize: t.labelText.size(),
    labelPopulatedSize: t.labelText.populated.size(),
    labelPopulatedLineHeight: t.labelText.populated.lineHeight(),
    inputType: t.inputText.type(),
    supportingType: t.supportingText.type(),
  }
  const disabled = state.disabled === true
  const error = state.error === true
  const focused = !disabled && state.focused === true
  const hovered = !disabled && !focused && state.hovered === true
  // Filled has no disabled/error container row — the disabled pair is the only one.
  const container = disabled
    ? withAlpha(t.disabled.container.color(), t.disabled.container.opacity())
    : t.container.color()
  const indicator = disabled
    ? withAlpha(t.disabled.activeIndicator.color(), t.disabled.activeIndicator.opacity())
    : error
      ? focused
        ? t.error.focus.activeIndicator.color()
        : hovered
          ? t.error.hover.activeIndicator.color()
          : t.error.activeIndicator.color()
      : focused
        ? t.focus.activeIndicator.color()
        : hovered
          ? t.hover.activeIndicator.color()
          : t.activeIndicator.color()
  // thickness references sys `focus-indicator.thickness`, null in the pinned snapshot: an assigned
  // value wins over the 2dp height row, the unassigned null keeps the spec value.

  const indicatorHeight = disabled
    ? t.disabled.activeIndicator.height()
    : focused
      ? (t.focus.activeIndicator.thickness() ?? t.focus.activeIndicator.height())
      : hovered
        ? t.hover.activeIndicator.height()
        : t.activeIndicator.height()
  const row = disabled
    ? t.disabled
    : error
      ? focused
        ? t.error.focus
        : hovered
          ? t.error.hover
          : t.error
      : focused
        ? t.focus
        : hovered
          ? t.hover
          : null
  // The hub publishes state-layer rows only for hover and error.hover.
  const layer = !disabled && error && hovered
    ? t.error.hover.stateLayer
    : !disabled && hovered
        ? t.hover.stateLayer
        : null
  return {
    ...base,
    container,
    outline: null,
    outlineWidth: 0,
    indicator,
    indicatorHeight,
    stateLayer: layer?.color() ?? null,
    stateLayerOpacity: layer?.opacity() ?? 0,
    label: disabled
      ? withAlpha(t.disabled.labelText.color(), t.disabled.labelText.opacity())
      : (row ?? t).labelText.color(),
    input: disabled
      ? withAlpha(t.disabled.inputText.color(), t.disabled.inputText.opacity())
      : (row ?? t).inputText.color(),
    // No disabled placeholder row exists — the enabled row carries.
    placeholder: t.inputText.placeholder.color(),
    // No disabled prefix/suffix rows exist — they borrow disabled.inputText.
    prefix: disabled
      ? withAlpha(t.disabled.inputText.color(), t.disabled.inputText.opacity())
      : t.inputText.prefix.color(),
    suffix: disabled
      ? withAlpha(t.disabled.inputText.color(), t.disabled.inputText.opacity())
      : t.inputText.suffix.color(),
    leadingIcon: disabled
      ? withAlpha(t.disabled.leadingIcon.color(), t.disabled.leadingIcon.opacity())
      : (row ?? t).leadingIcon.color(),
    trailingIcon: disabled
      ? withAlpha(t.disabled.trailingIcon.color(), t.disabled.trailingIcon.opacity())
      : (row ?? t).trailingIcon.color(),
    supporting: disabled
      ? withAlpha(t.disabled.supportingText.color(), t.disabled.supportingText.opacity())
      : (row ?? t).supportingText.color(),
    caret: error && focused
      ? t.error.focus.caret.color()
      : t.caret.color(),
  }
}
