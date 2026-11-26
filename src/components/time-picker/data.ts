/**
 * TimePicker's metric resolver: the two token trees its style knobs read and the geometry row the
 * dial, input and scroll forms measure from.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{TimePicker,ScrollField}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {TimePicker,TimeInput}Tokens.kt
 */

import type {
  ComponentTokenTree,
} from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type { BaseTheme, ElevationRow } from '../../foundation/token/material-theme'
import type { TimePickerColorSet } from './colors'
import type { TimeInputTokenContract, TimePickerTokenContract } from './tokens'
import { withAlpha } from '../../foundation/style'
import {
  CARD_PADDING,
  DIAL_BOTTOM_MARGIN,
  DISABLED_CONTENT_OPACITY,
  DISPLAY_TO_DIAL_GAP,
  HORIZONTAL_DIAL_GAP_VIBRANT,
} from './constants'

/** The picker's geometry for the current style knobs. */
export interface PickerMetrics {
  kind: 'dial' | 'input' | 'scroll'
  fieldW: number
  fieldH: number
  sepW: number
  periodW: number
  periodH: number
  shape: CornerToken
  periodShape: CornerToken
  contained: boolean
  containerShape: CornerToken
  containerElevation: ElevationRow
  padding: number
  /** The dial layout: vertical (stacked) or horizontal (the display column beside the face). */
  layout: 'vertical' | 'horizontal'
  /** The display↔face gap along the layout's axis (horizontal: 36 / 52 vibrant). */
  horizontalGap: number
  displayToDial: number
  bottomMargin: number
  itemH: number
}

/** The two resolved token trees the resolvers read: `picker` (dial/scroll) and `input`. */
export interface TimePickerTokenSource {
  readonly picker: ComponentTokenTree<TimePickerTokenContract>
  readonly input: ComponentTokenTree<TimeInputTokenContract>
  /** `false` when the caller passed the DEFAULTS: a reference/derive default needs `md`. */
  readonly resolved?: boolean
  /** The theme unresolved defaults are evaluated against (`resolved: false`). */
  readonly md?: BaseTheme
}

/**
 * A token leaf, resolved (an accessor) or a definition value. A reference/derive default
 * is a function taking the theme and returning a NODE, so the first call unwraps the node
 * and the next reads its value; a resolved accessor returns its value in one step.
 */
function read<T>(node: unknown, resolved: boolean, md: BaseTheme | undefined): T {
  let current: unknown = node
  if (resolved) {
    return (typeof current === 'function'
      ? (current as () => unknown)()
      : current) as T
  }
  if (md === undefined)
    throw new Error('timePickerMetrics: unresolved defaults (resolved: false) need tokens.md')
  for (let i = 0; i < 4 && typeof current === 'function'; i++) {
    current = (current as (md?: unknown) => unknown)(md)
  }
  return current as T
}

export function timePickerMetrics(
  tokens: TimePickerTokenSource,
  opts: {
    kind?: 'dial' | 'input' | 'scroll'
    vibrant?: boolean
    contained?: boolean
    is24?: boolean
    /** The dial layout (default vertical; the renderer resolves `auto`). */
    layout?: 'vertical' | 'horizontal'
  } = {},
): PickerMetrics {
  const kind = opts.kind ?? 'dial'
  const vibrant = opts.vibrant === true
  const contained = opts.contained !== false
  const is24 = opts.is24 === true
  const layout = opts.layout ?? 'vertical'
  const picker = tokens.picker
  const input = tokens.input
  const readNode = <T>(node: unknown) => read<T>(node, tokens.resolved !== false, tokens.md)
  const containerPad = contained ? CARD_PADDING : 0
  if (kind === 'dial') {
    const horizontal = layout === 'horizontal'
    // Hub time-selector width is 96dp; the 114dp row is the 24h portrait form only.
    // Vibrant follows androidx ClockDisplayNumbers: 132dp only when portrait AND 24-hour.
    const portrait24 = is24 && !horizontal
    return {
      kind,
      layout,
      // androidx HorizontalTimePicker: the landscape axis gap (36 default / 52 vibrant).
      horizontalGap: vibrant
        ? HORIZONTAL_DIAL_GAP_VIBRANT
        : DISPLAY_TO_DIAL_GAP,
      contained,
      containerShape: readNode(picker.container.shape),
      containerElevation: readNode(picker.container.elevation),
      padding: containerPad,
      fieldW: vibrant
        ? portrait24
          ? readNode(picker.vibrant.fieldWidthPortrait24h)
          : readNode(picker.vibrant.fieldWidth)
        : portrait24
          ? readNode(picker.timeSelector['24hVertical'].container.width)
          : readNode(picker.timeSelector.container.width),
      fieldH: vibrant
        ? readNode(picker.vibrant.fieldHeight)
        : readNode(picker.timeSelector.container.height),
      sepW: vibrant
        ? readNode(picker.vibrant.separatorWidth)
        : readNode(picker.timeSelector.separator.width),
      // Landscape uses the hub's horizontal period-selector rows (216×38); the vertical
      // form keeps the 52×80 column.
      periodW: horizontal
        ? readNode(picker.periodSelector.horizontal.container.width)
        : vibrant
          ? readNode(picker.vibrant.periodSelectorWidth)
          : readNode(picker.periodSelector.vertical.container.width),
      periodH: horizontal
        ? readNode(picker.periodSelector.horizontal.container.height)
        : vibrant
          ? readNode(picker.vibrant.periodSelectorHeight)
          : readNode(picker.periodSelector.vertical.container.height),
      shape: vibrant
        ? readNode(picker.vibrant.fieldShape)
        : readNode(picker.timeSelector.container.shape),
      periodShape: vibrant
        ? readNode(picker.vibrant.periodSelectorShape)
        : readNode(picker.periodSelector.container.shape),
      displayToDial: vibrant
        ? readNode(picker.vibrant.verticalGap)
        : DISPLAY_TO_DIAL_GAP,
      bottomMargin: vibrant
        ? readNode(picker.vibrant.bottomMargin)
        : DIAL_BOTTOM_MARGIN,
      itemH: readNode(picker.scroll.itemHeight),
    }
  }
  if (kind === 'scroll') {
    return {
      kind,
      layout: 'vertical',
      horizontalGap: 0,
      contained,
      containerShape: readNode(picker.container.shape),
      containerElevation: readNode(picker.container.elevation),
      padding: containerPad,
      fieldW: readNode(picker.scroll.fieldWidth),
      fieldH: contained
        ? readNode(picker.scroll.fieldHeight)
        : readNode(picker.scroll.fieldHeightUncontained),
      sepW: readNode(picker.scroll.separatorWidth),
      periodW: vibrant
        ? readNode(picker.vibrant.periodSelectorWidth)
        : readNode(picker.periodSelector.vertical.container.width),
      periodH: contained
        ? readNode(picker.vibrant.periodSelectorHeight)
        : readNode(picker.vibrant.uncontainedToggleHeight),
      shape: readNode(picker.vibrant.fieldShape),
      periodShape: readNode(picker.vibrant.periodSelectorShape),
      displayToDial: 0,
      bottomMargin: 0,
      itemH: contained
        ? readNode(picker.scroll.itemHeight)
        : readNode(picker.scroll.itemHeightUncontained),
    }
  }
  return {
    kind,
    layout: 'vertical',
    horizontalGap: 0,
    contained,
    containerShape: readNode(input.container.shape),
    containerElevation: readNode(input.container.elevation),
    padding: containerPad,
    // androidx TimePickerTextField: the vibrant width is 100dp in every orientation.
    fieldW: vibrant
      ? readNode(input.vibrant.fieldWidth)
      : readNode(input.timeInputField.container.width),
    fieldH: vibrant
      ? readNode(input.vibrant.fieldHeight)
      : readNode(input.timeInputField.container.height),
    sepW: vibrant
      ? readNode(input.vibrant.separatorWidth)
      : readNode(input.timeInputField.separator.width),
    periodW: vibrant
      ? readNode(input.vibrant.periodSelectorWidth)
      : readNode(input.periodSelector.container.width),
    periodH: vibrant
      ? readNode(input.vibrant.periodSelectorHeight)
      : readNode(input.periodSelector.container.height),
    shape: vibrant
      ? readNode(input.vibrant.fieldShape)
      : readNode(input.timeInputField.container.shape),
    periodShape: vibrant
      ? readNode(input.vibrant.periodSelectorShape)
      : readNode(input.periodSelector.container.shape),
    displayToDial: 0,
    bottomMargin: 0,
    itemH: readNode(picker.scroll.itemHeight),
  }
}

// ---------------------------------------------------------------------------
// The input fields' state → row rules (a filled field keeps its fills; disabled dims the content)
// ---------------------------------------------------------------------------

/** A field box's fill for its interaction state. */
export function inputFieldFill(
  colors: TimePickerColorSet,
  state: { focused: boolean, error: boolean, disabled: boolean },
) {
  return state.focused && !state.disabled
    ? colors.inputFieldFocusContainer
    : state.error
      ? colors.inputFieldErrorContainer
      : colors.inputFieldContainer
}

/** A field's text colour; disabled keeps the unselected label and dims it. */
export function inputFieldLabelColor(
  colors: TimePickerColorSet,
  state: { focused: boolean, disabled: boolean },
) {
  return state.disabled
    ? withAlpha(colors.inputFieldLabel, DISABLED_CONTENT_OPACITY)
    : state.focused
      ? colors.inputFieldFocusLabel
      : colors.inputFieldLabel
}

/** A field's outline (1dp focus ring / error ring); none while resting, on every platform. */
export function inputFieldOutlineColor(
  colors: TimePickerColorSet,
  state: { focused: boolean, error: boolean, disabled: boolean },
) {
  return state.error
    ? colors.inputFieldErrorOutline
    : state.focused && !state.disabled
      ? colors.inputFieldFocusOutline
      : 'transparent'
}
