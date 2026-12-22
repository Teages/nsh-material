/**
 * Chip's reactive read model: the signals a pointer, a key or the group writes, and the reads over
 * props and tokens they are combined with. Every member is a closure
 * over the SAME props object — the component body runs once, so a style expression is where a read
 * becomes a dependency. Placement math stays out: each render layer calls `./layout` with these
 * reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { PressedLayer } from '../../foundation/ripple'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { ChipGroupContextValue } from './context'
import type { ChipProps, ChipTokenTrees } from './types'

import { computed, reduceMotion, signal } from 'nsh'
import { withAlpha } from '../../foundation/style'
import { stateLayerOpacityFrom } from '../../foundation/token/read'
import { chipRemoveLabel, chipRootLabel, chipSelectableRole, chipSelectionRole } from './a11y'
import { createChipCheck } from './check'
import { chipColors } from './colors'
import { chipContainer, chipFocusIndicator, chipIconSize, chipLabelType, hasCheckContract, isExpressiveChip } from './data'
import { PADDING_BETWEEN } from './layout'
import { chipLayerBackground } from './paint'
import { chipCornerRadius, chipShape, chipShapeMotion } from './shape'

export function createChipModel(
  props: ChipProps,
  md: BaseTheme,
  trees: ChipTokenTrees,
  group: ChipGroupContextValue | undefined,
) {
  // nsh looks a context up once: the caller binds `md`/`trees` in the component body and hands it
  // the group's context, so the model takes them as arguments rather than looking anything up
  // itself.

  // Props can change after mount: read them through functions in JSX/computed, never freeze them.
  const variant = () => props.variant ?? 'assist'
  const elevated = () => props.elevated === true && variant() !== 'input'
  const selected = () => props.selected ?? false
  // The appearance in play: the chip's own prop, else its group's, else the M3 Expressive default.
  const appearance = () => props.appearance ?? group?.appearance() ?? 'expressive'
  // The expressive set reaches the two selectable variants, never under "baseline": assist and
  // suggestion keep their sets under either appearance.
  const expressive = () => isExpressiveChip(variant(), appearance())
  // The space between the chip's elements: the expressive set's own row (4dp), else the hub's 8dp.
  const elementGap = () => expressive()
    ? (trees.chips?.gap.horizontal() ?? PADDING_BETWEEN)
    : PADDING_BETWEEN

  const check = createChipCheck(md, () => props.selected === true)

  // The flat focus-outline rows read these (a child view cannot carry the host's state styles);
  // the state LAYERS stay on StateStyleProps.
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)

  const container = () => chipContainer(trees, variant())
  const iconSize = () => chipIconSize(trees, variant())

  const labelType = () => chipLabelType(trees, variant())

  // The input chip's avatar: input only, taking precedence over `icon`.
  const inputAvatar = () => variant() === 'input'
    ? props.avatar
    : undefined
  const avatarSize = () => trees.input.withAvatar.avatar.size()
  const avatarRadius = () => chipCornerRadius(
    md,
    trees.input.withAvatar.avatar.shape(),
    avatarSize(),
  )
  const avatarOpacity = () => props.disabled === true
    ? trees.input.withAvatar.disabled.avatar.opacity()
    : 1

  // Every colour the renderer touches, folded into one reactive read.
  const colors = computed(() =>
    chipColors(
      {
        variant: variant(),
        appearance: appearance(),
        selected: props.selected,
        elevated: elevated(),
        disabled: props.disabled,
        interaction: pressed()
          ? 'pressed'
          : focused()
            ? 'focus'
            : hovered()
              ? 'hover'
              : 'rest',
      },
      trees,
    ),
  )

  const shape = () =>
    chipShape(
      md,
      {
        variant: variant(),
        appearance: appearance(),
        selected: selected(),
        pressed: pressed(),
        avatar: inputAvatar() !== undefined,
        shapes: props.shapes,
      },
      trees,
    )
  const shapeMotion = () =>
    chipShapeMotion({
      variant: variant(),
      shapes: props.shapes,
      appearance: appearance(),
      reducedMotion: reduceMotion(),
      md,
      trees,
    })
  /** The focus ring (the keyboard cue, on `focusVisibleStyle`): the chips set's for an expressive chip. */
  const focusRing = () => chipFocusIndicator(trees, variant(), appearance())

  const layerBackground = (alpha: number): string => {
    const c = colors()
    return chipLayerBackground(c.container, c.stateLayer, alpha)
  }

  /** The press feedback's one layer: the set's pressed row. */
  const inkLayer = (): PressedLayer => ({
    color: colors().pressedLayer,
    opacity: colors().pressedOpacity,
  })
  /** The remove action's pressed layer: the trailing icon at the pressed rate. */
  const deleteLayer = (): PressedLayer => ({
    color: colors().trailingIcon,
    opacity: stateLayerOpacityFrom(md, 'pressed'),
  })

  /** The trailing colour at a sys state-layer alpha (the remove action's own hover/focus faces). */
  const stateLayer = (state: 'hover' | 'focus') =>
    withAlpha(colors().trailingIcon, stateLayerOpacityFrom(md, state))

  // Leading-element presence decides the edge padding; a selected check counts (the avatar has 4dp).
  const hasLeading = () => inputAvatar() !== undefined
    || props.icon !== undefined
    || (hasCheckContract(variant()) && selected())
  const hasTrailing = () => props.onDelete !== undefined || props.trailingIcon !== undefined

  // The one-vs-two action split (chips/accessibility.md): a remove-only chip is ONE focusable element
  // (the whole chip removes, the ✕ is visual); select/remove are TWO. A pressable parent is an a11y
  // leaf on iOS, so the remove button is a SIBLING of the chip body when both exist.
  const removeOnly = () => props.onDelete !== undefined && props.onPress === undefined
  const twoActions = () => props.onDelete !== undefined && props.onPress !== undefined
  const rootPress = () => {
    if (props.onPress !== undefined)
      return props.onPress
    if (removeOnly())
      return props.onDelete
    return undefined
  }
  const selectableRole = () => chipSelectableRole(props, variant())
  // A radio in a single-select group (or by the chip's own word), else a checkbox.
  const selectionRole = () => chipSelectionRole(props, () => group?.selectionMode())
  const removeLabel = () => chipRemoveLabel(props)
  const rootLabel = () => chipRootLabel(props, {
    selectable: selectableRole(),
    removeOnly: removeOnly(),
    pressable: rootPress() !== undefined,
  })

  return {
    props,
    variant,
    appearance,
    expressive,
    elevated,
    selected,
    elementGap,
    checkScale: check.scale,
    checkOpacity: check.opacity,
    hovered,
    focused,
    pressed,
    container,
    iconSize,
    labelType,
    colors,
    shape,
    shapeMotion,
    focusRing,
    layerBackground,
    inkLayer,
    deleteLayer,
    stateLayer,
    inputAvatar,
    avatarSize,
    avatarRadius,
    avatarOpacity,
    hasLeading,
    hasTrailing,
    removeOnly,
    twoActions,
    rootPress,
    selectableRole,
    selectionRole,
    removeLabel,
    rootLabel,
  }
}

export type ChipModel = ReturnType<typeof createChipModel>
