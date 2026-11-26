/**
 * Scroll field's reactive read model: the focus and hover signals, the wheel's displayed position and
 * target row, the field node the pointer layer focuses, and every read over props and tokens they are
 * combined with. Every member is a closure over the SAME props object — the component body runs once,
 * so a style expression is where a read becomes a dependency. Placement math stays out: each render
 * layer calls `./layout` with these reads.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/ScrollField.kt
 */

import type { ViewRef } from 'nsh'
import type { RippleApi } from '../../foundation/ripple'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { ScrollFieldColorOverrides, ScrollFieldColors } from './data'
import type { ScrollFieldTokenContract } from './tokens'
import type { ScrollFieldProps } from './types'

import { createAnimatedValue, signal } from 'nsh'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { scrollFieldColors } from './data'
import { normalizeScrollFieldIndex } from './geometry'

const DEFAULT_ITEM_MIN_DIGITS = 2

export function createScrollFieldModel(
  props: ScrollFieldProps,
  deps: {
    tokens: ComponentTokenTree<ScrollFieldTokenContract>
    md: BaseTheme
    ripple: RippleApi
  },
) {
  // nsh looks a context up once: the caller binds the tokens, the theme and the ripple in the
  // component body, so the model takes them as arguments rather than looking anything up itself.
  const { tokens, md, ripple } = deps

  const count = () => {
    const values = props.values
    if (values !== undefined)
      return Math.max(1, values.length)
    const n = props.count ?? 1
    return Number.isFinite(n)
      ? Math.max(1, Math.floor(n))
      : 1
  }
  const itemH = () => {
    const fallback = tokens.item.height()
    const h = props.itemHeight ?? fallback
    return Number.isFinite(h) && h > 0
      ? h
      : fallback
  }
  const boxH = () => {
    const fallback = tokens.container.height()
    const h = props.height ?? fallback
    return Number.isFinite(h) && h > 0
      ? h
      : fallback
  }
  const index = () => normalizeScrollFieldIndex(props.value, count())
  const enabled = () => props.disabled !== true

  const labelAt = (raw: number): string => {
    const n = count()
    const i = normalizeScrollFieldIndex(raw, n)
    const values = props.values
    if (values !== undefined)
      return values[i] ?? String(i)
    if (props.formatItem !== undefined)
      return props.formatItem(i)
    return String(i).padStart(DEFAULT_ITEM_MIN_DIGITS, '0')
  }

  const focused = signal(false)
  const hovered = signal(false)
  /** The wheel's displayed position in rows (fractional while it travels). */
  const displayIndex = signal(index())
  /** The option index the wheel is moving toward. */
  const targetOption = signal(index())
  const animating = signal(false)
  /** The spring the sampled displayed position comes from. */
  const position = createAnimatedValue(index())
  /** The host view ref, written by the root's `ref` callback and read by the pointer layer. */
  const fieldNode: { node: ViewRef | undefined } = { node: undefined }

  const overrides = (): ScrollFieldColorOverrides => ({
    container: props.containerColor,
    content: props.contentColor,
    selectedContent: props.selectedContentColor,
    disabledContainer: props.disabledContainerColor,
    disabledContent: props.disabledContentColor,
    disabledSelectedContent: props.disabledSelectedContentColor,
  })
  const colors = (): ScrollFieldColors => scrollFieldColors(tokens)
  const radius = () => cornerRadiusFrom(md, props.shape ?? tokens.container.shape(), boxH())

  /** Moves keyboard focus onto the field itself (a row press hands it over). */
  const focusField = () => {
    if (enabled())
      fieldNode.node?.focus()
  }

  return {
    props,
    ripple,
    fieldNode,
    focused,
    hovered,
    displayIndex,
    targetOption,
    animating,
    position,
    count,
    itemH,
    boxH,
    index,
    enabled,
    labelAt,
    overrides,
    colors,
    radius,
    focusField,
  }
}

export type ScrollFieldModel = ReturnType<typeof createScrollFieldModel>
