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
  iconShift,
  labelFloatShift,
  labelRestShift,
  leadingPadding,
  textShift,
  trailingPadding,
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

  // Floating = focused or populated: focus shows the populated form.
  const floating = () => focused() || props.value !== ''
  const outlined = () => (props.variant ?? 'outlined') === 'outlined'
  const variant = (): TextFieldVariant => (outlined()
    ? 'outlined'
    : 'filled')
  const hasLeading = () => props.leadingIcon !== undefined
  const hasTrailing = () => props.trailingIcon !== undefined || props.error === true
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
  /** The box the label slot and the input row are placed in (./layout). */
  const placement = () => ({
    containerHeight: containerHeight(),
    verticalPadding: verticalPadding(),
    slotHeight: colors().labelPopulatedLineHeight,
  })
  // The idle label is the populated text scaled back up to body-large.
  const labelScaleRatio = () => colors().labelSize / colors().labelPopulatedSize
  // Idle: that scaled label centres on the container's centre line. Floating: outlined straddles
  // the top border, filled rests in the top padding (./layout `labelRestShift` /
  // `labelFloatShift`).
  const labelShift = t.interpolate({
    inputRange: [0, 1],
    outputRange: [
      labelRestShift(placement(), labelScaleRatio()),
      labelFloatShift(placement(), variant()),
    ],
  })
  const labelScale = t.interpolate({
    inputRange: [0, 1],
    outputRange: [
      labelScaleRatio(),
      1,
    ],
  })
  const placeholderOpacity = t.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  })
  // The label slot stays in flow under the top padding and the row flows under it. Inside the row
  // the text group and the icons then take their own shifts (./layout `textShift` / `iconShift`):
  // outlined keeps its text and icons centred; filled rests its text below the floated label
  // while its icons stay centred. A label-less field centres the whole row and applies no
  // transform.
  const rowPlacement = () => ({
    ...placement(),
    inputLineHeight: colors().inputType.lineHeight ?? 24,
    multiline: props.multiline === true,
  })
  const textShiftNode = () => props.label == null
    ? undefined
    : outlined()
      ? textShift(rowPlacement(), 'outlined', 1)
      : t.interpolate({
          inputRange: [0, 1],
          outputRange: [
            textShift(rowPlacement(), 'filled', 0),
            textShift(rowPlacement(), 'filled', 1),
          ],
        })
  const iconShiftPx = () => props.label == null
    ? 0
    : iconShift(placement())
  // androidx `affixAlpha`: while a label rests expanded (unfocused and empty) the prefix and
  // suffix hide; they show once it floats — and always in a label-less field (`showExpandedLabel`
  // is false without a label). Its own fast fade (`transitionProperty: 'opacity'`), apart from
  // the label's spring, as in androidx.
  const affixVisible = () => props.label == null || floating()

  const hPaddingLeading = () => leadingPadding(hasLeading())
  const hPaddingTrailing = () => trailingPadding(hasTrailing())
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
    floating,
    outlined,
    variant,
    hasLeading,
    hasTrailing,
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
    // androidx `affixAlpha`: the prefix and suffix follow the label's float (see the read).
    affixVisible,
    textShift: textShiftNode,
    iconShift: iconShiftPx,
    hPaddingLeading,
    hPaddingTrailing,
    showPlaceholderHint,
    radius,
    corners,
    transition,
  }
}

export type TextFieldModel = ReturnType<typeof createTextFieldModel>
