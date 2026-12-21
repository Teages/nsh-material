/**
 * The TextField family's colour resolver: one field state in, the resolved colours and token
 * geometry out — `textFieldColors` over the two baseline hub namespaces, `expressiveTextFieldColors`
 * over the one M3 Expressive set, and `textFieldColorsFor` picking by appearance.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-design/tokens/data/text-fields.json
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TextField,OutlinedTextField,SecureTextField,TextFieldDefaults}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/internal/TextFieldImpl.kt
 */

import type { TextStyle } from 'nsh'
import type { AnimatedColor, ComponentTokenTree, StaticColor } from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type {
  ExpressiveTextFieldTokenContract,
  FilledTextFieldTokenContract,
  OutlinedTextFieldTokenContract,
} from './tokens'
import type { TextFieldAppearance, TextFieldColorState, TextFieldVariant } from './types'
import { stateLayerBackground, withAlpha } from '../../foundation/style'

/** One variant's bound token trees — both hub namespaces plus the Expressive set. */
export interface TextFieldTokenSet {
  filled: ComponentTokenTree<FilledTextFieldTokenContract>
  outlined: ComponentTokenTree<OutlinedTextFieldTokenContract>
  /** `md.comp.textFields.*`: the `appearance: "expressive"` rows (the default), both variants. */
  expressive: ComponentTokenTree<ExpressiveTextFieldTokenContract>
}

/**
 * The Expressive focus indicator while an enabled field is focused (the hub's
 * `focused.indicator.*`): an inset ring the container draws. `null` at rest, disabled, on the
 * baseline appearance, or when the theme's sys focus-indicator rows are `null`.
 */
export interface TextFieldFocusIndicator {
  readonly width: number
  readonly color: StaticColor
  readonly offset: number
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
  /**
   * The active hover/focus state layer over the container; null at rest, and on the baseline
   * outlined field (its hub set publishes no such rows).
   */
  stateLayer: string | null
  /** The resolved sys state-layer opacity for the active interaction. */
  stateLayerOpacity: number
  /** The Expressive focus indicator while focused; see `TextFieldFocusIndicator`. */
  focusIndicator: TextFieldFocusIndicator | null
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
      focusIndicator: null,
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
    focusIndicator: null,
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

/**
 * The Expressive resolver (`appearance: "expressive"`, `md.comp.textFields.*`): the same
 * state order — disabled > error > focus > hover > rest — over the hub's one shared set.
 *
 * What the set publishes decides each read: no focus/hover text-colour rows (the label stays
 * `on-surface-variant`, overview.md: "Label text changed from primary to on surface variant");
 * disabled rows are opacities over the ENABLED colours (androidx `tonalColors`: label and icons
 * on-surface-variant, text on-surface); the outlined stroke keeps `outline.color` when disabled
 * (no disabled outline row; androidx's tonal outlined disabled border is `outline-variant`); the
 * focus layer and the focus indicator apply to both variants; no active indicator at all.
 */
export function expressiveTextFieldColors(
  variant: TextFieldVariant,
  state: TextFieldColorState,
  t: ComponentTokenTree<ExpressiveTextFieldTokenContract>,
): TextFieldColors {
  // The disabled rows are opacities, so the content dims its enabled colour. A theme that
  // assigned an animated node there cannot be dimmed and passes through as it is.
  function dimmed(color: AnimatedColor, opacity: number): AnimatedColor {
    return typeof color === 'string'
      ? withAlpha(color, opacity)
      : color
  }
  const base = {
    containerHeight: t.container.minHeight(),
    containerShape: t.container.shape(),
    leadingIconSize: t.leadingIcon.size(),
    trailingIconSize: t.trailingIcon.size(),
    // The floating label is label-small; the resting label scales it back up to body-large
    // (`label-text.without-placeholder.*`).
    labelType: t.labelText.type(),
    labelSize: t.labelText.withoutPlaceholder.size(),
    labelPopulatedSize: t.labelText.size(),
    labelPopulatedLineHeight: t.labelText.lineHeight(),
    inputType: t.inputText.type(),
    supportingType: t.supportingText.type(),
  }
  const disabled = state.disabled === true
  const error = state.error === true
  const focused = !disabled && state.focused === true
  const hovered = !disabled && !focused && state.hovered === true
  // The hover and focus layers share `state-layer.color`; error swaps it for `on-error`.
  const layerOpacity = focused
    ? t.focused.stateLayer.opacity()
    : hovered
      ? t.hovered.stateLayer.opacity()
      : null
  const stateLayer = layerOpacity === null
    ? null
    : error
      ? t.error.stateLayer.color()
      : t.stateLayer.color()
  const thickness = t.focused.indicator.thickness()
  const offset = t.focused.indicator.outline.offset()
  const focusIndicator = focused && thickness !== null && offset !== null
    ? {
        width: thickness,
        color: t.focused.indicator.color(),
        offset,
      }
    : null
  const content = {
    stateLayer,
    stateLayerOpacity: layerOpacity ?? 0,
    focusIndicator,
    label: disabled
      ? dimmed(t.labelText.color(), t.disabled.labelText.opacity())
      : error
        ? t.error.labelText.color()
        : t.labelText.color(),
    input: disabled
      ? dimmed(t.inputText.color(), t.disabled.inputText.opacity())
      : error
        ? t.error.inputText.color()
        : t.inputText.color(),
    placeholder: error
      ? t.error.inputText.placeholder.color()
      : t.inputText.placeholder.color(),
    // No error prefix/suffix rows exist — the enabled rows carry.
    prefix: disabled
      ? dimmed(t.inputText.prefix.color(), t.disabled.inputText.opacity())
      : t.inputText.prefix.color(),
    suffix: disabled
      ? dimmed(t.inputText.suffix.color(), t.disabled.inputText.opacity())
      : t.inputText.suffix.color(),
    leadingIcon: disabled
      ? withAlpha(t.leadingIcon.color(), t.disabled.leadingIcon.opacity())
      : error
        ? t.error.leadingIcon.color()
        : t.leadingIcon.color(),
    trailingIcon: disabled
      ? withAlpha(t.trailingIcon.color(), t.disabled.trailingIcon.opacity())
      : error
        ? t.error.trailingIcon.color()
        : t.trailingIcon.color(),
    supporting: disabled
      ? dimmed(t.supportingText.color(), t.disabled.supportingText.opacity())
      : error
        ? t.error.supportingText.color()
        : t.supportingText.color(),
    caret: error
      ? t.error.caret.color()
      : t.caret.color(),
  }
  if (variant === 'outlined') {
    return {
      ...base,
      ...content,
      container: null,
      outline: error
        ? t.error.container.outline()
        : t.outline.color(),
      // Focus widens nothing: the inset indicator is the cue.
      outlineWidth: t.outline.width(),
      indicator: null,
      indicatorHeight: 0,
    }
  }
  return {
    ...base,
    ...content,
    container: disabled
      ? withAlpha(t.filled.container.color(), t.disabled.container.opacity())
      : error
        ? t.error.container.color()
        : t.filled.container.color(),
    outline: null,
    outlineWidth: 0,
    indicator: null,
    indicatorHeight: 0,
  }
}

/**
 * The resolver of one appearance: `expressive` reads `tokens.expressive`, `baseline` the
 * variant's own hub namespace.
 */
export function textFieldColorsFor(
  appearance: TextFieldAppearance,
  variant: TextFieldVariant,
  state: TextFieldColorState,
  tokens: TextFieldTokenSet,
): TextFieldColors {
  return appearance === 'expressive'
    ? expressiveTextFieldColors(variant, state, tokens.expressive)
    : textFieldColors(variant, state, tokens)
}

/**
 * The container fill with the active state layer (hover or focus) pre-blended, as the
 * resolver returns one; a transparent container (outlined) keeps the layer semi-transparent.
 */
export function textFieldContainerBackground(colors: TextFieldColors): string | undefined {
  if (colors.stateLayer === null)
    return colors.container ?? undefined
  return stateLayerBackground(colors.container, colors.stateLayer, colors.stateLayerOpacity)
}
