/**
 * MD3 text fields: `TextField` (outlined default / filled), `SecureTextField` and the
 * `ConnectedTextFields` composition.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {TextField,OutlinedTextField,SecureTextField}.kt
 * - .agents/skills/material-3/references/androidx-material3/internal/TextFieldImpl.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Filled,Outlined}TextFieldTokens.kt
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

/** Opt-in density; default keeps the 56dp geometry. */
export type TextFieldDensity = 'default' | 'dense'

/** A field's position in a joined group: first rounds its left corners, last its right, middle none. */
export type ConnectedEdge = 'start' | 'middle' | 'end'

/** Per-corner radii of one field box (the engine's camelCase style keys). */
export interface CornerRadii {
  borderTopLeftRadius: number
  borderTopRightRadius: number
  borderBottomLeftRadius: number
  borderBottomRightRadius: number
}

/** The per-corner radii a connected edge gets from a base radius r. */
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

/** An icon slot: a name from ./icon (sized and coloured by the field) or a caller element. */
export type FieldIcon = IconSource | JSX.Element

export interface TextFieldProps {
  /** "outlined" (default, border only) or "filled" (container fill plus bottom indicator). */
  variant?: TextFieldVariant
  /** Floating label: rests in the field, moves to the top when selected or populated. */
  label?: string
  /**
   * Screen-reader name for the input; defaults to `label`. nsh has no label-for association, so
   * the input carries the name itself.
   */
  accessibilityLabel?: string
  /** The controlled text. */
  value: string
  /** Called with the next text on every edit. */
  onChange?: (e: { value: string }) => void
  /** Hint on the input line once the label floats, while the value is still empty. */
  placeholder?: string
  /** Leading icon: a name from ./icon (coloured per state) or a caller element. */
  leadingIcon?: FieldIcon
  /**
   * Trailing icon: a name from ./icon or a caller element. An interactive one needs its own press
   * host with a function label ("Show password").
   */
  trailingIcon?: FieldIcon
  /** Static text before the input (e.g. a currency symbol). */
  prefix?: string
  /** The prefix's spoken name (e.g. "US dollars" for "$"). */
  prefixLabel?: string
  /** Static text after the input (e.g. a unit or email domain). */
  suffix?: string
  /** The suffix's spoken name (e.g. "email domain"). */
  suffixLabel?: string
  /** Character counter "n / max" after the supporting text. Display-only — input is NOT capped. */
  maxChars?: number
  /** Multi-line input; the container grows past its 56dp minimum. */
  multiline?: boolean
  /** With `multiline`, a fixed height in text rows: the input scrolls instead of growing. */
  rows?: number
  /** Secure entry: the Input's `masked` channel hides the text. */
  masked?: boolean
  /** Mirrors the field's focus; a connected group uses it to coordinate the shared outline. */
  onFocusChange?: (focused: boolean) => void
  /** Which slice of a joined group this field draws; undefined = a standalone field. */
  connected?: ConnectedEdge
  /**
   * Overrides the state the outlined border resolves from (colour and width only); a connected
   * group passes the coordinated state. Filled fields ignore it.
   */
  outlineState?: TextFieldColorState
  /** Error state: error-coloured label, outline/indicator, trailing icon and supporting text. */
  error?: boolean
  /** Blocks edits and focus, and applies the disabled rows. */
  disabled?: boolean
  /**
   * Read-only: enabled colours, focus and selection, but no edits. nsh has no `aria-readonly`, so
   * the accessible name is suffixed ", read-only" and the hint is "Read-only".
   */
  readOnly?: boolean
  /** Opt-in denser geometry (48dp container, 4dp vertical padding). */
  density?: TextFieldDensity
  /** Receives the base input's node for `node.focus()` / `node.blur()`. */
  inputRef?: (node: InputRef) => void
  /** Focuses the field natively when it first appears. */
  autoFocus?: boolean
  /** Helper text below the field; in error it reads the error colours. */
  supportingText?: string
  /** Extra classes, merged after the component's own (layout only). */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

// The hub's two measurements tables; token rows live in ./tokens.ts.
const H_PADDING_NO_ICONS = 16
const H_PADDING_WITH_ICONS = 12
const ICON_TEXT_GAP = 16
/** The filled table's 'Top/bottom padding 8dp'. */
const VERTICAL_PADDING = 8

/** The fixed text-area height: rows at the input's line height plus the vertical padding. */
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
 * Password visibility press box: the glyph stays the trailing-icon 24dp, guidelines Density keeps
 * an operable icon at least 48×48.
 */
const VISIBILITY_TARGET = 48
/** The floated label straddles the border: its 16dp line centers on the top edge. */
const LABEL_FLOAT_SHIFT = -16

/**
 * The container's per-corner radii: the hub's extra-small corner, squared at a joined seam, with
 * the filled variant's bottom corners squared (its hub row is `extra-small.top`).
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
  // Engine per-corner keys: only these camelCase names reach the DOM — the short forms are
  // warned-and-dropped at runtime (nsh-core style.rs whitelist).
  return variant === 'outlined'
    ? radii
    : { ...radii, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }
}

/**
 * The state a field resolves through: `disabled` wins over `error`; enabled fields follow focus
 * first (focus > hover > rest), with the error groups refined per interaction.
 */
export interface TextFieldColorState {
  focused?: boolean
  hovered?: boolean
  error?: boolean
  disabled?: boolean
}

/** One variant's bound token trees — both hub namespaces. */
export interface TextFieldTokenSet {
  filled: ComponentTokenTree<FilledTextFieldTokenContract>
  outlined: ComponentTokenTree<OutlinedTextFieldTokenContract>
}

/** Binds both hub namespaces to the nearest theme. */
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

/** The resolved colours and token geometry of one field state — everything the renderer draws. */
export interface TextFieldColors {
  /** Container fill; null for the transparent outlined container. */
  container: string | null
  /** Outlined border colour as a Canvas `strokeStyle`; null for filled. */
  outline: string | null
  /** 1dp rest/hover/error/disabled, 3dp focused. */
  outlineWidth: number
  /** Filled bottom indicator colour; null for outlined. */
  indicator: AnimatedColor | null
  /**
   * The assigned `focus.activeIndicator.thickness` if a theme sets it, else the
   * active-indicator height row (1dp, 2dp focused).
   */
  indicatorHeight: number
  /** Filled hover state layer; null on outlined (the hub publishes no such rows). */
  stateLayer: string | null
  /** The resolved sys state-layer opacity for the active interaction. */
  stateLayerOpacity: number
  label: AnimatedColor
  input: AnimatedColor
  placeholder: string
  prefix: AnimatedColor
  suffix: AnimatedColor
  leadingIcon: string
  trailingIcon: string
  supporting: AnimatedColor
  caret: string
  /** The hub's container.height, applied as the minimum — multiline fields grow past it. */
  containerHeight: number
  containerShape: CornerToken
  leadingIconSize: number
  trailingIconSize: number
  /** The label's idle (`type`, size) columns; the float scales down to the populated pair. */
  labelType: TextStyle
  labelSize: number
  labelPopulatedSize: number
  labelPopulatedLineHeight: number
  /** The input typography row, also the prefix/suffix row. */
  inputType: TextStyle
  /** The supporting-text typography row, also the counter. */
  supportingType: TextStyle
}

/**
 * The colour resolver for a field state: disabled > error(focus/hover/rest) > focus > hover > rest —
 * androidx's `when` order with the hub's refined groups. Pure; each token read is tracked.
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
      // No disabled placeholder row exists — the enabled row carries.
      placeholder: t.inputText.placeholder.color(),
      // No disabled prefix/suffix rows exist — they borrow disabled.inputText.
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
  // Filled has no disabled/error container row — the disabled pair is the only one.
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
  // thickness references sys `focus-indicator.thickness`, null in the pinned snapshot: an assigned
  // value wins over the 2dp height row, the unassigned null keeps the spec value.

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
    // No disabled placeholder row exists — the enabled row carries.
    placeholder: t.inputText.placeholder.color(),
    // No disabled prefix/suffix rows exist — they borrow disabled.inputText.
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

/** A name renders as an Icon in the state's colour; an element renders as-is in the slot box. */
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
 * The outlined notch: the gap's edges on the top border run. The gap starts 4dp left of the floated
 * label's text (guidelines align it with the input text); `progress` sweeps it open (0 = closed).
 */
export function notchGeometry(
  contentPadding: number,
  labelWidth: number,
  progress: number,
  fieldWidth: number = Infinity,
): { gapStart: number, gapEnd: number, gapWidth: number } {
  const pad = NOTCH_PADDING
  // A zero-width (unmeasured) label never opens the notch — androidx's `if (labelWidth > 0f)` guard.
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

/** The MD3 text field: a labeled text input in the outlined and filled variants. */
export function TextField(props: TextFieldProps) {
  const tokens = useTextFieldTokens()
  // The reading scope for the label's spring (sys.motion.spring overrides).
  const md = useMaterialTheme()
  const focused = signal(false)
  const hovered = signal(false)
  // The measured label width sizes the outlined notch (androidx measures it for its cutout too).
  const labelWidth = signal(0)
  // Floating = focused or populated: focus shows the populated form.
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

  // TODO(nsh): AccessibilityState has no `invalid` member, so the error cannot be a state —
  // accessibility.md's alert rule is carried by the message's `alert` role plus an announce on a NEW
  // message (the channel a screen reader hears while the field is not focused). The first pass only
  // records the mount state: a field mounted in error already has its message in the reading order.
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
  // A connected group passes the coordinated border state so the ring reads as one control.
  const borderColors = () =>
    props.outlineState
      ? textFieldColors('outlined', props.outlineState, tokens)
      : colors()

  // The label's float progress: 0 idle, 1 floating. A spring, not a fixed-duration timing, so rapid
  // focus/blur taps reverse mid-flight. Skipped without a label: t stays 0 and every binding rests.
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
  const rowStyle = () =>
    props.label != null
      ? {
          transform: [
            { translateY: rowShift },
          ],
        }
      : undefined

  const hPadding = () =>
    hasIcons()
      ? H_PADDING_WITH_ICONS
      : H_PADDING_NO_ICONS
  const showPlaceholderHint = () =>
    props.label != null
    && props.placeholder != null
    && props.placeholder !== ''
    && props.placeholder !== props.label
    && props.value === ''

  // The Text stays in the populated body-small style at every rest: the idle body-large size is the
  // scale transform's start, and swapping the style itself would snap mid-flight.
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
          // The filled hover layer is a flat pre-blend on the container; outlined has no such rows.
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
        // ONE Canvas path carries every border row plus the label notch: a stroke-width change
        // redraws and never reflows, and the notch sweep rides animated nodes (no re-run per
        // frame). The stroke centres on the path, so the radius shrinks by the inset to keep the
        // outer 4dp; a joined seam corner squares instead of arcing.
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
                  // The full-open gap; the sweep animates gapEnd.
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
                  // From the gap's right edge clockwise back to its left: at t = 0 the edges meet
                  // and the path is the complete border.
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
        // The filled active indicator: 1dp idle/hover, 2dp focused; error recolours WITHOUT
        // thickening (androidx rule). Bottom-anchored, so a height change moves no layout.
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
        {/* The label stays in the tree so it can animate both ways; it must not take presses, and
            transform-origin top left anchors its leading edge while floating. */}
        {props.label != null
          ? (
              <View
                // The Input already carries the label as its name; exposing this Text made screen
                // readers stop on the label and then on the field with the same words.
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={{
                  pointerEvents: 'none',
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
              // Always a function: the compiler writes a non-ref value back into `props`, which is
              // read-only.
              ref={node => props.inputRef?.(node)}
              autoFocus={props.autoFocus}
              testID={props.testID != null
                ? `${props.testID}-input`
                : undefined}
              value={props.value}
              onChange={props.onChange}
              // Web's textbox name falls back to the DOM placeholder, so a labeled field keeps its
              // name here and paints it transparent; a custom hint is the overlay below.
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
      {/* Helper text and counter share the supporting-text rows, so in error the whole row reads
          error (androidx themes the counter with the supporting colour too). */}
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
                      // In error this Text IS the error message, so it carries the alert role.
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
                          // Trailing edge even when this is the row's only child.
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

/**
 * The visibility glyphs on the house 24-grid (stroke 2, round caps): an almond eye with a filled
 * pupil, struck through while the text hides. The shared icon set carries no eye.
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
  /** Controlled when given; otherwise an internal signal starts hidden and the toggle flips it. */
  visible?: boolean
  /** Called with the next visibility after a toggle press. */
  onVisibleChange?: (visible: boolean) => void
  /** Function label while the text hides (default "Show password"). */
  showLabel?: string
  /** Function label while the text displays (default "Hide password"). */
  hideLabel?: string
}

/**
 * The MD3 password field: a single-line TextField on the `masked` channel whose trailing slot is a
 * visibility toggle named by function ("Show password" / "Hide password").
 * TODO(nsh): no password keyboard type and no context-menu gating — androidx also disables
 * cut/copy/drag and asks for KeyboardType.Password; remove when the engine exposes both.
 */
export function SecureTextField(props: SecureTextFieldProps) {
  const tokens = useTextFieldTokens()
  const internalVisible = signal(false)
  const visible = () => props.visible ?? internalVisible()
  const toggle = () => {
    const next = !visible()
    internalVisible.set(next)
    props.onVisibleChange?.(next)
  }
  // Focus/hover tracking so the toggle rides the trailing-icon rows instead of a fixed colour.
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
      // The toggle owns masking: hidden text rides the Input `masked` channel.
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
            // The 48dp target is the border box; the negative margin keeps the 24dp slot so the
            // field's 56dp row does not grow.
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

export interface ConnectedTextFieldsProps {
  /**
   * The joined fields, edge-to-edge with an equal width share. The group forces `variant:
   * "outlined"` and drops `supportingText`/`maxChars` (put helper text outside the group).
   */
  fields: TextFieldProps[]
  testID?: string
  /** Layout-only classes for the group row. */
  class?: string
  /** Extra style, merged over the group's own (wins). */
  style?: any
}

/**
 * Joins outlined fields into one control: each keeps its Canvas border and squares its seam corners
 * (the neighbouring strokes overlap into one divider line), while the group coordinates the BORDER
 * state only — labels, inputs and carets stay per-field. Disabled is coordinated (and the border
 * dimmed) only when every field is disabled.
 */
export function ConnectedTextFields(props: ConnectedTextFieldsProps) {
  const focusCount = signal(0)
  // Read once, as the composition's declaration: re-reading the array in the children list would
  // rebuild every field when a getter inside it re-evaluated, dropping the input that holds the
  // keyboard focus mid-edit. A live field carries its own getter, which the spread keeps.
  const fields = props.fields
  // The ring's state stays live (a caller flipping error/disabled restyles it) and feeds the draw
  // bindings, never the children list.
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
