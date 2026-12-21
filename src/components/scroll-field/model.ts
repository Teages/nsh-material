/**
 * Scroll field's reactive read model: the focus and hover signals, the wheel's displayed position and
 * target row, the mode the field is in, every read over props and tokens they are combined with,
 * and the field node the pointer layer focuses. Every member is a closure over the SAME props
 * object — the component body runs once, so a style expression is where a read becomes a
 * dependency. Placement math stays out: each render layer calls `./layout` with these reads.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/ScrollField.kt
 * - .agents/skills/material-design/references/components/scroll-fields/guidelines.md (§Sizing)
 */

import type { InputRef, ViewRef } from 'nsh'
import type { SpringPreset } from '../../foundation/motion'
import type { RippleApi } from '../../foundation/ripple'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { ScrollFieldColorOverrides, ScrollFieldColors } from './data'
import type { ScrollFieldTokenContract } from './tokens'
import type { ScrollFieldMode, ScrollFieldProps } from './types'

import { computed, createAnimatedValue, signal } from 'nsh'
import { cornerRadiusFrom, springConfigOf } from '../../foundation/token/read'
import { scrollFieldColors } from './data'
import { scrollFieldFieldWidth, scrollFieldIndexOf, scrollFieldMinWidth } from './geometry'

/** The size class a field takes unasked: two digits, the small size. */
const DEFAULT_DIGITS = 2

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
  /** Whether the list loops past both ends (default), or stops at its first and last option. */
  const looping = () => props.looping !== false
  const itemH = () => {
    const fallback = tokens.item.height()
    const h = props.itemHeight ?? fallback
    return Number.isFinite(h) && h > 0
      ? h
      : fallback
  }
  const boxH = () => {
    const fallback = tokens.container.height()
    const min = tokens.container.minHeight()
    const h = props.height ?? fallback
    const box = Number.isFinite(h) && h > 0
      ? h
      : fallback
    // The spec's `container.min-height` floors a caller's shorter field.
    return Math.max(box, min)
  }
  /** The field's width: the caller's, or the minimum width of the size its digits put it in. */
  const boxW = () => scrollFieldFieldWidth(
    props.width,
    scrollFieldMinWidth(tokens.container.minWidth(), props.digits ?? DEFAULT_DIGITS),
  )
  const index = () => scrollFieldIndexOf(props.value, count(), looping())
  const enabled = () => props.disabled !== true

  const labelAt = (raw: number): string => {
    const n = count()
    const i = scrollFieldIndexOf(raw, n, looping())
    const values = props.values
    if (values !== undefined)
      return values[i] ?? String(i)
    if (props.formatItem !== undefined)
      return props.formatItem(i)
    return String(i).padStart(DEFAULT_DIGITS, '0')
  }

  const focused = signal(false)
  const hovered = signal(false)
  /** Whether the paired text entry currently owns the keyboard focus. */
  const inputFocused = signal(false)
  /** The wheel's displayed position in rows (fractional while it travels). */
  const displayIndex = signal(index())
  /** The option index the wheel is moving toward. */
  const targetOption = signal(index())
  const animating = signal(false)
  /** The spring the sampled displayed position comes from. */
  const position = createAnimatedValue(index())
  /**
   * The field's mode: the caller's while it holds `mode`, else the field's own. A change reports
   * through `onModeChange` either way.
   */
  const ownMode = signal<ScrollFieldMode>('scroll')
  const mode = (): ScrollFieldMode => props.mode ?? ownMode()
  const setMode = (next: ScrollFieldMode) => {
    ownMode.set(next)
    if (mode() !== 'input')
      inputFocused.set(false)
    props.onModeChange?.(next)
  }
  /** What the user typed into the text entry, until it commits, is refused or the entry closes. */
  const typedText = signal<string | undefined>(undefined)
  /**
   * The text entry's text: what the user typed, else the committed option's label — so it follows
   * a value the caller changes while the entry is open, and takes the label once a commit lands.
   */
  const inputText = computed(() => typedText() ?? labelAt(index()))
  /** Drops what was typed: the entry shows the committed option's label again. */
  const showCommitted = () => typedText.set(undefined)
  /** The host view ref, written by the root's `ref` callback and read by the pointer layer. */
  const fieldNode: { node: ViewRef | undefined } = { node: undefined }
  /** The text entry's node, written while the field is in `input` mode. */
  const inputNode: { node: InputRef | undefined } = { node: undefined }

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
  /** The spring that carries the wheel to the option it selects: the caller's, else the token row. */
  const selectionSpring = (): SpringPreset => props.selectionAnimationSpec
    ?? springConfigOf(tokens.selection.transition())
  /** The most options a fling walks past the row it lets go over; 0 when releases carry nothing. */
  const flingItems = () => {
    const n = props.flingBehavior?.maxFlingItems ?? 0
    return Number.isFinite(n) && n >= 1
      ? Math.trunc(n)
      : 0
  }

  /** Moves keyboard focus onto the field itself (a row press hands it over). */
  const focusField = () => {
    if (enabled())
      fieldNode.node?.focus()
  }

  return {
    props,
    tokens,
    md,
    ripple,
    fieldNode,
    inputNode,
    focused,
    hovered,
    inputFocused,
    displayIndex,
    targetOption,
    animating,
    position,
    mode,
    setMode,
    typedText,
    inputText,
    showCommitted,
    count,
    looping,
    itemH,
    boxH,
    boxW,
    index,
    enabled,
    labelAt,
    overrides,
    colors,
    radius,
    selectionSpring,
    flingItems,
    focusField,
  }
}

export type ScrollFieldModel = ReturnType<typeof createScrollFieldModel>
