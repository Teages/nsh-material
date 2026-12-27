/**
 * TextField's reactive read model: the focus/hover/label-width signals and every read over props and
 * tokens they combine with. Every member is a closure over the SAME props object — the component
 * body runs once, so a style expression is where a read becomes a dependency. Placement math stays
 * out: each render layer composes `./geometry` and `./layout` with these reads.
 *
 * The appearance picks the rows: `expressive` (the default) reads `tokens.expressive` — no active
 * indicator, a `corner.medium` container, the label floating INSIDE both variants (overview.md:
 * "Moved label on outlined text field to match filled text field placement"), the hub's padding and
 * gap rows, an inset focus indicator — while `baseline` keeps the per-variant hub namespaces and
 * the `./layout` tables.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/{specs,guidelines}.md
 * - .agents/skills/material-design/tokens/data/text-fields.json
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TextField,OutlinedTextField,SecureTextField,TextFieldDefaults}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/internal/TextFieldImpl.kt
 */

import type { InputRef, ViewRef } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { TextFieldColors, TextFieldTokenSet } from './colors'
import type { TextFieldProps, TextFieldVariant } from './types'

import { computed, createAnimatedValue, signal } from 'nsh'
import { springTransition } from '../../foundation/style'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { textFieldColorsFor, textFieldContainerBackground } from './colors'
import { connectedCornerRadii, containerCorners, textAreaHeight } from './geometry'
import {
  COUNTER_GAP,
  focusIndicatorStyle,
  ICON_TEXT_GAP,
  iconShift,
  labelFloatShift,
  labelRestShift,
  leadingPadding,
  SUPPORTING_H_PADDING,
  SUPPORTING_TOP_PADDING,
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
  // The supporting (or error) text's node, named as the input's description while the row shows
  // one (accessibility.md §Supporting text: "included as helper text description, like the
  // aria-describedby field on web").
  const describedByNode = signal<ViewRef | null>(null)
  // The input's node, written by `./input`'s ref callback: the field box's own press focuses it.
  const inputNode: { node: InputRef | null } = { node: null }
  /** Moves the keyboard focus onto the input, as a press on the field box does; a disabled field keeps none. */
  const focusInput = () => {
    if (props.disabled !== true)
      inputNode.node?.focus()
  }

  // Floating = focused or populated: focus shows the populated form.
  const floating = () => focused() || props.value !== ''
  const outlined = () => (props.variant ?? 'outlined') === 'outlined'
  const variant = (): TextFieldVariant => (outlined()
    ? 'outlined'
    : 'filled')
  /** `expressive` unless the caller opts into `baseline`. */
  const expressive = () => (props.appearance ?? 'expressive') === 'expressive'
  /**
   * Where the label floats: INSIDE the container (every filled field, and both variants on the
   * Expressive appearance), or ATTACHED to the outlined top border through a notch (the baseline
   * outlined field only).
   */
  const labelInside = () => expressive() || !outlined()
  const hasLeading = () => props.leadingIcon !== undefined
  const hasTrailing = () => props.trailingIcon !== undefined || props.error === true
  const hasSupportingRow = () => props.supportingText != null || props.maxChars != null
  const density = () => props.density ?? 'default'
  const densityTokens = () => outlined()
    ? tokens.outlined.density
    : tokens.filled.density
  const expressiveTokens = () => tokens.expressive
  // The Expressive set's two vertical rows: `padding.vertical` beside a label (the slot flows
  // from it), `with-input-text.padding.vertical` when the input text is the only line (androidx's
  // no-label table). The baseline keeps the hub's 8dp table.
  const verticalPadding = () => density() === 'dense'
    ? densityTokens().dense.verticalPadding()
    : expressive()
      ? (props.label == null
          ? expressiveTokens().withInputText.padding.vertical()
          : expressiveTokens().padding.vertical())
      : VERTICAL_PADDING
  // The Expressive set pads 16dp beside an icon too (`padding.horizontal`); the baseline table
  // narrows to 12dp there.
  const hPaddingLeading = () => expressive()
    ? expressiveTokens().padding.horizontal()
    : leadingPadding(hasLeading())
  const hPaddingTrailing = () => expressive()
    ? expressiveTokens().padding.horizontal()
    : trailingPadding(hasTrailing())
  const iconTextGap = () => expressive()
    ? expressiveTokens().gap.horizontal()
    : ICON_TEXT_GAP
  // The supporting row: a 2dp gap on the Expressive set, the hub's 4dp on baseline.
  const supportingTopPadding = () => expressive()
    ? expressiveTokens().gap.containerSupportingText()
    : SUPPORTING_TOP_PADDING
  const supportingHPadding = () => expressive()
    ? expressiveTokens().supportingText.padding.horizontal()
    : SUPPORTING_H_PADDING
  const supportingCounterGap = () => expressive()
    ? expressiveTokens().supportingText.gap.horizontal()
    : COUNTER_GAP
  const inputAccessibilityLabel = () => {
    const base = props.accessibilityLabel ?? props.label
    if (!props.readOnly)
      return base
    return base
      ? `${base}, read-only`
      : 'read-only'
  }
  /** The input's description: the supporting text's node while there is one, else none. */
  const describedBy = (): ViewRef | null => props.supportingText == null
    ? null
    : describedByNode()

  const colors = computed((): TextFieldColors =>
    textFieldColorsFor(
      expressive()
        ? 'expressive'
        : 'baseline',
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
      ? textFieldColorsFor(
          expressive()
            ? 'expressive'
            : 'baseline',
          'outlined',
          props.outlineState,
          tokens,
        )
      : colors()

  /** The label's float progress: 0 idle, 1 floating. */
  const t = createAnimatedValue(0)
  /** The box the label slot and the input row are placed in (./layout). */
  const placement = () => ({
    containerHeight: containerHeight(),
    verticalPadding: verticalPadding(),
    slotHeight: colors().labelPopulatedLineHeight,
  })
  // The idle label is the populated text scaled back up (body-large over label-small on the
  // Expressive set: 16/11; 4/3 on baseline).
  const labelScaleRatio = () => colors().labelSize / colors().labelPopulatedSize
  // Idle: that scaled label centres on the container's centre line. Floating: an attached
  // outlined label straddles the top border; an inside one rests in the top padding (./layout
  // `labelRestShift` / `labelFloatShift`).
  const labelShift = t.interpolate({
    inputRange: [0, 1],
    outputRange: [
      labelRestShift(placement(), labelScaleRatio()),
      labelFloatShift(placement(), labelInside()
        ? 'filled'
        : 'outlined'),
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
  // an attached outlined label keeps its text and icons centred; an inside label rests the text
  // below the floated label while its icons stay centred. A label-less field centres the whole
  // row and applies no transform.
  const rowPlacement = () => ({
    ...placement(),
    inputLineHeight: colors().inputType.lineHeight ?? 24,
    multiline: props.multiline === true,
  })
  const textShiftNode = () => props.label == null
    ? undefined
    : labelInside()
      ? t.interpolate({
          inputRange: [0, 1],
          outputRange: [
            textShift(rowPlacement(), 'filled', 0),
            textShift(rowPlacement(), 'filled', 1),
          ],
        })
      : textShift(rowPlacement(), 'outlined', 1)
  const iconShiftPx = () => props.label == null
    ? 0
    : iconShift(placement())
  // androidx `affixAlpha`: while a label rests expanded (unfocused and empty) the prefix and
  // suffix hide; they show once it floats — and always in a label-less field (`showExpandedLabel`
  // is false without a label). Its own fast fade (`transitionProperty: 'opacity'`), apart from
  // the label's spring, as in androidx.
  const affixVisible = () => props.label == null || floating()

  const showPlaceholderHint = () =>
    props.label != null
    && props.placeholder != null
    && props.placeholder !== ''
    && props.placeholder !== props.label
    && props.value === ''

  /** The container's corner radius at the current height, before the seam/filled squaring. */
  const radius = () => cornerRadiusFrom(md, colors().containerShape, containerHeight())
  // The Expressive container is "fully-round from square": its bottom corners round too, and a
  // joined field squares only its seam. The baseline filled field keeps squared bottom corners.
  const corners = () => expressive()
    ? connectedCornerRadii(props.connected, radius())
    : containerCorners(variant(), radius(), props.connected)
  /** The container fill with the active state layer (hover or focus) pre-blended. */
  const containerBackground = () => textFieldContainerBackground(colors())
  /**
   * The Expressive focus indicator the field box draws as its outline while focused. The box is
   * no focus stop (the Input inside is), so nsh's `focus-visible:` cannot switch it and the
   * `focused` signal does: nsh shows `focus-visible` for an editing Input however it was focused.
   * A joined field leaves the cue to the shared Canvas stroke (`outlineStroke`): a CSS ring would
   * close around each member of the group. `undefined` draws none.
   */
  const focusIndicatorStyleNode = () => {
    const indicator = colors().focusIndicator
    return indicator !== null && props.connected === undefined
      ? focusIndicatorStyle(indicator)
      : undefined
  }
  /**
   * The Canvas stroke an outlined field draws. The baseline group already thickens through its
   * coordinated `focus.outline.width`; an Expressive group has no focused stroke row, so its
   * shared border takes the focus indicator rows (thickness and colour) while the group is
   * focused — the one ring the standalone field draws inset, drawn as the stroke instead.
   */
  const outlineStroke = (): { width: number, color: string | null } => {
    const bc = borderColors()
    if (props.connected === undefined || !expressive())
      return { width: bc.outlineWidth, color: bc.outline }
    const indicator = bc.focusIndicator
    return indicator === null
      ? { width: bc.outlineWidth, color: bc.outline }
      : { width: indicator.width, color: indicator.color }
  }
  /** The family's spring/bezier pair, as the transition every animated surface spreads. */
  const transition = () => springTransition(springFrom(md, 'fastEffects'), bezierFrom(md, 'standard'))

  return {
    props,
    focused,
    hovered,
    labelWidth,
    describedByNode,
    inputNode,
    focusInput,
    describedBy,
    floating,
    outlined,
    variant,
    expressive,
    labelInside,
    hasLeading,
    hasTrailing,
    hasSupportingRow,
    density,
    densityTokens,
    verticalPadding,
    hPaddingLeading,
    hPaddingTrailing,
    iconTextGap,
    supportingTopPadding,
    supportingHPadding,
    supportingCounterGap,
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
    showPlaceholderHint,
    radius,
    corners,
    containerBackground,
    focusIndicatorStyle: focusIndicatorStyleNode,
    outlineStroke,
    transition,
  }
}

export type TextFieldModel = ReturnType<typeof createTextFieldModel>
