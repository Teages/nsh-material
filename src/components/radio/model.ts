/**
 * Radio's reactive read model: the signals a pointer writes and the reads over props and tokens
 * they are combined with. Two states live here — the bare/labelled control's and one group row's —
 * because a group row is a control of its own. Every member is a closure over the SAME props object
 * (a component body runs once). Placement math stays out: the render layers call `./layout`.
 *
 * References:
 * - .agents/skills/material-design/references/components/radio-button/{specs,accessibility,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{RadioButton.kt,ListItem.kt,
 *   tokens/RadioButtonTokens.kt}
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { RadioColors, RadioColorsState } from './data'
import type { RadioTokenContract } from './tokens'
import type { RadioProps } from './types'
import { signal } from 'nsh'
import { radioColors } from './data'

/** The active interaction row (`RadioColorsState.interaction`). */
type RadioInteraction = RadioColorsState['interaction']

export function createRadioModel(
  props: RadioProps,
  tokens: ComponentTokenTree<RadioTokenContract>,
) {
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)

  /** The glyph follows the active interaction row (pressed > focus > hover). */
  const interaction = (): RadioInteraction => pressed()
    ? 'pressed'
    : focused()
      ? 'focus'
      : hovered()
        ? 'hover'
        : undefined

  /** Colors for the host's own styles: selection/disabled-aware, per JSX evaluation. */
  const colors = (): RadioColors =>
    radioColors({ selected: props.checked, disabled: props.disabled }, tokens)

  const glyphColors = (): RadioColors =>
    radioColors(
      {
        selected: props.checked,
        disabled: props.disabled,
        interaction: interaction(),
      },
      tokens,
    )

  /** An explicit `accessibilityLabel` wins, else the visible label, else "Radio". */
  const controlName = () => props.accessibilityLabel ?? props.label ?? 'Radio'

  /**
   * The row's circle feedback: the ROW owns hover/focus, so the glyph paints from
   * the signals. The pressed row IS the hub's pressed feedback.
   */
  const rowLayer = () => pressed()
    ? colors().pressedRipple
    : focused()
      ? colors().focusLayer
      : hovered()
        ? colors().hoverLayer
        : undefined

  /** Composed with the hover tracking: ripple's `onMouseLeave` must still run. */
  const onMouseLeave = () => {
    hovered.set(false)
  }

  const trackHoverFocus = {
    onMouseEnter: () => {
      if (!props.disabled)
        hovered.set(true)
    },
    onMouseLeave,
    onFocus: () => {
      if (!props.disabled)
        focused.set(true)
    },
    onBlur: () => {
      focused.set(false)
    },
  }

  return {
    props,
    tokens,
    hovered,
    focused,
    pressed,
    colors,
    glyphColors,
    controlName,
    rowLayer,
    trackHoverFocus,
  }
}

export type RadioModel = ReturnType<typeof createRadioModel>

export interface RadioRowState {
  selected: () => boolean
  disabled: () => boolean
}

/** One group row's signals and reads; the row's roving-focus wiring stays in its render layer. */
export function createRadioRowModel(
  state: RadioRowState,
  tokens: ComponentTokenTree<RadioTokenContract>,
) {
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)

  const interaction = (): RadioInteraction => pressed()
    ? 'pressed'
    : focused()
      ? 'focus'
      : hovered()
        ? 'hover'
        : undefined

  const colors = (): RadioColors =>
    radioColors(
      {
        selected: state.selected(),
        disabled: state.disabled(),
        interaction: interaction(),
      },
      tokens,
    )

  /** The glyph circle's state layer while the ROW is pressed, hovered or focused. */
  const layerColor = () => {
    if (state.disabled())
      return undefined
    if (pressed())
      return colors().pressedRipple
    return hovered()
      ? colors().hoverLayer
      : focused()
        ? colors().focusLayer
        : undefined
  }

  return {
    state,
    hovered,
    focused,
    pressed,
    colors,
    layerColor,
  }
}

export type RadioRowModel = ReturnType<typeof createRadioRowModel>
