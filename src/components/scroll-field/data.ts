/**
 * The scroll field's pure resolvers over its component tokens: the colour set, a row's content
 * colour and type as it travels toward the selected slot, the container's resting fill with its
 * per-state layer, and the active (text entry) frame.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/ScrollField.kt
 * - .agents/skills/material-design/references/components/scroll-fields/specs.md
 */

import type { TextStyle } from 'nsh'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { TypeRole, TypeSet } from '../../foundation/token/keys'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { ScrollFieldTokenContract } from './tokens'

import { blend, withAlpha } from '../../foundation/style'
import { typeStyleFrom } from '../../foundation/token/read'

export function scrollFieldColors(tokens: ComponentTokenTree<ScrollFieldTokenContract>): {
  container: string
  content: AnimatedColor
  selectedContent: AnimatedColor
  disabledContainer: string
  disabledContent: string
  disabledSelectedContent: string
} {
  const a = tokens.disabled.alpha()
  return {
    container: tokens.container.color(),
    content: tokens.content.color(),
    selectedContent: tokens.selectedContent.color(),
    disabledContainer: withAlpha(tokens.disabled.container.color(), a),
    disabledContent: withAlpha(tokens.disabled.content.color(), a),
    disabledSelectedContent: withAlpha(tokens.disabled.selectedContent.color(), a),
  }
}

export type ScrollFieldColors = ReturnType<typeof scrollFieldColors>

/** The caller's colour overrides; each replaces its token row when given. */
export interface ScrollFieldColorOverrides {
  container?: AnimatedColor
  content?: AnimatedColor
  selectedContent?: AnimatedColor
  disabledContainer?: AnimatedColor
  disabledContent?: AnimatedColor
  disabledSelectedContent?: AnimatedColor
}

/** The interaction layer a hover/focus surface paints. */
export type ScrollFieldInteraction = 'focus' | 'hover'

const HEX_8 = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i

function hex2(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')
}

/**
 * `from` toward `to` by `selection` (0..1), channel by channel as androidx's `Color.lerp` does.
 * The ends return their own text untouched. Only two hex colours blend (the token rows are); any
 * other pair — an animated node, a named colour — steps to the nearer end instead.
 */
export function scrollFieldLerpColor(
  from: AnimatedColor,
  to: AnimatedColor,
  selection: number,
): AnimatedColor {
  if (selection <= 0)
    return from
  if (selection >= 1)
    return to
  const nearer = selection < 0.5
    ? from
    : to
  if (typeof from !== 'string' || typeof to !== 'string')
    return nearer
  const a = HEX_8.exec(withAlpha(from, 1))
  const b = HEX_8.exec(withAlpha(to, 1))
  if (a === null || b === null)
    return nearer
  const channel = (i: number): number => {
    const x = Number.parseInt(a[i], 16)
    return x + (Number.parseInt(b[i], 16) - x) * selection
  }
  const rgb = `${hex2(channel(1))}${hex2(channel(2))}${hex2(channel(3))}`
  // Two opaque colours stay a 6-digit colour, as the rows themselves are written.
  return a[4] === 'ff' && b[4] === 'ff'
    ? `#${rgb}`
    : `#${rgb}${hex2(channel(4))}`
}

function lerpNumber(from: number, to: number, selection: number): number {
  return from + (to - from) * selection
}

function numericWeight(weight: TextStyle['fontWeight']): number | null {
  if (typeof weight === 'number')
    return weight
  if (typeof weight === 'string' && weight.trim() !== '')
    return Number(weight)
  return null
}

/**
 * A row's type as it travels toward the selected slot: the size, line height, tracking and weight
 * interpolate between the two rows (androidx `TextUnit.lerp`/`FontWeight.lerp`, the weight
 * rounded); the two ends are the token rows themselves. A face the two rows do not share switches
 * at the halfway row, and a value either row spells another way steps rather than blends.
 */
export function scrollFieldRowTextStyle(
  md: BaseTheme,
  itemRole: TypeRole,
  selectedRole: TypeRole,
  selectedSet: TypeSet,
  selection: number,
): TextStyle {
  const rest = typeStyleFrom(md, itemRole)
  const full = typeStyleFrom(md, selectedRole, selectedSet)
  if (selection <= 0)
    return rest
  if (selection >= 1)
    return full
  const t = selection
  const step = <K extends 'fontSize' | 'lineHeight' | 'letterSpacing' | 'fontWeight'>(key: K): TextStyle[K] =>
    t < 0.5
      ? rest[key]
      : full[key]
  const blend = (from: number | undefined, to: number | undefined): number | undefined =>
    from !== undefined && to !== undefined
      ? lerpNumber(from, to, t)
      : undefined
  const size = blend(
    typeof rest.fontSize === 'number'
      ? rest.fontSize
      : undefined,
    typeof full.fontSize === 'number'
      ? full.fontSize
      : undefined,
  )
  const lineHeight = blend(rest.lineHeight, full.lineHeight)
  const tracking = blend(rest.letterSpacing, full.letterSpacing)
  const w0 = numericWeight(rest.fontWeight)
  const w1 = numericWeight(full.fontWeight)
  return {
    ...full,
    fontSize: size ?? step('fontSize'),
    lineHeight: lineHeight ?? step('lineHeight'),
    letterSpacing: tracking ?? step('letterSpacing'),
    fontWeight: w0 !== null && w1 !== null && Number.isFinite(w0) && Number.isFinite(w1)
      ? Math.round(lerpNumber(w0, w1, t))
      : step('fontWeight'),
    fontFamily: rest.fontFamily === full.fontFamily || t >= 0.5
      ? full.fontFamily
      : rest.fontFamily,
  }
}

/**
 * One row's content colour as it travels toward the selected slot: the disabled pair while
 * disabled, else the selected/rest pair, met at `selection` (0..1).
 */
export function scrollFieldRowColor(
  overrides: ScrollFieldColorOverrides,
  colors: ScrollFieldColors,
  selection: number,
  enabled: boolean,
): AnimatedColor {
  const rest = enabled
    ? (overrides.content ?? colors.content)
    : (overrides.disabledContent ?? colors.disabledContent)
  const full = enabled
    ? (overrides.selectedContent ?? colors.selectedContent)
    : (overrides.disabledSelectedContent ?? colors.disabledSelectedContent)
  return scrollFieldLerpColor(rest, full, selection)
}

/** The container's resting surface: the caller's fill, else the enabled/disabled container row. */
export function scrollFieldBaseFill(
  overrides: ScrollFieldColorOverrides,
  colors: ScrollFieldColors,
  enabled: boolean,
): AnimatedColor {
  return enabled
    ? (overrides.container ?? colors.container)
    : (overrides.disabledContainer ?? colors.disabledContainer)
}

// TODO(nsh): animated fills skip the state-layer blend — remove when color blending accepts animated fills.
/** The container under one state layer (a disabled field keeps its own fill). */
export function scrollFieldStateFill(
  overrides: ScrollFieldColorOverrides,
  colors: ScrollFieldColors,
  md: BaseTheme,
  enabled: boolean,
  interaction: ScrollFieldInteraction,
): AnimatedColor {
  const base = scrollFieldBaseFill(overrides, colors, enabled)
  if (!enabled || typeof base !== 'string')
    return base
  const opacity = interaction === 'focus'
    ? md.sys.state.focus.stateLayerOpacity()
    : md.sys.state.hover.stateLayerOpacity()
  return blend(base, md.sys.color.onSurface(), opacity)
}

/** The container's surface for the state the field is in (press rides the ripple, not this). */
export function scrollFieldFill(
  overrides: ScrollFieldColorOverrides,
  colors: ScrollFieldColors,
  md: BaseTheme,
  state: { enabled: boolean, focused: boolean, hovered: boolean },
): AnimatedColor {
  if (state.enabled && (state.focused || state.hovered)) {
    return scrollFieldStateFill(
      overrides,
      colors,
      md,
      true,
      state.focused
        ? 'focus'
        : 'hover',
    )
  }
  return scrollFieldBaseFill(overrides, colors, state.enabled)
}

/** The `active.*` rows the text entry paints: the outline around the container, the value and the caret. */
export interface ScrollFieldActiveStyle {
  outline: { width: number, color: string }
  valueColor: string
  caretColor: string
}

/**
 * The field's frame while it is `active` (its paired text entry shows): the enabled set, or the
 * disabled one — the outline and the value at `item.disabled.opacity`.
 */
export function scrollFieldActiveStyle(
  tokens: ComponentTokenTree<ScrollFieldTokenContract>,
  enabled: boolean,
): ScrollFieldActiveStyle {
  const outline = tokens.active.container.outline
  if (enabled) {
    return {
      outline: {
        width: outline.width(),
        color: outline.color(),
      },
      valueColor: tokens.active.item.selected.color(),
      caretColor: tokens.active.caret.color(),
    }
  }
  // NOTE: the spec gives the disabled outline its own opacity row and the disabled value a colour
  // alone; both take the disabled item opacity here, as the wheel's own disabled rows do.
  const disabled = tokens.active.disabled
  const alpha = tokens.disabled.alpha()
  return {
    outline: {
      width: outline.width(),
      color: withAlpha(disabled.container.outline.color(), disabled.container.outline.opacity()),
    },
    valueColor: withAlpha(disabled.item.selected.color(), alpha),
    caretColor: withAlpha(disabled.container.outline.color(), disabled.container.outline.opacity()),
  }
}
