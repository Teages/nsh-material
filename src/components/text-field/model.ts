/**
 * TextField's reactive read model: the focus/hover/label-width signals and every read over props and
 * tokens they combine with. Every member is a closure over the SAME props object — the component
 * body runs once, so a style expression is where a read becomes a dependency. Placement math stays
 * out: each render layer composes `./geometry` and `./layout` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TextField,OutlinedTextField,SecureTextField}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/internal/TextFieldImpl.kt
 */

import type { BaseTheme } from '../../foundation/token/material-theme'
import type { TextFieldColors, TextFieldTokenSet } from './colors'
import type { TextFieldProps, TextFieldVariant } from './types'

import { computed, createAnimatedValue, signal } from 'nsh'
import { springTransition } from '../../foundation/style'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { textFieldColors } from './colors'
import { containerCorners, textAreaHeight } from './geometry'
import {
  contentPadding,
  LABEL_FLOAT_SHIFT,
  LABEL_IDLE_SHIFT,
  ROW_IDLE_SHIFT,
  VERTICAL_PADDING,
} from './layout'

export function createTextFieldModel(
  props: TextFieldProps,
  tokens: TextFieldTokenSet,
  md: BaseTheme,
) {
  // nsh looks a context up once: the caller binds `tokens` and the theme in the component body, so
  // the model takes both as arguments rather than looking anything up itself.
  const focused = signal(false)
  const hovered = signal(false)
  // The measured label width sizes the outlined notch (androidx measures it for its cutout too).
  const labelWidth = signal(0)
  // The measured prefix width: the resting label starts after it, where the input text does.
  const prefixWidth = signal(0)

  // Floating = focused or populated: focus shows the populated form.
  const floating = () => focused() || props.value !== ''
  const outlined = () => (props.variant ?? 'outlined') === 'outlined'
  const variant = (): TextFieldVariant => (outlined()
    ? 'outlined'
    : 'filled')
  const hasLeading = () => props.leadingIcon !== undefined
  const hasTrailing = () => props.trailingIcon !== undefined || props.error === true
  const hasIcons = () => hasLeading() || hasTrailing()
  const hasSupportingRow = () => props.supportingText != null || props.maxChars != null
  const density = () => props.density ?? 'default'
  const densityTokens = () => outlined()
    ? tokens.outlined.density
    : tokens.filled.density
  const verticalPadding = () => density() === 'dense'
    ? densityTokens().dense.verticalPadding()
    : VERTICAL_PADDING
  const inputAccessibilityLabel = () => {
    const base = props.accessibilityLabel ?? props.label
    if (!props.readOnly)
      return base
    return base
      ? `${base}, read-only`
      : 'read-only'
  }

  const colors = computed((): TextFieldColors =>
    textFieldColors(
      variant(),
      {
        focused: focused(),
        hovered: hovered(),
        error: props.error,
        disabled: props.disabled,
      },
      tokens,
    ),
  )
  const containerHeight = () => density() === 'dense'
    ? densityTokens().dense.containerHeight()
    : colors().containerHeight
  const textAreaHeightPx = () => props.multiline && props.rows != null
    ? textAreaHeight(
        colors().inputType.lineHeight ?? 24,
        props.rows,
        verticalPadding(),
      )
    : undefined
  // A connected group passes the coordinated border state so the ring reads as one control.
  const borderColors = () =>
    props.outlineState
      ? textFieldColors('outlined', props.outlineState, tokens)
      : colors()

  /** The label's float progress: 0 idle, 1 floating. */
  const t = createAnimatedValue(0)
  // Idle → floating: starts +12px down (centred in the 56dp box) and rises to straddle the border −16
  // puts its 16px line on the top edge, inside the notch, and scales down to body-small.
  const labelShift = t.interpolate({
    inputRange: [0, 1],
    outputRange: [LABEL_IDLE_SHIFT, LABEL_FLOAT_SHIFT],
  })
  const labelScale = t.interpolate({
    inputRange: [0, 1],
    outputRange: [
      colors().labelSize / colors().labelPopulatedSize,
      1,
    ],
  })
  const placeholderOpacity = t.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  })
  // The label slot stays in flow, so the input row counter-shifts by half of it: −8 restores both
  // rests exactly (8 + 16 + 24 + 8 = 56 floated). Label-less fields apply no transform at all.
  const rowShift = t.interpolate({
    inputRange: [0, 1],
    outputRange: [-ROW_IDLE_SHIFT, 0],
  })

  const hPadding = () => contentPadding(hasIcons())
  const showPlaceholderHint = () =>
    props.label != null
    && props.placeholder != null
    && props.placeholder !== ''
    && props.placeholder !== props.label
    && props.value === ''

  /** The container's corner radius at the current height, before the seam/filled squaring. */
  const radius = () => cornerRadiusFrom(md, colors().containerShape, containerHeight())
  const corners = () => containerCorners(variant(), radius(), props.connected)
  /** The family's spring/bezier pair, as the transition every animated surface spreads. */
  const transition = () => springTransition(springFrom(md, 'fastEffects'), bezierFrom(md, 'standard'))

  return {
    props,
    focused,
    hovered,
    labelWidth,
    prefixWidth,
    floating,
    outlined,
    variant,
    hasLeading,
    hasTrailing,
    hasIcons,
    hasSupportingRow,
    density,
    densityTokens,
    verticalPadding,
    inputAccessibilityLabel,
    colors,
    containerHeight,
    textAreaHeightPx,
    borderColors,
    t,
    labelShift,
    labelScale,
    placeholderOpacity,
    rowShift,
    hPadding,
    showPlaceholderHint,
    radius,
    corners,
    transition,
  }
}

export type TextFieldModel = ReturnType<typeof createTextFieldModel>
