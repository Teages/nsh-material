/**
 * MD3 text fields: `TextField` (outlined default / filled), `SecureTextField`
 * and the `ConnectedTextFields` composition. Two independent component-token
 * namespaces carry the rows — `comp.filledTextField.*` and
 * `comp.outlinedTextField.*`.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {TextField,OutlinedTextField,SecureTextField}.kt
 * - .agents/skills/material-3/references/androidx-material3/internal/TextFieldImpl.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Filled,Outlined}TextFieldTokens.kt
 *
 */

import type { CanvasRenderingContext2D, InputRef, JSX, TextStyle } from 'nsh'
import type { IconSource } from '../../foundation/icon'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'

import type { CornerToken } from '../../foundation/token/keys'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { FilledTextFieldTokenContract, OutlinedTextFieldTokenContract } from './tokens'
import { announce, Canvas, computed, createAnimatedValue, effect, signal, Text, View } from 'nsh'
import { Input } from 'nsh/base'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { noTransitionWhenReduced, springPresetFrom, springTo } from '../../foundation/motion'
import { springTransition, stateLayerBackground, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import {
  FILLED_TEXT_FIELD_TOKEN_NAME,
  FILLED_TEXT_FIELD_TOKENS,

  OUTLINED_TEXT_FIELD_TOKEN_NAME,
  OUTLINED_TEXT_FIELD_TOKENS,

} from './tokens'

export * from './tokens'

export type TextFieldVariant = 'filled' | 'outlined'

/** The opt-in density choice; omitted = the current standard geometry. */
export type TextFieldDensity = 'default' | 'dense'

/**
 * A field's position in a joined (connected-fields) group: the first
 * field rounds its left corners, the last its right, middles none — the
 * shared outline reads as one rounded rect.
 */
export type ConnectedEdge = 'start' | 'middle' | 'end'

/**
 * Per-corner radii of one field box (the engine's camelCase style keys —
 * see containerCorners).
 */
export interface CornerRadii {
  borderTopLeftRadius: number
  borderTopRightRadius: number
  borderBottomLeftRadius: number
  borderBottomRightRadius: number
}

/**
 * The per-corner radii a connected edge gets from a base radius r (the
 * 4dp extra-small corner). start = left pair, end = right pair, middle =
 * square (both edges are seams), undefined = all four. Pure — unit-pinned;
 * exported for the headless tests.
 */
export function connectedCornerRadii(connected: ConnectedEdge | undefined, r: number): CornerRadii {
  switch (connected) {
    case 'start':
      return {
        borderTopLeftRadius: r,
        borderTopRightRadius: 0,
        borderBottomLeftRadius: r,
        borderBottomRightRadius: 0,
      }
    case 'end':
      return {
        borderTopLeftRadius: 0,
        borderTopRightRadius: r,
        borderBottomLeftRadius: 0,
        borderBottomRightRadius: r,
      }
    case 'middle':
      return {
        borderTopLeftRadius: 0,
        borderTopRightRadius: 0,
        borderBottomLeftRadius: 0,
        borderBottomRightRadius: 0,
      }
    default:
      return {
        borderTopLeftRadius: r,
        borderTopRightRadius: r,
        borderBottomLeftRadius: r,
        borderBottomRightRadius: r,
      }
  }
}

/**
 * An icon slot: a name from ./icon (sized + colored per state by the
 * component) or a caller-built element (caller owns size and color).
 */
export type FieldIcon = IconSource | JSX.Element

export interface TextFieldProps {
  /**
   * "outlined" (default, transparent with a border) or "filled" (surface
   * container fill with a bottom indicator).
   */
  variant?: TextFieldVariant
  /**
   * Floating label. Always visible: it rests in the middle of the field and
   * moves to the top when the field is selected or populated. Hub
   * guidelines: every text field should have one.
   */
  label?: string
  /**
   * What screen readers read for the input. Defaults to the `label`. nsh
   * has no label-for association (the visible label is a separate text,
   * hidden from the tree), so the input carries the name at all times.
   */
  accessibilityLabel?: string
  /** The controlled text. */
  value: string
  /** Called with the next text on every edit. */
  onChange?: (e: { value: string }) => void
  /**
   * Hint in the input line after the label has floated, while the value
   * is still empty. It does not replace the label.
   */
  placeholder?: string
  /**
   * Leading icon: a name from ./icon (colored per state) or an element
   * (caller owns its color).
   */
  leadingIcon?: FieldIcon
  /**
   * Trailing icon: a name from ./icon (colored per state) or an element.
   * An INTERACTIVE trailing icon needs its own press host — an element
   * with a role="button" child works; the hub's a11y rules ask for a
   * function label ("Show password").
   */
  trailingIcon?: FieldIcon
  /**
   * Static text before the input (e.g. a currency symbol) — the hub's
   * input-text.prefix rows.
   */
  prefix?: string
  /** The prefix's spoken name (e.g. "US dollars" for "$"). */
  prefixLabel?: string
  /** Static text after the input (e.g. a unit or email domain). */
  suffix?: string
  /** The suffix's spoken name (e.g. "email domain"). */
  suffixLabel?: string
  /**
   * Character counter: renders "n / max" after the supporting text with
   * the supporting-text colors and a "character count" accessibility
   * label. Display-only — input is NOT capped.
   */
  maxChars?: number
  /**
   * Multi-line input (the hub's growing configuration; the container
   * grows past its 56dp minimum).
   */
  multiline?: boolean
  /**
   * With `multiline`, a fixed text-area height in text rows: the Input gets
   * a fixed height and scrolls its text vertically instead of growing.
   */
  rows?: number
  /**
   * Secure entry: the Input primitive's `masked` channel hides the text
   * (one engine-drawn bullet per character). SecureTextField builds on
   * it; plain fields rarely need it directly.
   */
  masked?: boolean
  /**
   * Mirror of the field's focus (the base Input's onFocus/onBlur) — the
   * hook a connected-fields group uses to coordinate the shared outline,
   * or a caller's own focus chrome.
   */
  onFocusChange?: (focused: boolean) => void
  /**
   * Which slice of a joined (connected-fields) group this field draws:
   * the outer corners round per position and the shared seam stays
   * straight — the two neighboring edge strokes overlap into the one
   * divider line. undefined = a standalone field.
   */
  connected?: ConnectedEdge
  /**
   * Overrides the state the outlined border resolves from (the Canvas
   * path's color and width ONLY — label, input, caret and the rest stay
   * per-field). A connected group passes the coordinated state so the
   * shared outline reads as one control. Filled fields ignore it (no
   * outline exists).
   */
  outlineState?: TextFieldColorState
  /**
   * Error state: error-colored label, indicator/outline, trailing icon
   * and supporting text; error+hover shifts to on-error-container.
   */
  error?: boolean
  /** Blocks edits and focus, and applies the disabled rows. */
  disabled?: boolean
  /**
   * Read-only: keeps the enabled colors, focus and selection, and makes the
   * Input non-editable. nsh has no `aria-readonly`; the Input's accessible
   * name is suffixed ", read-only" and the hint is "Read-only" (the honest
   * channel; see the family report).
   */
  readOnly?: boolean
  /** Opt-in denser geometry (default unchanged; dense = 48dp/4dp). */
  density?: TextFieldDensity
  /**
   * Receives the base input's node for imperative calls — `node.focus()` /
   * `node.blur()` (jsx-and-components.md §Refs) — to focus the field
   * programmatically.
   */
  inputRef?: (node: InputRef) => void
  /**
   * Focuses the field natively when it first appears (the base `Input`'s
   * `autoFocus`, forwarded).
   */
  autoFocus?: boolean
  /**
   * Helper text below the field; in error it reads the error colors
   * (the hub: the error message displays as supporting text).
   */
  supportingText?: string
  /**
   * Extra classes, merged after the component's own (layout only —
   * visual overrides go through `style`).
   */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

/* ═══════════════════════════════════════════════════════════════════════
 * The non-token layout measurements (the hub's two measurements tables).
 * Token rows — container height/shape, icon sizes, outline/indicator widths,
 * typography — live in ./tokens.ts.
 * ═══════════════════════════════════════════════════════════════════════ */

/** Left/right padding without icons, with icons, and between icons and text. */
const H_PADDING_NO_ICONS = 16
const H_PADDING_WITH_ICONS = 12
const ICON_TEXT_GAP = 16
/** The filled table's 'Top/bottom padding 8dp'. */
const VERTICAL_PADDING = 8

/**
 * The fixed text-area height: the requested rows at the input's line height
 * plus the field's vertical padding. Pure and independently testable.
 */
export function textAreaHeight(lineHeight: number, rows: number, verticalPadding: number): number {
  const n = Number.isFinite(rows)
    ? Math.max(1, Math.floor(rows))
    : 1
  return n * lineHeight + 2 * verticalPadding
}
/** Centers the idle label slot in the 56dp box: (56 − 16)/2 − 8. */
const LABEL_IDLE_SHIFT = 12
/** The label slot sits in flow permanently, so the input row counter-shifts. */
const ROW_IDLE_SHIFT = 8
/** Supporting row: 4dp top padding, 16dp counter gap, 16dp side padding. */
const SUPPORTING_TOP_PADDING = 4
const COUNTER_GAP = 16
const SUPPORTING_H_PADDING = 16
/** 'Left/right padding populated label text 4dp' (also the outline cutout pad). */
const NOTCH_PADDING = 4
/**
 * Password visibility press box. The glyph stays the trailing-icon 24dp;
 * guidelines Density keeps an operable icon at least 48×48 CSS pixels.
 */
const VISIBILITY_TARGET = 48
/** The floated label straddles the border: its 16dp line centers on the top edge. */
const LABEL_FLOAT_SHIFT = -16

/**
 * The corner radius of a variant's container shape (the hub's extra-small
 * 4dp; the sys tree models `extraSmall`, the filled variant squares its
 * bottom corners because the hub row is `extra-small.top`), squared per the
 * connected edge (joined fields round only their outward corners).
 */
function containerCorners(
  md: BaseTheme,
  variant: TextFieldVariant,
  shape: CornerToken,
  height: number,
  connected?: ConnectedEdge,
): CornerRadii {
  const r = cornerRadiusFrom(md, shape, height)
  const radii = connectedCornerRadii(connected, r)
  // ENGINE per-corner keys (camelCase — vendored nsh-core style.rs
  // BorderTopLeftRadius & co, applied via the style applier; the invented
  // short forms were warned-and-dropped at runtime). split-button.tsx's
  // actions probe asserts computed per-corner radii with these keys.
  return variant === 'outlined'
    ? radii
    : { ...radii, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }
}

/**
 * The state a field resolves through. `disabled` wins over `error`; for
 * enabled fields the interaction follows focus first (focus > hover >
 * rest), with the error groups refined per interaction.
 */
export interface TextFieldColorState {
  focused?: boolean
  hovered?: boolean
  error?: boolean
  disabled?: boolean
}

/**
 * One variant's bound token trees: the two hub sets are independent
 * namespaces, so the component and its tests receive both.
 */
export interface TextFieldTokenSet {
  filled: ComponentTokenTree<FilledTextFieldTokenContract>
  outlined: ComponentTokenTree<OutlinedTextFieldTokenContract>
}

/**
 * Binds BOTH hub namespaces to the nearest theme. A component lookup happens
 * once per mount, so both sets are bound in one place; an unregistered family
 * still resolves its defaults.
 */
function useTextFieldTokens(): TextFieldTokenSet {
  return {
    filled: useCompTokens<FilledTextFieldTokenContract>(
      FILLED_TEXT_FIELD_TOKEN_NAME,
      FILLED_TEXT_FIELD_TOKENS,
    ),
    outlined: useCompTokens<OutlinedTextFieldTokenContract>(
      OUTLINED_TEXT_FIELD_TOKEN_NAME,
      OUTLINED_TEXT_FIELD_TOKENS,
    ),
  }
}

/**
 * The resolved colors + token geometry of one field state — every value the
 * renderer draws. Exported because the headless tests can only read TEXT
 * spans: the fixture binds probe Texts to this same resolver (the checkbox/
 * progress precedent); the CDP probe is the visual cross-check.
 */
export interface TextFieldColors {
  /**
   * The container fill (null for the transparent outlined container).
   * Also the pre-blended `stateLayerBackground(...)` hover input — static.
   */
  container: string | null
  /**
   * The outlined border color (null for filled) — a Canvas `strokeStyle`
   * (JS pre-composition), static.
   */
  outline: string | null
  /** The hub's outline.width: 1dp rest/hover/error/disabled, 3dp focused. */
  outlineWidth: number
  /**
   * The filled bottom indicator color (null for outlined). Consumed only
   * by the indicator View's `backgroundColor`.
   */
  indicator: AnimatedColor | null
  /**
   * The focused indicator's thickness: the hub's
   * `focus.activeIndicator.thickness` (sys focus-indicator thickness) when a
   * theme assigns it, else the hub's active-indicator.height (1dp
   * rest/hover/error(unfocused)/disabled, 2dp focused).
   */
  indicatorHeight: number
  /**
   * The filled hover state-layer color (null on outlined — the hub
   * defines no outlined state-layer rows). Feeds
   * `stateLayerBackground(...)` — static.
   */
  stateLayer: string | null
  /** The resolved sys state-layer opacity for the active interaction. */
  stateLayerOpacity: number
  /** The label Text's `color`. */
  label: AnimatedColor
  /** The input Text's `color`. */
  input: AnimatedColor
  /**
   * The placeholder — the Input's `placeholderColor` channel (declared
   * ColorValue-only in nsh-core), static.
   */
  placeholder: string
  /** The prefix Text's `color`. */
  prefix: AnimatedColor
  /** The suffix Text's `color`. */
  suffix: AnimatedColor
  /** The leading icon — the Icon's static Canvas color. */
  leadingIcon: string
  /** The trailing icon — the Icon/EyeIcon static Canvas color. */
  trailingIcon: string
  /** The supporting text's `color`. */
  supporting: AnimatedColor
  /**
   * The caret color — the Input's `selectionColor` channel (declared
   * ColorValue-only in nsh-core), static.
   */
  caret: string
  /**
   * The hub's container.height (applied as the minimum — multi-line
   * fields grow past it).
   */
  containerHeight: number
  /** The hub's container.shape, resolved through `cornerRadius`. */
  containerShape: CornerToken
  /** Both icon slots' hub size rows (24dp). */
  leadingIconSize: number
  trailingIconSize: number
  /**
   * The label typography row: the idle columns, the populated pair and the
   * derived `type` aggregate (the Text stays in the populated style and the
   * float scales between the two sizes).
   */
  labelType: TextStyle
  labelSize: number
  labelPopulatedSize: number
  labelPopulatedLineHeight: number
  /** The input typography row (also the prefix/suffix row). */
  inputType: TextStyle
  /** The supporting-text typography row (also the counter). */
  supportingType: TextStyle
}

/**
 * The color resolver for a text field state (color.precedence: disabled >
 * error(focused ? error.focus : hovered ? error.hover : error) > focus >
 * hover > rest — androidx's `when` order with the hub's refined groups).
 * The rows are component tokens (./text-field/tokens.ts); the disabled
 * color+opacity pairs are composed with `withAlpha` HERE, so both leaves stay
 * independently overridable. Pure data: call it inside JSX/computed when it
 * must be reactive (each token read is tracked).
 */
export function textFieldColors(
  variant: TextFieldVariant,
  state: TextFieldColorState,
  tokens: TextFieldTokenSet,
): TextFieldColors {
  if (variant === 'outlined') {
    const t = tokens.outlined
    const base = {
      containerHeight: t.container.height(),
      containerShape: t.container.shape(),
      leadingIconSize: t.leadingIcon.size(),
      trailingIconSize: t.trailingIcon.size(),
      labelType: t.labelText.type(),
      labelSize: t.labelText.size(),
      labelPopulatedSize: t.labelText.populated.size(),
      labelPopulatedLineHeight: t.labelText.populated.lineHeight(),
      inputType: t.inputText.type(),
      supportingType: t.supportingText.type(),
    }
    const disabled = state.disabled === true
    const error = state.error === true
    const focused = !disabled && state.focused === true
    const hovered = !disabled && !focused && state.hovered === true
    const outlineColor = disabled
      ? withAlpha(t.disabled.outline.color(), t.disabled.outline.opacity())
      : error
        ? focused
          ? t.error.focus.outline.color()
          : hovered
            ? t.error.hover.outline.color()
            : t.error.outline.color()
        : focused
          ? t.focus.outline.color()
          : hovered
            ? t.hover.outline.color()
            : t.outline.color()
    const outlineWidth = disabled
      ? t.disabled.outline.width()
      : focused
        ? t.focus.outline.width()
        : hovered
          ? t.hover.outline.width()
          : t.outline.width()
    const row = disabled
      ? t.disabled
      : error
        ? focused
          ? t.error.focus
          : hovered
            ? t.error.hover
            : t.error
        : focused
          ? t.focus
          : hovered
            ? t.hover
            : null
    return {
      ...base,
      container: null,
      outline: outlineColor,
      outlineWidth,
      indicator: null,
      indicatorHeight: 0,
      stateLayer: null,
      stateLayerOpacity: 0,
      label: disabled
        ? withAlpha(t.disabled.labelText.color(), t.disabled.labelText.opacity())
        : (row ?? t).labelText.color(),
      input: disabled
        ? withAlpha(t.disabled.inputText.color(), t.disabled.inputText.opacity())
        : (row ?? t).inputText.color(),
      // The hub publishes only the enabled placeholder row; it carries.
      placeholder: t.inputText.placeholder.color(),
      // No disabled prefix/suffix rows exist — the disabled input-text pair
      // is the recorded borrow (the disabled input-text pair).
      prefix: disabled
        ? withAlpha(t.disabled.inputText.color(), t.disabled.inputText.opacity())
        : t.inputText.prefix.color(),
      suffix: disabled
        ? withAlpha(t.disabled.inputText.color(), t.disabled.inputText.opacity())
        : t.inputText.suffix.color(),
      leadingIcon: disabled
        ? withAlpha(t.disabled.leadingIcon.color(), t.disabled.leadingIcon.opacity())
        : (row ?? t).leadingIcon.color(),
      trailingIcon: disabled
        ? withAlpha(t.disabled.trailingIcon.color(), t.disabled.trailingIcon.opacity())
        : (row ?? t).trailingIcon.color(),
      supporting: disabled
        ? withAlpha(t.disabled.supportingText.color(), t.disabled.supportingText.opacity())
        : (row ?? t).supportingText.color(),
      // No disabled caret row — the enabled row carries.
      caret: error && focused
        ? t.error.focus.caret.color()
        : t.caret.color(),
    }
  }

  const t = tokens.filled
  const base = {
    containerHeight: t.container.height(),
    containerShape: t.container.shape(),
    leadingIconSize: t.leadingIcon.size(),
    trailingIconSize: t.trailingIcon.size(),
    labelType: t.labelText.type(),
    labelSize: t.labelText.size(),
    labelPopulatedSize: t.labelText.populated.size(),
    labelPopulatedLineHeight: t.labelText.populated.lineHeight(),
    inputType: t.inputText.type(),
    supportingType: t.supportingText.type(),
  }
  const disabled = state.disabled === true
  const error = state.error === true
  const focused = !disabled && state.focused === true
  const hovered = !disabled && !focused && state.hovered === true
  // Filled has no disabled/error container row — the enabled fill carries.
  const container = disabled
    ? withAlpha(t.disabled.container.color(), t.disabled.container.opacity())
    : t.container.color()
  const indicator = disabled
    ? withAlpha(t.disabled.activeIndicator.color(), t.disabled.activeIndicator.opacity())
    : error
      ? focused
        ? t.error.focus.activeIndicator.color()
        : hovered
          ? t.error.hover.activeIndicator.color()
          : t.error.activeIndicator.color()
      : focused
        ? t.focus.activeIndicator.color()
        : hovered
          ? t.hover.activeIndicator.color()
          : t.activeIndicator.color()
  // md.comp.filled-text-field.focus.active-indicator.thickness is the hub's
  // sys `focus-indicator.thickness` reference — `null` in both pinned
  // snapshots, so the explicit 2dp height row is the default. A theme that
  // ASSIGNS the sys row (or this leaf) is consumed here: an explicit override
  // wins over the height row, and the unassigned null keeps the spec value
  // (no invented number).
  const indicatorHeight = disabled
    ? t.disabled.activeIndicator.height()
    : focused
      ? (t.focus.activeIndicator.thickness() ?? t.focus.activeIndicator.height())
      : hovered
        ? t.hover.activeIndicator.height()
        : t.activeIndicator.height()
  const row = disabled
    ? t.disabled
    : error
      ? focused
        ? t.error.focus
        : hovered
          ? t.error.hover
          : t.error
      : focused
        ? t.focus
        : hovered
          ? t.hover
          : null
  // The hub publishes state-layer rows only for hover and error.hover.
  const layer = !disabled && error && hovered
    ? t.error.hover.stateLayer
    : !disabled && hovered
        ? t.hover.stateLayer
        : null
  return {
    ...base,
    container,
    outline: null,
    outlineWidth: 0,
    indicator,
    indicatorHeight,
    stateLayer: layer?.color() ?? null,
    stateLayerOpacity: layer?.opacity() ?? 0,
    label: disabled
      ? withAlpha(t.disabled.labelText.color(), t.disabled.labelText.opacity())
      : (row ?? t).labelText.color(),
    input: disabled
      ? withAlpha(t.disabled.inputText.color(), t.disabled.inputText.opacity())
      : (row ?? t).inputText.color(),
    // The hub publishes only the enabled placeholder row; it carries.
    placeholder: t.inputText.placeholder.color(),
    // No disabled prefix/suffix rows exist — the disabled input-text pair is
    // the recorded borrow (the disabled input-text pair).
    prefix: disabled
      ? withAlpha(t.disabled.inputText.color(), t.disabled.inputText.opacity())
      : t.inputText.prefix.color(),
    suffix: disabled
      ? withAlpha(t.disabled.inputText.color(), t.disabled.inputText.opacity())
      : t.inputText.suffix.color(),
    leadingIcon: disabled
      ? withAlpha(t.disabled.leadingIcon.color(), t.disabled.leadingIcon.opacity())
      : (row ?? t).leadingIcon.color(),
    trailingIcon: disabled
      ? withAlpha(t.disabled.trailingIcon.color(), t.disabled.trailingIcon.opacity())
      : (row ?? t).trailingIcon.color(),
    supporting: disabled
      ? withAlpha(t.disabled.supportingText.color(), t.disabled.supportingText.opacity())
      : (row ?? t).supportingText.color(),
    caret: error && focused
      ? t.error.focus.caret.color()
      : t.caret.color(),
  }
}

/**
 * Renders an icon slot per the icon contract: a NAME renders as an Icon at
 * the hub's `leading-icon.size` / `trailing-icon.size` token in the state's
 * icon color; an element renders as-is inside the fixed token-sized slot box
 * (escape hatch).
 */
function renderIconSlot(
  spec: FieldIcon | undefined,
  color: string,
  size: number,
): JSX.Element | null {
  if (spec === undefined)
    return null
  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {isIconSource(spec)
        ? (
            <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
          )
        : (
            spec
          )}
    </View>
  )
}

/**
 * The outlined notch geometry for one record: the gap's edges on the
 * top border run. `contentPadding` is the field's horizontal content
 * padding (16/12) — also where the floated label's TEXT sits (guidelines:
 * label text aligns with the input text), so the gap starts 4dp to its
 * left (the hub's populated-label padding; androidx's
 * OutlinedTextFieldInnerPadding). `progress` sweeps the gap open with the
 * float progress (0 = closed); the edges clamp to the field like
 * androidx's coerceAtLeast(0)/coerceAtMost(width). Pure — unit-pinned.
 */
export function notchGeometry(
  contentPadding: number,
  labelWidth: number,
  progress: number,
  fieldWidth: number = Infinity,
): { gapStart: number, gapEnd: number, gapWidth: number } {
  const pad = NOTCH_PADDING
  // A zero-width (unmeasured) label never opens the notch — androidx's
  // `if (labelWidth > 0f)` guard (OutlinedTextField.kt:590).
  const full = labelWidth > 0
    ? Math.max(0, labelWidth + pad * 2)
    : 0
  const gapEnd = Math.min(
    Math.max(0, Math.min(contentPadding - pad, fieldWidth)) + full * Math.max(0, Math.min(1, progress)),
    fieldWidth,
  )
  const gapStart = Math.max(0, Math.min(contentPadding - pad, fieldWidth))
  return { gapStart, gapEnd, gapWidth: gapEnd - gapStart }
}

/** The hub's trailing error icon (circle + exclamation), drawn locally. */
function ErrorIcon(props: { size: number, color: string, testID?: string }) {
  return (
    <View
      // accessibility.md: an icon with no actionable role is named "Error".
      accessibilityLabel="Error"
      testID={props.testID}
      style={{
        pointerEvents: 'none',
        width: props.size,
        height: props.size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Canvas
        style={{ width: props.size, height: props.size }}
        draw={(cx) => {
          const scale = props.size / 24
          cx.scale(scale, scale)
          cx.strokeStyle = props.color
          cx.lineWidth = 2
          cx.lineCap = 'round'
          cx.beginPath()
          cx.arc(12, 12, 9, 0, Math.PI * 2)
          cx.stroke()
          cx.beginPath()
          cx.moveTo(12, 7)
          cx.lineTo(12, 13.5)
          cx.stroke()
          cx.beginPath()
          cx.arc(12, 17, 1.25, 0, Math.PI * 2)
          cx.fillStyle = props.color
          cx.fill()
        }}
      />
    </View>
  )
}

/**
 * The MD3 text field: a labeled text input in the outlined and filled
 * variants, with prefix/suffix, character counter and multi-line
 * configurations. See the header for sources and deviations.
 */
export function TextField(props: TextFieldProps) {
  /**
   * The field's own component tokens (both hub namespaces), bound to the
   * nearest theme. Bound here, in the body, because a context lookup happens
   * once; an UNREGISTERED field still resolves its defaults.
   */
  const tokens = useTextFieldTokens()
  // The reading scope for the label's spring (sys.motion.spring overrides).
  const md = useMaterialTheme()
  const focused = signal(false)
  const hovered = signal(false)
  // The measured advance width of the label text (onLayout) — sizes the
  // outlined notch (androidx measures the label for its cutout the same
  // way, internal/TextFieldImpl.kt:275-277).
  const labelWidth = signal(0)
  // Floating = focused or populated (the hub's "label text in populated
  // field" anatomy; focus shows the populated form).
  const floating = () => focused() || props.value !== ''
  const outlined = () => (props.variant ?? 'outlined') === 'outlined'
  const variant = () => (outlined()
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

  // accessibility.md §Labeling elements: "When there is an error, 'alert' is
  // applied to the role and the error message to the text label." nsh's
  // AccessibilityState has no `invalid` member
  // (crates/nsh-core/src/props.rs AccessibilityState), so the error cannot be
  // a state: the message takes the `alert` role (Android reads the role
  // description; iOS has no alert trait — native_view.rs `traits`), and a NEW
  // message is announced — the channel a screen reader hears when the error
  // appears while the field is not the focused element. The first pass only
  // records the mount state: a field mounted in error already has its message
  // in the reading order.
  let lastErrorText: string | undefined
  effect(() => {
    const text = props.error === true
      ? (props.supportingText ?? '')
      : ''
    const previous = lastErrorText
    lastErrorText = text
    if (previous === undefined || text === '' || text === previous)
      return
    announce(text)
  })

  // All drawn colors, re-resolved on theme/appearance/state/interaction
  // changes (the computed tracks the signals AND the reactive props).
  const colors = computed(() =>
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
  // The SHARED-outline resolution: a connected group passes the
  // coordinated border state (any-child focus/error) and the Canvas path
  // resolves from it, so the joined ring reads as one control. Standalone
  // fields resolve from their own colors.
  const borderColors = () =>
    props.outlineState
      ? textFieldColors('outlined', props.outlineState, tokens)
      : colors()

  // The label's motion progress: 0 = idle (centered in the field), 1 =
  // floating at the top. A spring, not a fixed-duration timing: a new
  // animation continues the value's velocity (animation.md), so rapid
  // focus/blur taps reverse mid-flight; the fast-effects spring is what
  // ./motion reserves for brief indicator moves (the hub sets define no
  // motion rows).
  // Skipped entirely without a label: t then never leaves 0, so every
  // binding below rests at its idle value and the row keeps the
  // label-less layout.
  const t = createAnimatedValue(0)
  effect(() => {
    if (props.label == null)
      return
    void springTo(
      t,
      floating()
        ? 1
        : 0,
      springPresetFrom(md, 'fastEffects'),
    )
  })
  // Idle → floating: the label starts +12px down (centered in the 56dp
  // box) and rises to STRADDLE the border line: −16 puts its body-small
  // line (16) centered on the top edge (−8..8), inside the notch the
  // canvas cuts for it, scaling from the idle body-large size down to
  // the floated body-small size (an approximation in kind of the
  // font-size step — exact at both rests). The label stays opaque the
  // whole way (guidelines: label text is always visible). A custom
  // placeholder fades in on the input line as the label leaves it.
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
  // The input row counter-shifts by HALF the label's 16px slot (the
  // legacy derivation kept): with the slot permanently in flow,
  // justify-center would center [slot + row] and leave the row 8px lower
  // at idle and 8px higher while floating than the pre-animation layout;
  // shifting the row by −slot/2 while idle restores both rests exactly
  // (8 + 16 + 24 + 8 = 56 floated, the row centered idle). A getter:
  // label-less fields must apply no transform at all (reactivity.md —
  // props are read where used).
  const rowShift = t.interpolate({
    inputRange: [0, 1],
    outputRange: [-ROW_IDLE_SHIFT, 0],
  })
  const rowStyle = () =>
    props.label != null
      ? {
          transform: [
            { translateY: rowShift },
          ],
        }
      : undefined

  // Horizontal padding: 12 with icons, 16 without (the measurements
  // table); vertical padding 8 both sides (the 56dp arithmetic).
  const hPadding = () =>
    hasIcons()
      ? H_PADDING_WITH_ICONS
      : H_PADDING_NO_ICONS
  // A custom placeholder belongs on the input line only after the label
  // has left it. While idle the label occupies that line, so the hint
  // stays mounted at opacity 0 and fades in with the float.
  const showPlaceholderHint = () =>
    props.label != null
    && props.placeholder != null
    && props.placeholder !== ''
    && props.placeholder !== props.label
    && props.value === ''

  // The label Text itself stays in the POPULATED body-small style at every
  // rest — the idle body-large row is the scale transform's start, which
  // re-rasterizes the text at the real 16px at rest; swapping the style
  // itself would snap mid-flight. Both the column-derived `type` aggregate
  // and the populated size/line-height rows are consumed here.
  const labelTextStyle = () => ({
    ...colors().labelType,
    fontSize: colors().labelPopulatedSize,
    lineHeight: colors().labelPopulatedLineHeight,
  })

  return (
    <View testID={props.testID} class={`self-stretch ${props.class ?? ''}`} style={props.style}>
      <View
        disabled={props.disabled}
        testID={props.testID != null
          ? `${props.testID}-field`
          : undefined}
        onMouseEnter={() => {
          if (!props.disabled)
            hovered.set(true)
        }}
        onMouseLeave={() => hovered.set(false)}
        style={[
          {
            position: 'relative',
            minHeight: containerHeight(),
            paddingLeft: hPadding(),
            paddingRight: hPadding(),
            paddingTop: verticalPadding(),
            paddingBottom: verticalPadding(),
            justifyContent: 'center',
            ...containerCorners(
              md,
              variant(),
              colors().containerShape,
              containerHeight(),
              props.connected,
            ),
            backgroundColor: colors().container ?? undefined,
            transitionProperty: 'backgroundColor',
            ...springTransition(springFrom(md, 'fastEffects'), bezierFrom(md, 'standard')),
          },
        ]}
        hoverStyle={
          // The filled hover state layer: a flat pre-blend on the
          // container itself (stateLayerBackground) — never an overlay
          // child (CONVENTIONS ruling). The outlined variant has NO
          // state-layer rows; its hover rides the outline/label colors.
          !outlined() && colors().container != null && colors().stateLayer != null
            ? {
                backgroundColor: stateLayerBackground(
                  colors().container!,
                  colors().stateLayer!,
                  colors().stateLayerOpacity,
                ),
              }
            : undefined
        }
      >
        {outlined()
          ? (
        // The outlined border: ONE Canvas-drawn segmented path carrying
        // every state row (rest 1dp on-surface(outline), hover 1dp
        // on-surface, focus 3dp primary, error colors, disabled on-surface
        // @0.12) WITH the measured label notch — a stroke-width change
        // redraws, it never reflows. A connected group overrides the
        // state the path resolves from (borderColors — the shared ring
        // reads as one control); the notch sweep rides CanvasNumber
        // nodes derived from the float spring, so the platform animates
        // the gap natively, per frame, without re-running this draw
        // (canvas.md 'Driving drawings with animated values'). The
        // stroke centers on the path (inset = width/2), so the outer
        // edge hugs the bounds and the corner radius shrinks by the
        // inset to keep the hub's 4dp outer radius; a connected edge
        // squares its seam-side corners (its neighbor's mirror edge
        // overlaps it into the one divider stroke).
              <Canvas
                style={{
                  pointerEvents: 'none',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                }}
                draw={(cx, { width, height }) => {
                  const bc = borderColors()
                  const sw = bc.outlineWidth
                  const inset = sw / 2
                  const corners = connectedCornerRadii(
                    props.connected,
                    Math.max(0, cornerRadiusFrom(md, colors().containerShape, containerHeight()) - inset),
                  )
                  // The full-open gap (progress 1); the sweep animates gapEnd.
                  const { gapStart, gapEnd } = notchGeometry(hPadding(), labelWidth(), 1, width)
                  const sweepEnd = t.interpolate({
                    inputRange: [0, 1],
                    outputRange: [gapStart, gapEnd],
                  })
                  const x0 = inset
                  const x1 = width - inset
                  const y0 = inset
                  const y1 = height - inset
                  cx.beginPath()
                  // From the gap's trailing (right) edge clockwise around the
                  // field back to its leading edge. At t = 0 both edges meet
                  // (gapStart) and the path is the complete border. A squared
                  // (seam) corner is a plain lineTo.
                  cx.moveTo(sweepEnd, y0)
                  cx.lineTo(x1 - corners.borderTopRightRadius, y0)
                  if (corners.borderTopRightRadius > 0)
                    cx.arcTo(x1, y0, x1, y0 + corners.borderTopRightRadius, corners.borderTopRightRadius)
                  cx.lineTo(x1, y1 - corners.borderBottomRightRadius)
                  if (corners.borderBottomRightRadius > 0)
                    cx.arcTo(x1, y1, x1 - corners.borderBottomRightRadius, y1, corners.borderBottomRightRadius)
                  cx.lineTo(x0 + corners.borderBottomLeftRadius, y1)
                  if (corners.borderBottomLeftRadius > 0)
                    cx.arcTo(x0, y1, x0, y1 - corners.borderBottomLeftRadius, corners.borderBottomLeftRadius)
                  cx.lineTo(x0, y0 + corners.borderTopLeftRadius)
                  if (corners.borderTopLeftRadius > 0)
                    cx.arcTo(x0, y0, x0 + corners.borderTopLeftRadius, y0, corners.borderTopLeftRadius)
                  cx.lineTo(gapStart, y0)
                  cx.strokeStyle = bc.outline ?? 'transparent'
                  cx.lineWidth = sw
                  cx.stroke()
                }}
              />
            )
          : (
        // The filled bottom active indicator: 1dp idle/hover,
        // 2dp focused/error-focus, on-surface @0.38 disabled; error
        // recolors WITHOUT thickening (androidx thickness rule). The
        // bottom-anchored absolute line's height change moves no layout.
              <View
                style={{
                  pointerEvents: 'none',
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: colors().indicatorHeight,
                  backgroundColor: colors().indicator ?? undefined,
                  transitionProperty: 'backgroundColor, height',
                  ...springTransition(springFrom(md, 'fastEffects'), bezierFrom(md, 'standard')),
                  // The active-indicator underline grows in height — spatial.
                  ...noTransitionWhenReduced(),
                }}
              />
            )}
        {/* The floating label is PERMANENT — no hard cut (checkbox.tsx's
            "always in the tree" precedent). The wrapper carries the
            animated transform + the slot height; the Text inside stays in
            the populated body-small token style (the idle body-large size
            is the scale transform's start — exact at both rests).
            transform-origin top left: M3 labels anchor their leading edge
            while floating. pointerEvents none: the label sits over the
            input line while idle and must not take the press. */}
        {props.label != null
          ? (
              <View
                // The visible label is the field's NAME, not a second element:
                // the Input already carries it ("The accessibility label for a
                // text field is the same as the text field label") — leaving
                // this Text exposed made screen readers stop on the label and
                // then on the field with the same words.
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={{
                  pointerEvents: 'none',
                  // Above the input line: the idle label occupies that line,
                  // and the floated label sits in the outline notch.
                  zIndex: 1,
                  height: colors().labelPopulatedLineHeight,
                  opacity: 1,
                  transformOrigin: 'top left',
                  transform: [
                    { translateY: labelShift },
                    { scale: labelScale },
                  ],
                }}
              >
                <Text
                  onLayout={({ bounds: b }) => labelWidth.set(b.size.width)}
                  style={[
                    labelTextStyle(),
                    { color: colors().label },
                  ]}
                >
                  {props.label}
                </Text>
              </View>
            )
          : null}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            columnGap: ICON_TEXT_GAP,
            // Spread (not `transform:`): the helper already returns the
            // { transform: […] } fragment (or undefined for label-less
            // fields) — a nested key would double-wrap.
            ...rowStyle(),
          }}
        >
          {renderIconSlot(props.leadingIcon, colors().leadingIcon, colors().leadingIconSize)}
          {props.prefix != null
            ? (
                <Text
                  accessibilityLabel={props.prefixLabel}
                  style={[
                    colors().inputType,
                    { color: colors().prefix, flexShrink: 0 },
                  ]}
                >
                  {props.prefix}
                </Text>
              )
            : null}
          <View style={{
            flex: 1,
            minWidth: 0,
            flexDirection: 'row',
            alignItems: 'center',
          }}
          >
            <Input
              // Always a function: the compiler writes anything a ref is not
              // (a signal or a function) back into `props`, which is read-only.
              ref={node => props.inputRef?.(node)}
              autoFocus={props.autoFocus}
              testID={props.testID != null
                ? `${props.testID}-input`
                : undefined}
              value={props.value}
              onChange={props.onChange}
              // Web's textbox name falls back to the DOM placeholder. The
              // visible label is a separate text, so a labeled field keeps
              // its name in this channel and paints it transparent — a
              // custom hint is the overlay below, not a second label.
              placeholder={props.label != null
                ? inputAccessibilityLabel()
                : props.placeholder}
              accessibilityLabel={inputAccessibilityLabel()}
              accessibilityHint={props.readOnly ? 'Read-only' : undefined}
              disabled={props.disabled}
              readonly={props.readOnly === true || props.disabled}
              multiline={props.multiline}
              scrollbar={textAreaHeightPx() !== undefined
                ? true
                : undefined}
              masked={props.masked}
              onFocus={() => {
                focused.set(true)
                props.onFocusChange?.(true)
              }}
              onBlur={() => {
                focused.set(false)
                props.onFocusChange?.(false)
              }}
              style={[
                colors().inputType,
                {
                  minWidth: 0,
                  flex: 1,
                  color: colors().input,
                  placeholderColor: props.label != null
                    ? 'transparent'
                    : colors().placeholder,
                  // The caret rides the selection channel (the hub's
                  // caret.color: primary; error.focus → error).
                  selectionColor: colors().caret,
                  ...(props.multiline
                    ? { textAlignVertical: 'top' as const }
                    : {}),
                  ...(textAreaHeightPx() !== undefined
                    ? {
                        height: textAreaHeightPx(),
                      }
                    : {}),
                },
              ]}
            />
            {showPlaceholderHint()
              ? (
                  <View
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                    style={{
                      pointerEvents: 'none',
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: 0,
                      bottom: 0,
                      justifyContent: props.multiline ? 'flex-start' : 'center',
                      opacity: placeholderOpacity,
                    }}
                  >
                    <Text
                      style={[
                        colors().inputType,
                        { color: colors().placeholder },
                      ]}
                    >
                      {props.placeholder}
                    </Text>
                  </View>
                )
              : null}
          </View>
          {props.suffix != null
            ? (
                <Text
                  accessibilityLabel={props.suffixLabel}
                  style={[
                    colors().inputType,
                    { color: colors().suffix, flexShrink: 0 },
                  ]}
                >
                  {props.suffix}
                </Text>
              )
            : null}
          {props.trailingIcon !== undefined
            ? renderIconSlot(props.trailingIcon, colors().trailingIcon, colors().trailingIconSize)
            : props.error === true
              ? (
                  <ErrorIcon
                    size={colors().trailingIconSize}
                    color={colors().trailingIcon}
                    testID={props.testID != null
                      ? `${props.testID}-error-icon`
                      : undefined}
                  />
                )
              : null}
        </View>
      </View>
      {/* The supporting row: helper text + character counter, 4dp top
          padding, 16dp between (the measurements table); both share the
          supporting-text rows — in error the whole row reads error
          (androidx themes the counter with the supporting color). */}
      {hasSupportingRow()
        ? (
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                columnGap: COUNTER_GAP,
                marginTop: SUPPORTING_TOP_PADDING,
                paddingLeft: SUPPORTING_H_PADDING,
                paddingRight: SUPPORTING_H_PADDING,
              }}
            >
              {props.supportingText != null
                ? (
                    <Text
                      // In error this Text IS the error message (the hub: "the
                      // error message displays as supporting text"), so it is
                      // the alert the a11y page asks for.
                      role={props.error === true
                        ? 'alert'
                        : undefined}
                      style={[
                        colors().supportingType,
                        { color: colors().supporting, flexShrink: 1 },
                      ]}
                    >
                      {props.supportingText}
                    </Text>
                  )
                : null}
              {props.maxChars != null
                ? (
                    <Text
                      testID={props.testID != null
                        ? `${props.testID}-counter`
                        : undefined}
                      accessibilityLabel={`character count ${props.value.length} of ${props.maxChars}`}
                      style={[
                        colors().supportingType,
                        {
                          color: colors().supporting,
                          flexShrink: 0,
                          // Trailing edge even when this is the row's only
                          // child (specs: the counter sits opposite the
                          // supporting text, and alone it stays at the end).
                          marginLeft: 'auto',
                        },
                      ]}
                    >
                      {`${props.value.length} / ${props.maxChars}`}
                    </Text>
                  )
                : null}
            </View>
          )
        : null}
    </View>
  )
}

/* ═══════════════════════════════════════════════════════════════════════
 * SecureTextField — the password field (androidx SecureTextField.kt
 * contract: masked entry, single line, a visibility toggle the m3 a11y
 * page requires to name its function).
 * ═══════════════════════════════════════════════════════════════════════ */

/**
 * The visibility glyphs on the house 24-grid (stroke 2, round caps — the
 * ./icon drawing contract; that set carries no eye and is outside this
 * file's change surface): an almond eye with a filled pupil, struck
 * through while the text hides.
 */
function drawEye(cx: CanvasRenderingContext2D, open: boolean) {
  cx.beginPath()
  cx.moveTo(2.5, 12)
  cx.bezierCurveTo(5.5, 7.2, 18.5, 7.2, 21.5, 12)
  cx.bezierCurveTo(18.5, 16.8, 5.5, 16.8, 2.5, 12)
  cx.closePath()
  cx.stroke()
  cx.beginPath()
  cx.arc(12, 12, 2.6, 0, Math.PI * 2)
  cx.fill()
  if (!open) {
    cx.beginPath()
    cx.moveTo(4.5, 4.5)
    cx.lineTo(19.5, 19.5)
    cx.stroke()
  }
}

/**
 * A visibility icon sized and colored like a resolver-drawn name icon
 * (the same Canvas mechanics as ./icon's renderer).
 */
function EyeIcon(props: { open: boolean, size: number, color: string }) {
  return (
    <Canvas
      style={{ width: props.size, height: props.size }}
      draw={(cx) => {
        const scale = props.size / 24
        cx.scale(scale, scale)
        cx.strokeStyle = props.color
        cx.fillStyle = props.color
        cx.lineWidth = 2
        cx.lineCap = 'round'
        cx.lineJoin = 'round'
        drawEye(cx, props.open)
      }}
    />
  )
}

export interface SecureTextFieldProps extends Omit<TextFieldProps, 'trailingIcon' | 'multiline'> {
  /**
   * Whether the text displays. CONTROLLED when given; otherwise an
   * internal signal starts hidden and the visibility toggle flips it.
   */
  visible?: boolean
  /** Called with the next visibility after a toggle press. */
  onVisibleChange?: (visible: boolean) => void
  /**
   * What screen readers read while the text hides — the hub a11y page's
   * function label, defaulting to "Show password"; override for other
   * secure-content kinds.
   */
  showLabel?: string
  /**
   * What screen readers read while the text displays (default "Hide
   * password").
   */
  hideLabel?: string
}

/**
 * The MD3 password field: a TextField with the value on the Input
 * primitive's `masked` channel, single line only, and the trailing slot
 * owned by the visibility toggle — a press host whose accessibility label
 * names the function ("Show password" hidden / "Hide password" visible,
 * the hub text-fields a11y rule). The toggle's eye recolors through the
 * resolver's trailing-icon rows via the field's focus mirror and its own
 * hover host. The type omits `multiline` (androidx
 * TextFieldLineLimits.SingleLine) and `trailingIcon` (the slot is taken).
 * Androidx also disables cut/copy/drag and sets KeyboardType.Password for
 * the IME — nsh has no password keyboard type and no per-field context
 * menu gating (the engine's masked editing already withholds the text
 * from selection surfaces); recorded, not claimed.
 */
export function SecureTextField(props: SecureTextFieldProps) {
  /**
   * The field's own component tokens (both hub namespaces) for the eye's
   * per-state trailing-icon color and its size row.
   */
  const tokens = useTextFieldTokens()
  const internalVisible = signal(false)
  const visible = () => props.visible ?? internalVisible()
  const toggle = () => {
    const next = !visible()
    internalVisible.set(next)
    props.onVisibleChange?.(next)
  }
  // Focus/hover tracking so the toggle rides the trailing-icon rows (the
  // element contract would otherwise fix the color at the caller's).
  const focused = signal(false)
  const hovered = signal(false)
  const variant = () => (props.variant ?? 'outlined') as TextFieldVariant
  const iconColor = () =>
    textFieldColors(
      variant(),
      {
        focused: focused(),
        hovered: hovered(),
        error: props.error,
        disabled: props.disabled,
      },
      tokens,
    ).trailingIcon
  const iconSize = () =>
    variant() === 'outlined'
      ? tokens.outlined.trailingIcon.size()
      : tokens.filled.trailingIcon.size()

  return (
    <TextField
      {...props}
      // The toggle owns masking: hidden text rides the Input `masked`
      // channel (web draws it as a password field). Revealing clears it.
      masked={!visible()}
      trailingIcon={(
        <View
          role="button"
          disabled={props.disabled}
          onPress={props.disabled ? undefined : toggle}
          accessibilityLabel={
            visible()
              ? (props.hideLabel ?? 'Hide password')
              : (props.showLabel ?? 'Show password')
          }
          testID={props.testID != null
            ? `${props.testID}-visibility`
            : undefined}
          onMouseEnter={() => {
            if (!props.disabled)
              hovered.set(true)
          }}
          onMouseLeave={() => hovered.set(false)}
          style={{
            // Border box is the 48dp target; the negative margin keeps the
            // 24dp slot, so the field's 56dp row does not grow. The glyph
            // stays 24, centered.
            width: VISIBILITY_TARGET,
            height: VISIBILITY_TARGET,
            margin: (iconSize() - VISIBILITY_TARGET) / 2,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <EyeIcon open={visible()} size={iconSize()} color={iconColor()} />
        </View>
      )}
      multiline={undefined}
      onFocusChange={(next) => {
        focused.set(next)
        props.onFocusChange?.(next)
      }}
    />
  )
}

/* ═══════════════════════════════════════════════════════════════════════
 * ConnectedTextFields — the m3 page's connected-fields composition: N
 * outlined fields joined under one shared outline. The pinned snapshot
 * carries no token rows for it (image-only composition), so the values
 * re-resolve the standard outlined rows and the deltas live in the
 * header, not in claims of compliance.
 * ═══════════════════════════════════════════════════════════════════════ */

export interface ConnectedTextFieldsProps {
  /**
   * The joined fields, laid out edge-to-edge with an equal width share.
   * The group forces `variant: "outlined"`, squares the seam corners and
   * drops each field's `supportingText`/`maxChars` (the helper row would
   * break the shared box — put helper text outside the group).
   *
   * Read once, as the group's composition: a field that follows caller state
   * carries getters (`{ get value() { return amount() } }`), which stay live
   * through the spread; plain values are the field's seed.
   */
  fields: TextFieldProps[]
  testID?: string
  /** Layout-only classes for the group row. */
  class?: string
  /** Extra style, merged over the group's own (wins). */
  style?: any
}

/**
 * Joins outlined fields into one control: each field keeps its Canvas
 * border (`connected` squares its seam corners, so the neighboring edge
 * strokes overlap into the one divider line) and the group coordinates
 * the BORDER state — focus or error in any field restyles the whole ring
 * (`outlineState`), while labels, inputs and carets stay per-field.
 * Disabled is only coordinated when every field is disabled (a mixed
 * group keeps the interactive border; the disabled fields still dim their
 * own content).
 */
export function ConnectedTextFields(props: ConnectedTextFieldsProps) {
  const focusCount = signal(0)
  /**
   * The array is the composition's DECLARATION, read once (a component body
   * runs once per mount). Reading it again in the children below would rebuild
   * every field whenever a getter inside it re-evaluated (a caller's
   * `fields={[{ value: amount() }]}` array re-reads `amount`), which drops the
   * input holding the keyboard focus mid-edit. A field that must follow caller
   * state carries its own getter (`{ get value() { return amount() } }`): the
   * spread keeps getters and TextField's `bindProp`s re-read them.
   */
  const fields = props.fields
  // The ring's state stays LIVE (a caller flipping `error`/`disabled` restyles
  // it): this read feeds the fields' draw bindings, never the children list.
  const outlineState = (): TextFieldColorState => ({
    focused: focusCount() > 0,
    error: props.fields.some(f => f.error === true),
    disabled: props.fields.every(f => f.disabled === true),
  })
  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        { flexDirection: 'row', alignItems: 'stretch' },
        props.style,
      ]}
    >
      {fields.map((field, i) => {
        const count = fields.length
        const edge: ConnectedEdge | undefined
          = count <= 1
            ? undefined
            : i === 0
              ? 'start'
              : i === count - 1
                ? 'end'
                : 'middle'
        return (
          <TextField
            {...field}
            variant="outlined"
            supportingText={undefined}
            maxChars={undefined}
            connected={edge}
            outlineState={outlineState()}
            onFocusChange={next => focusCount.set(focusCount() + (next
              ? 1
              : -1))}
            style={[
              { flex: 1 },
              field.style,
            ]}
          />
        )
      })}
    </View>
  )
}
