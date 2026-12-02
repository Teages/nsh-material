/**
 * Button Group's reactive read model: the press/overflow/measure signals, the overflow split, the
 * roving-focus binding (`./keys`) and the reads over props and tokens they are combined with (the
 * size geometry, the pressed flex weights, the press sizes along the main axis, the connected
 * radius rows).
 * Every member is a closure over the SAME props object — the component body runs once, so a style
 * expression is where a read becomes a dependency. Placement math stays out: each render layer
 * calls `./layout`/`./chrome` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/button-groups/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-design/references/components/segmented-buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/ButtonGroup.kt
 */

import type { Bounds, ViewRef } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { ButtonGroupTokenContract } from './tokens'
import type {
  ButtonGroupOption,
  ButtonGroupProps,
  ButtonGroupShape,
  ButtonGroupVariant,
} from './types'
import { computed, signal } from 'nsh'
import { layoutAnimationAllowed } from '../../foundation/motion'
import { buttonGroupPressLayout } from './chrome'
import { buttonGroupColors, buttonGroupSize } from './data'
import { cappedPressSizes } from './geometry'
import { createButtonGroupKeys } from './keys'

export function createButtonGroupModel(
  props: ButtonGroupProps,
  tokens: ComponentTokenTree<ButtonGroupTokenContract>,
) {
  const pressed = signal<string | null>(null)
  const overflowOpen = signal(false)
  const measured = signal<Record<number, number>>({})
  /** The group root's node: the frames a press moves animate from there. */
  const host: { node: ViewRef | undefined } = { node: undefined }

  const variant = (): ButtonGroupVariant => props.variant ?? 'connected'
  const isStandard = () => variant() === 'standard'
  /** The shape default: round for connected, square for standard. */
  const shape = (): ButtonGroupShape =>
    props.shape ?? (isStandard()
      ? 'square'
      : 'round')

  const expand = () => props.expandOnPress === true
  const vertical = () => props.orientation === 'vertical'

  // The trailing overflow split: visible [0, from), collapsed [from, …).
  const visibleCount = () => props.overflow
    ? Math.max(0, Math.min(props.overflow.from, props.options.length))
    : props.options.length
  const visibleOptions = () => props.options.slice(0, visibleCount())
  const collapsedOptions = () => props.options.slice(visibleCount())
  const hasOverflow = () => collapsedOptions().length > 0
  const groupItems = () => visibleCount() + (hasOverflow()
    ? 1
    : 0)

  const keys = createButtonGroupKeys({
    count: groupItems,
    vertical,
    options: visibleOptions,
    visibleCount,
    disabledAt: index => index < visibleCount()
      && visibleOptions()[index]?.disabled === true,
  })

  // The pressed segment's visible index (−1 when none).
  const pressedIndex = computed(() => {
    const id = pressed()
    return id === null
      ? -1
      : visibleOptions().findIndex(o => o.id === id)
  })

  /**
   * The connected width rule (guidelines §Behavior: it "should span the width of
   * the page or surface"): stretched by default; STANDARD always hugs.
   */
  const stretched = () => !isStandard() && !vertical() && (props.stretch !== false || expand())
  /** The stretched connected row: its segments ride the weight shells. */
  const shells = () => stretched()
  /** Whether a press squeezes this group (standard always, connected with `expandOnPress`). */
  const squeezes = () => isStandard() || expand()

  // A computed so a dynamic `size` re-resolves the hub geometry and content metrics.
  const s = computed(() => buttonGroupSize(
    props.size ?? 'md',
    isStandard(),
    tokens,
  ))

  /**
   * The press sizes along the MAIN axis over the MEASURED sizes: a hug group has
   * no definite length to share, and until every row reports one a press
   * squeezes nothing. A shell mode keeps its flex weights instead.
   */
  const pressSizes = computed(() => {
    if (shells() || pressedIndex() < 0)
      return undefined
    const sizes = visibleOptions().map((_, index) => measured()[index] ?? 0)
    if (sizes.some(size => size <= 0))
      return undefined
    return cappedPressSizes(
      sizes,
      pressedIndex(),
      s().widthMultiplier,
      // Only a row enforces a main-axis floor: the chrome's minWidth is the
      // cross axis in a column.
      vertical()
        ? 0
        : s().minSegmentWidth,
    )
  })

  const recordSize = (index: number, bounds: Bounds) => {
    if (shells() || pressed() !== null)
      return
    const size = vertical()
      ? bounds.size.height
      : bounds.size.width
    // Resting sizes only: recording a press frame feeds the 15% model its own
    // output and the size runs away on every layout.
    measured.update(m => m[index] === size
      ? m
      : { ...m, [index]: size })
  }

  const setPressed = (id: string | null) => {
    // A press already cleared must not animate again: `onPress` clears after
    // `onPressUp` (segment.tsx).
    if (!squeezes() || pressed() === id)
      return
    if (layoutAnimationAllowed())
      host.node?.animateLayout(buttonGroupPressLayout(s().pressSpring))
    pressed.set(id)
  }

  const pressOption = (option: ButtonGroupOption) => {
    if (option.disabled)
      return
    const id = option.id
    if (props.multiple) {
      const current = props.value
      props.onChange?.(
        current.includes(id)
          ? current.filter(value => value !== id)
          : [...current, id],
      )
    }
    else {
      props.onChange?.([id])
    }
  }

  const isSelected = (id: string) => props.value.includes(id)
  /** One segment's per-state colours, read from `md.comp.buttonGroup.*`. */
  const colors = (state: { selected?: boolean, disabled?: boolean }) =>
    buttonGroupColors(state, tokens)
  /** The disabled content opacity, for a caller-owned `content` or icon element. */
  const contentOpacity = () => tokens.unselected.disabled.contentOpacity()

  /** The radius rows of the connected silhouette (the square form takes theirs from `inner-corner`). */
  const connectedRows = () => ({
    outer: s().outerCorner,
    inner: s().innerCorner,
    pressedInner: s().pressedInnerCorner,
    selectedInner: s().selectedInnerCorner,
  })

  return {
    props,
    overflowOpen,
    isStandard,
    shape,
    expand,
    vertical,
    visibleCount,
    visibleOptions,
    collapsedOptions,
    hasOverflow,
    groupItems,
    isStop: keys.isStop,
    itemProps: keys.itemProps,
    triggerHost: keys.triggerHost,
    focusOverflow: keys.focusOverflow,
    pressedIndex,
    stretched,
    shells,
    squeezes,
    host,
    s,
    pressSizes,
    recordSize,
    setPressed,
    pressOption,
    isSelected,
    colors,
    contentOpacity,
    connectedRows,
  }
}

export type ButtonGroupModel = ReturnType<typeof createButtonGroupModel>
