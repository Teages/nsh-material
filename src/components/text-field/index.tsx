/**
 * MD3 text field for nsh, rebuilt on the token-data architecture:
 * TWO independent component-token namespaces in ./tokens.ts —
 * `comp.filledTextField.*` (md.comp.filled-text-field, 89 rows) and
 * `comp.outlinedTextField.*` (md.comp.outlined-text-field, 84 rows) — for
 * colors, opacity rows, container height/shape, icon sizes, outline widths,
 * active-indicator heights and every typography column; ./tokens.json keeps
 * only provenance, deprecated/notExposed rows and the non-token layout
 * measurements. ../button/index.tsx is the reference implementation.
 *
 * ── Where every value comes from (./text-field/tokens.ts + JSON) ───────
 * - Geometry: container minHeight 56 (the hub REMOVED the fixed-height
 *   token for the dynamic variants — the note on the 56dp row — so the
 *   box grows for multi-line); corner extra-small 4dp, top-only for
 *   filled (guidelines: rounded top corners, square bottom corners);
 *   outlined border 1dp → 3dp focused (the hub's 3dp row beats androidx's
 *   2dp — delta recorded); filled active indicator 1dp → 2dp focused,
 *   error recolors without thickening (androidx thickness rule: focused ?
 *   focusedThickness : unfocusedThickness); icons 24dp with 16/12
 *   horizontal paddings and a 16dp icon-text gap; 8dp vertical paddings
 *   (the 56dp arithmetic: 8 + 16 label line + 24 input line + 8); the
 *   supporting row rides a 4dp top padding with a 16dp counter gap.
 * - Colors: COMPONENT TOKENS (the two namespaces above) in
 *   ./text-field/tokens.ts — the hub's per-state rows as references, with
 *   disabled color+opacity pairs kept as separate leaves: the filled container is surface-container-highest with an
 *   on-surface hover state layer (an androidx-absent row the hub adds); the
 *   outlined container is transparent with the outline tinting on-surface
 *   in hover, primary at 3dp in focus; the error sets recolor
 *   label/indicator/outline/trailing-icon/supporting, and error.HOVER
 *   shifts to on-error-container; disabled = on-surface @0.38 content on a
 *   @0.04 container (filled) / @0.12 outline (outlined). Precedence
 *   follows androidx's `when` order: disabled > error (refined by
 *   error.focus/error.hover) > focus > hover > rest. The source deltas live
 *   in the token file's header.
 * - Typescale: label body-large → body-small populated; input and
 *   prefix/suffix body-large; supporting text body-small — applied via
 *   theme.ts typeStyle next to no classes (style-first policy).
 *
 * ── Interaction semantics (no ripple — a field is focus-driven) ────────
 * The hub defines NO pressed rows for text fields: the container takes no
 * presses and draws no ink. Hover/focus are expressed through the token
 * rows themselves: the filled hover layer pre-blends into the container's
 * background via the native `hoverStyle` (never an overlay child —
 * CONVENTIONS ruling), while the per-state label/outline/indicator/icon
 * colors need JS because a child cannot carry the host's state styles —
 * the onHoverIn/onHoverOut signals and the Input's onFocus/onBlur fold
 * into the same `textFieldColors` resolver read (checkbox.tsx precedent).
 *
 * ── Floating label (M3's signature text-field transition) ──────────────
 * The label is permanent and ANIMATED between its two rests (the legacy
 * mechanism, re-derived on the token geometry): a spring progress value
 * (SPRING_FAST_EFFECTS, ./motion — the hub sets have no motion rows; the
 * spring reverses mid-flight when focus taps rapid-fire) drives
 * translateY + scale + opacity on the label and a counter-shift on the
 * input row. The 16 → 12px size step is a transform-scale approximation —
 * font size is not a bindable channel (animation.md); both rests land at
 * the exact token layout (8 + label 16 + input 24 + 8 = 56 idle-centered,
 * the derivation lives in the JSON's geometry.vertical).
 *
 * ── New capabilities (additive; Button precedents) ─────────────────────
 * - `prefix` / `suffix`: the hub's input-text.prefix/suffix color rows
 *   (guidelines: currency symbol / unit or email domain).
 * - `maxChars`: the character counter — "n / max" beside the supporting
 *   text (4dp top padding, 16dp gap), colored with the supporting-text
 *   rows, accessibilityLabel "character count …". VISUAL ONLY: it does
 *   not cap input (androidx composes the counter in the caller; no
 *   blocking row exists — Input.maxLength would truncate and is not set).
 * - `multiline`: the hub's growing multi-line configuration, riding the
 *   nsh Input primitive (the fixed-height text-area form has no
 *   transcribed rows — recorded in the JSON's notExposed).
 * - `leadingIcon`/`trailingIcon` widen to accept an icon NAME (rendered
 *   at the 24dp token in the resolver's per-state colors — the spec-true
 *   path) or a JSX element (the legacy contract: caller owns size/color).
 * - `masked`: the nsh Input primitive's secure-entry channel (one bullet
 *   per character, engine-side) — the base SecureTextField builds on.
 *
 * ── SecureTextField (androidx SecureTextField.kt contract) ─────────────
 * A TextField wrapper "specifically designed for password entry": the
 * value rides the `masked` channel, single line only (androidx
 * TextFieldLineLimits.SingleLine; the type omits `multiline`), and the
 * trailing slot is OWNED by the visibility toggle — a press host whose
 * accessibility label names the function per the hub's a11y page
 * ("Show password" hidden / "Hide password" visible). androidx leaves the
 * toggle composition to the caller (the PasswordTextField sample wires a
 * trailing IconButton); this library bakes the default in. The eye glyphs
 * are redrawn on the house 24-grid stroke style (./icon's set carries no
 * visibility pair and is outside this file) and recolor through the
 * resolver's trailing-icon rows via focus/hover signals the wrapper
 * tracks (onFocusChange + its own hover host).
 *
 * ── ConnectedTextFields (the m3 page's connected-fields composition) ───
 * Joins outlined fields edge-to-edge under ONE shared outline: each field
 * keeps its Canvas border but the outer corners round per position
 * (`connected` start/middle/end — `connectedCornerRadii`), the shared
 * seam stays straight and the two neighboring strokes overlap into the
 * one divider line, and the group coordinates the BORDER state (focus or
 * error in any field restyles the whole ring; labels, inputs and carets
 * stay per-field via `outlineState`). The pinned snapshot documents no
 * connected-fields token rows (it is an image-only composition on the
 * live page) — the values re-resolve the standard outlined rows, helper
 * text stays outside the group, and deltas are recorded here rather than
 * claimed as compliance.
 *
 * ── The outlined notch (Canvas-drawn segmented outline) ───────────────
 * The outlined label rests IN the border notch, as the hub anatomy draws
 * it: the border is a Canvas path (one absolute inset-0 canvas), not a
 * View border, so the notch is a gap in the recorded path. The label's
 * Text reports its advance width via onLayout; the draw records the
 * rounded-rect outline from the gap's trailing edge clockwise back to
 * its leading edge — gapStart = content padding − 4dp (the label text
 * aligns with the input text; the hub's 'left/right padding populated
 * label text 4dp' pads the gap), gapEnd = gapStart + labelWidth + 8dp
 * (androidx's outlineCutout clip rect, OutlinedTextField.kt:588-621,
 * OutlinedTextFieldInnerPadding = 4.dp). The gap sweeps open with the
 * float spring as CanvasNumber nodes — the platform animates the notch
 * natively, per frame, without re-running the draw (canvas.md 'Driving
 * drawings with animated values'). The floated label STRADDLES the
 * border line (its body-small line centered on the top edge, translateY
 * −16); no state transition shifts layout (a stroke-width change
 * redraws, it never reflows). Geometry helper: notchGeometry (pure,
 * unit-pinned).
 *
 * ── Deviations from the token data (framework limits, recorded) ────────
 * - The error "alert" announcement (androidx defaultErrorSemantics) has
 *   no nsh accessibilityState channel — recorded gap (JSON
 *   notExposed.errorLiveAnnouncement); callers put the error message in
 *   `supportingText` per the hub's labeling rules.
 * - The gap sweep anchors at its leading edge while opening (androidx
 *   clips statically; material-web animates the notch with the label —
 *   JSON notExposed.borderNotch.residualDelta).
 * - Caret color IS applied: the hub's caret.color (primary; error.focus →
 *   error) rides the Input's selectionColor channel.
 * - The stroke WIDTH change (1↔3dp) re-records rather than animating
 *   (the sweep is animated; the width snap is imperceptible on a focus
 *   event).
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component bodies
 * (the body runs once per mount) — every md.sys.color/props/signal read sits
 * inside a JSX expression or the `colors` computed, so theme, appearance,
 * state and interaction switches all re-resolve the colors.
 */

import type { CanvasRenderingContext2D, JSX, TextStyle, YNode } from 'nsh'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/component-tokens'
import type { IconName } from '../../foundation/icon'

import type { CornerToken } from '../../foundation/theme'
import type { FilledTextFieldTokenContract, OutlinedTextFieldTokenContract } from './tokens'
import { Canvas, computed, createAnimatedValue, effect, signal, Text, View } from 'nsh'
import { Input } from 'nsh/base'
import { useCompTokens } from '../../foundation/component-tokens'
import { Icon } from '../../foundation/icon'
import { useMaterialTheme } from '../../foundation/material-theme'
import { springPresetFrom } from '../../foundation/motion'
import {
  cornerRadius,

  hitSlopForTarget,
  springFrom,
  springTransition,
  stateLayerBackground,
  withAlpha,
} from '../../foundation/theme'
import {
  FILLED_TEXT_FIELD_TOKEN_NAME,
  FILLED_TEXT_FIELD_TOKENS,

  OUTLINED_TEXT_FIELD_TOKEN_NAME,
  OUTLINED_TEXT_FIELD_TOKENS,

} from './tokens'
import data from './tokens.json'

export * from './tokens'

/**
 * The Color tables moved to ./text-field/tokens.ts; the JSON keeps only
 * the geometry/behavior/motion columns.
 */

export type TextFieldVariant = 'filled' | 'outlined'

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
export type FieldIcon = IconName | JSX.Element

export interface TextFieldProps {
  /**
   * "outlined" (default, transparent with a border) or "filled" (surface
   * container fill with a bottom indicator).
   */
  variant?: TextFieldVariant
  /**
   * Floating label; stands in as the placeholder while the field is idle.
   * Hub guidelines: every text field should have one.
   */
  label?: string
  /**
   * What screen readers read for the input. Defaults to the `label`: nsh
   * has no label-for association (the floating label is a separate text
   * that only doubles as the placeholder while the field is empty), so the
   * input is named this way at all times, filled or not.
   */
  accessibilityLabel?: string
  /** The controlled text. */
  value: string
  /** Called with the next text on every edit. */
  onChange?: (next: string) => void
  /** Shown while the input is empty (overrides the idle label). */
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
  /** Static text after the input (e.g. a unit or email domain). */
  suffix?: string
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
   * Receives the base input's node for imperative calls — `node.focus()` /
   * `node.blur()` (jsx-and-components.md §Refs) — to focus the field
   * programmatically.
   */
  inputRef?: (node: YNode) => void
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
 * Typed views over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests).
 * ═══════════════════════════════════════════════════════════════════════ */

interface FieldGeometry {
  /**
   * Non-token measurements: the icons/padding table and the label/notch
   * layout arithmetic (the token rows — container height/shape, icon size,
   * outline/indicator widths, typography — live in ./tokens.ts).
   */
  icons: { hPaddingNoIcons: number, hPaddingWithIcons: number, iconTextGap: number }
  vertical: {
    containerVerticalPadding: number
    labelIdleShift: number
    rowIdleShift: number
  }
  supporting: { topPadding: number, counterGap: number, hPadding: number }
  outlinedPopulatedLabelHPadding: { value: number }
  labelFloatShift: { value: number }
}

const GEOMETRY = data.geometry as unknown as FieldGeometry

/**
 * The corner radius of a variant's container shape (the hub's extra-small
 * 4dp; the sys tree models `extraSmall`, the filled variant squares its
 * bottom corners because the hub row is `extra-small.top`), squared per the
 * connected edge (joined fields round only their outward corners).
 */
function containerCorners(
  variant: TextFieldVariant,
  shape: CornerToken,
  height: number,
  connected?: ConnectedEdge,
): CornerRadii {
  const r = cornerRadius(shape, height)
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
      // is the recorded borrow (./tokens.json notExposed.disabledPrefixSuffix).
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
    // the recorded borrow (./tokens.json notExposed.disabledPrefixSuffix).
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
      {typeof spec === 'string'
        ? (
            <Icon name={spec as IconName} size={size} color={color} />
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
  const pad = GEOMETRY.outlinedPopulatedLabelHPadding.value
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
  const hasTrailing = () => props.trailingIcon !== undefined
  const hasIcons = () => hasLeading() || hasTrailing()
  const hasSupportingRow = () => props.supportingText != null || props.maxChars != null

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
  // The SHARED-outline resolution: a connected group passes the
  // coordinated border state (any-child focus/error) and the Canvas path
  // resolves from it, so the joined ring reads as one control. Standalone
  // fields resolve from their own colors.
  const borderColors = () =>
    props.outlineState
      ? textFieldColors('outlined', props.outlineState, tokens)
      : colors()

  // The label's motion progress: 0 = idle (the placeholder stands in for
  // the label), 1 = floating. A spring, not a fixed-duration timing: a new
  // animation continues the value's velocity (animation.md), so rapid
  // focus/blur taps reverse mid-flight; SPRING_FAST_EFFECTS is the
  // standard-scheme fast spring ./motion reserves for brief indicator
  // moves (the hub sets define no motion rows — JSON motion.labelFloat).
  // Skipped entirely without a label: t then never leaves 0, so every
  // binding below rests at its idle value and the row keeps the
  // label-less layout.
  const t = createAnimatedValue(0)
  effect(() => {
    if (props.label == null)
      return
    t.spring(floating()
      ? 1
      : 0, springPresetFrom(md, 'fastEffects'))
  })
  // Idle → floating: the label starts +12px down (centered in the 56dp
  // box) and rises to STRADDLE the border line: −16 puts its body-small
  // line (16) centered on the top edge (−8..8), inside the notch the
  // canvas cuts for it (the JSON's geometry rows carry both shifts and
  // their derivations), scaling from the idle body-large size down to
  // the floated body-small size (an approximation in kind of the
  // font-size step — exact at both rests), opacity 0 → 1.
  const labelShift = t.interpolate({
    inputRange: [0, 1],
    outputRange: [GEOMETRY.vertical.labelIdleShift, GEOMETRY.labelFloatShift.value],
  })
  const labelScale = t.interpolate({
    inputRange: [0, 1],
    outputRange: [
      colors().labelSize / colors().labelPopulatedSize,
      1,
    ],
  })
  const labelOpacity = t.interpolate({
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
    outputRange: [-GEOMETRY.vertical.rowIdleShift, 0],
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
      ? GEOMETRY.icons.hPaddingWithIcons
      : GEOMETRY.icons.hPaddingNoIcons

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
        onHoverIn={() => {
          if (!props.disabled)
            hovered.set(true)
        }}
        onHoverOut={() => hovered.set(false)}
        style={[
          {
            position: 'relative',
            minHeight: colors().containerHeight,
            paddingLeft: hPadding(),
            paddingRight: hPadding(),
            paddingTop: GEOMETRY.vertical.containerVerticalPadding,
            paddingBottom: GEOMETRY.vertical.containerVerticalPadding,
            justifyContent: 'center',
            ...containerCorners(
              variant(),
              colors().containerShape,
              colors().containerHeight,
              props.connected,
            ),
            backgroundColor: colors().container ?? undefined,
            transitionProperty: 'backgroundColor',
            ...springTransition(springFrom(md, 'fastEffects')),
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
                pointerEvents="none"
                style={{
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
                    Math.max(0, cornerRadius(colors().containerShape, colors().containerHeight) - inset),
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
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: colors().indicatorHeight,
                  backgroundColor: colors().indicator ?? undefined,
                  transitionProperty: 'backgroundColor, height',
                  ...springTransition(springFrom(md, 'fastEffects')),
                }}
              />
            )}
        {/* The floating label is PERMANENT — no hard cut (checkbox.tsx's
            "always in the tree" precedent). The wrapper carries the
            animated transform + opacity + the slot height; the Text
            inside stays in the populated body-small token style (the
            idle body-large size is the scale transform's start — exact
            at both rests). transform-origin top left: M3 labels anchor
            their leading edge while floating. */}
        {props.label != null
          ? (
              <View
                style={{
                  height: colors().labelPopulatedLineHeight,
                  opacity: labelOpacity,
                  transformOrigin: 'top left',
                  transform: [
                    { translateY: labelShift },
                    { scale: labelScale },
                  ],
                }}
              >
                <Text
                  onLayout={b => labelWidth.set(b.size.width)}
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
            columnGap: GEOMETRY.icons.iconTextGap,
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
                  style={[
                    colors().inputType,
                    { color: colors().prefix, flexShrink: 0 },
                  ]}
                >
                  {props.prefix}
                </Text>
              )
            : null}
          <Input
            ref={props.inputRef}
            autoFocus={props.autoFocus}
            testID={props.testID != null
              ? `${props.testID}-input`
              : undefined}
            value={props.value}
            onChange={props.onChange}
            placeholder={props.placeholder ?? props.label}
            accessibilityLabel={props.accessibilityLabel ?? props.label}
            disabled={props.disabled}
            readonly={props.disabled}
            multiline={props.multiline}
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
                placeholderColor: colors().placeholder,
                // The caret rides the selection channel (the hub's
                // caret.color: primary; error.focus → error).
                selectionColor: colors().caret,
                ...(props.multiline
                  ? { textAlignVertical: 'top' as const }
                  : {}),
              },
            ]}
          />
          {props.suffix != null
            ? (
                <Text
                  style={[
                    colors().inputType,
                    { color: colors().suffix, flexShrink: 0 },
                  ]}
                >
                  {props.suffix}
                </Text>
              )
            : null}
          {renderIconSlot(props.trailingIcon, colors().trailingIcon, colors().trailingIconSize)}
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
                columnGap: GEOMETRY.supporting.counterGap,
                marginTop: GEOMETRY.supporting.topPadding,
                paddingLeft: GEOMETRY.supporting.hPadding,
                paddingRight: GEOMETRY.supporting.hPadding,
              }}
            >
              {props.supportingText != null
                ? (
                    <Text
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
                        { color: colors().supporting, flexShrink: 0 },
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
          hitSlop={hitSlopForTarget(
            iconSize(),
            iconSize(),
            48,
          )}
          onHoverIn={() => {
            if (!props.disabled)
              hovered.set(true)
          }}
          onHoverOut={() => hovered.set(false)}
          style={{
            width: iconSize(),
            height: iconSize(),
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
      {props.fields.map((field, i) => {
        const count = props.fields.length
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
