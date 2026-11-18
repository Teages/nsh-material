/**
 * MD3 Expressive buttons: `Button` (five variants × five sizes, with a toggle
 * form) and `IconButton`, which follows the same layering. Sizes, shapes and
 * the press morph come from the component tokens in ./tokens.ts; the icon
 * button's own `md.comp.icon-button.*` sets live in ./icon-button-tokens.ts.
 *
 * References:
 * - .agents/skills/material-design/references/components/buttons/{specs,guidelines}.md
 * - .agents/skills/material-design/references/components/icon-buttons/
 *   {guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/{IconButton,ToggleButton}.kt
 * - .agents/skills/material-3/references/androidx-material3/Ripple.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Filled,FilledTonal,Elevated,Outlined,Text}ButtonTokens.kt
 *
 * Single press-feedback strategy: nsh applies `activeStyle` on every platform
 * and also draws `android.ripple` on Android, so layering both would double the
 * pressed feedback. On Android the pressed feedback is the ripple alone and
 * `activeStyle` carries only the shape morph; on other platforms the pressed
 * state layer is flat. Hover/focus layers stay on every platform. The
 * ripple/ink color is captured once per press (androidx evaluates its ripple
 * color at press start, Ripple.kt `calculateColor`) so the toggle flip — which
 * lands while Android's native ripple is still fading — cannot recolor the
 * in-flight press feedback. The label rides the container's color clock (same
 * press-spring settle duration) on the settle projection, so a toggle flip
 * moves container and content together instead of snapping the content color
 * against a still-animating container — the contrast-inversion flash. On
 * Android the container itself settles too (same monotonic projection): the
 * Android engine lerps transition colors unclamped, so the spring
 * projection's overshoot lobe wraps out-of-range channels into garbage
 * frames (the one-frame toggle flash); engines that clamp (Rust core, web)
 * keep the overshooting shape morph.
 */

import type { JSX, ViewRef } from 'nsh'
import type { IconName, IconSource } from '../../foundation/icon'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'

import type { ElevationRow } from '../../foundation/token/material-theme'
import type { IconButtonInteractionContract, IconButtonTokenContract } from './icon-button-tokens'
import type { ButtonDisabledContract, ButtonSizeTokenContract, ButtonStateSetContract, ButtonToggleStateContract, ButtonTokenContract } from './tokens'
import { Canvas, computed, platform, signal, Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconifyIcon, isIconSource } from '../../foundation/icon'
import { noTransitionWhenReduced } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { blend, hitSlopForTarget, settleTransition, springTransition, withAlpha } from '../../foundation/style'
import { SYS_A11Y } from '../../foundation/theme/tokens/sys'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom } from '../../foundation/token/read'
import { CircularProgress } from '../progress'
import { Tooltip } from '../tooltip'
import {
  ICON_BUTTON_SIZE_TOKENS,
  ICON_BUTTON_TOKENS,

} from './icon-button-tokens'
import {
  BUTTON_SIZE_TOKENS,
  BUTTON_TOKENS,

} from './tokens'

export * from './action-theme'
export * from './icon-button-tokens'
export * from './tokens'

export type ButtonVariant = 'filled' | 'tonal' | 'outlined' | 'text' | 'elevated'
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'
export type ButtonShape = 'round' | 'square'
/**
 * An icon slot: a name from ./icon (component sizes + colors it) or a
 * caller-built element (caller owns size and color).
 */
export type ButtonIcon = IconSource | JSX.Element

/**
 * The selected-toggle stroke step: the page says "increase the weight" but
 * publishes no number, so this is one house step above the 2-grid-unit build
 * stroke (and matches CircularProgress's 2.5 stroke). Closed shapes fill
 * instead (see `FILLED_BUILTIN_ICONS`); the stroke is only the fallback when
 * no filled glyph exists.
 */
export const TOGGLE_SELECTED_STROKE_WIDTH = 2.5

/**
 * Built-in glyphs whose outline is a closed shape. The shared icon set only
 * strokes; guidelines.md "Icon" wants that shape filled on a default icon
 * button and on a selected toggle.
 */
const FILLED_BUILTIN_ICONS: ReadonlySet<IconName> = new Set(['favorite', 'star'])

/** The icon slot a toggle's current state paints. */
export interface ToggleIconState {
  readonly icon: ButtonIcon | undefined
  /** A Canvas-only weight approximation; undefined leaves the icon unchanged. */
  readonly strokeWidth: number | undefined
  /** Paint a built-in closed shape filled instead of stroking it. */
  readonly filled: boolean
}

/**
 * The toggle icon RULE: selected prefers the caller's `selectedIcon`, else the
 * regular `icon`. A built-in closed shape fills when this is a default button
 * (`preferFilled`) or a selected toggle; any other built-in name with no
 * selected asset takes the house stroke. SVG/Iconify content cannot be
 * reweighted, so it keeps its own asset.
 */
export function toggleIconState(state: {
  icon?: ButtonIcon
  selectedIcon?: ButtonIcon
  selected?: boolean
  /** Default (non-toggle) icon buttons paint a filled glyph. */
  preferFilled?: boolean
}): ToggleIconState {
  const selected = state.selected === true
  const icon = selected
    ? state.selectedIcon ?? state.icon
    : state.icon
  const name = iconName(icon)
  const supplied = selected && state.selectedIcon !== undefined
  const filled = !supplied
    && name !== undefined
    && FILLED_BUILTIN_ICONS.has(name)
    && (selected || state.preferFilled === true)
  const strokeWidth = selected
    && !supplied
    && name !== undefined
    && !filled
    ? TOGGLE_SELECTED_STROKE_WIDTH
    : undefined
  return { icon, strokeWidth, filled }
}

/**
 * A number a caller put on `style.width` / `style.height` (the last entry
 * wins, matching style-array merge). Strings and signals are left to the
 * style prop itself.
 */
function readStyleLength(style: unknown, key: 'width' | 'height'): number | undefined {
  if (Array.isArray(style)) {
    let found: number | undefined
    for (const entry of style)
      found = readStyleLength(entry, key) ?? found
    return found
  }
  if (style !== null && typeof style === 'object' && key in style) {
    const value = (style as Record<string, unknown>)[key]
    if (typeof value === 'number')
      return value
  }
  return undefined
}

/**
 * The press host's frame. The border box is at least the 48dp target
 * (specs.md "Target sizes"); equal negative margins keep the margin box —
 * what a parent measures — on the visual container. Web hit-tests
 * `elementFromPoint` against the border box, so `hitSlop` never grows it.
 */
export function iconButtonTouchFrame(
  width: number,
  height: number,
  minTarget: number = SYS_A11Y.minTouchTarget,
): {
  width: number
  height: number
  marginTop: number
  marginRight: number
  marginBottom: number
  marginLeft: number
} {
  const targetWidth = Math.max(width, minTarget)
  const targetHeight = Math.max(height, minTarget)
  return {
    width: targetWidth,
    height: targetHeight,
    marginTop: (height - targetHeight) / 2,
    marginRight: (width - targetWidth) / 2,
    marginBottom: (height - targetHeight) / 2,
    marginLeft: (width - targetWidth) / 2,
  }
}

export interface ButtonProps {
  /** The button's root view (focus it, measure it). */
  ref?: ViewRef | ((node: ViewRef) => void)
  /** Visual emphasis: "filled" (default) > "tonal" > "elevated" > "outlined" > "text". */
  variant?: ButtonVariant
  /** Expressive size: xs 32, sm 40 (default), md 56, lg 96, xl 136 high. */
  size?: ButtonSize
  /** Container silhouette: "round" (default, pill) or "square" (per-size corner). */
  shape?: ButtonShape
  /** Label text (rendered unless `children` is given). */
  label?: string
  /** Custom content; overrides `label` and the icon slots. */
  children?: JSX.Element
  /** Leading icon: a name (recommended) or an element. */
  icon?: ButtonIcon
  /**
   * The leading icon while this button is a SELECTED toggle. Omitted, the
   * regular `icon` is reused and a built-in glyph gains a heavier Canvas
   * stroke; a caller asset (SVG/Iconify/element) is used as-is. The text
   * variant has no toggle, so this is a no-op there.
   */
  selectedIcon?: ButtonIcon
  /** Trailing icon: a name (recommended) or an element. */
  trailingIcon?: ButtonIcon
  /**
   * What screen readers read instead of the label text — buttons/
   * accessibility.md: "It can contain extra contextual information if
   * necessary". The only name a `children`-only button has.
   */
  accessibilityLabel?: string
  /** What activating it does, read after a pause (nsh's `accessibilityHint`). */
  accessibilityHint?: string
  /** Ignores presses and applies the disabled container/content tokens. */
  disabled?: boolean
  /**
   * Swaps the leading slot to an indeterminate spinner and gates presses
   * (like `disabled`) while keeping the variant colors and the label;
   * reports `accessibilityState.busy`.
   */
  loading?: boolean
  /**
   * Toggle state: selected containers/colors and the inverted rest shape
   * per the MD3 Expressive toggle spec. Passing it at all makes the button
   * a toggle (its accessibility state reports `pressed`); the caller flips
   * it from `onPress` (controlled, like IconButton's contract). A toggle
   * uses the TOGGLE color rows — a toggle-filled button rests
   * surface-container/on-surface-variant, not primary/on-primary (hub
   * color table). The text variant has no toggle per the hub spec
   * ("There is no toggle text button") — `selected` is a documented no-op
   * there.
   */
  selected?: boolean
  /** Stretch to the parent's width instead of hugging the content. */
  fullWidth?: boolean
  onPress?: () => void
  /**
   * Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles).
   */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

/**
 * Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the pressed state layer.
 */
const IS_ANDROID = platform.os === 'android'

/** androidx `ButtonDefaults.MinWidth` — not a hub token row. */
const BUTTON_MIN_WIDTH = 58

/**
 * The enabled/rest corner radius of a size + shape + toggle state: a
 * selected toggle inverts its configuration (specs.md "When selected" —
 * round rests on the per-size selected corner, square on full). The values
 * are `md.comp.button.<size>.*` tokens (already radius numbers in pt).
 */
function restCorner(
  sz: ComponentTokenTree<ButtonSizeTokenContract>,
  shape: ButtonShape,
  selected: boolean,
): number {
  if (shape === 'square') {
    return selected
      ? sz.selected.container.shape.square()
      : sz.container.shape.square()
  }
  return selected
    ? sz.selected.container.shape.round()
    : sz.container.shape.round()
}

/** The pressed corner radius (the Expressive shape-shift target). */
function pressedCorner(sz: ComponentTokenTree<ButtonSizeTokenContract>): number {
  return sz.pressed.container.shape()
}

/**
 * The interaction whose CONTENT rows paint (hub names: `hovered`/`focused`/
 * `pressed`). The renderer tracks hover/focus/press with signals and passes
 * the live one to `buttonColors`; `rest` reads the selection's resting rows.
 */
export type ButtonInteraction = 'rest' | 'hovered' | 'focused' | 'pressed'

/** One interaction row's state layer as the renderer consumes it. */
export interface ButtonStateLayer {
  color: string
  opacity: number
}

/**
 * The resolved colors of a Button for one variant + toggle/disabled state.
 * `container`/`outline` null = transparent / no border; the interaction rows
 * carry the spec's state-layer COLOR and OPACITY as separate values.
 */
export interface ButtonColors {
  container: string | null
  labelText: string
  icon: string
  outline: AnimatedColor | null
  elevation: ElevationRow
  hovered: ButtonStateLayer
  focused: ButtonStateLayer
  pressed: ButtonStateLayer
}

/**
 * The colors of a Button for a variant + toggle/disabled state, read from the
 * component token tree (`md.comp.button.*`) — the spec's row shape:
 * enabled / `disabled` / `selected` / `unselected`, each with
 * `hovered`/`focused`/`pressed` interaction rows.
 *
 * This is the SAME resolver the component runs and the same paths a theme's
 * `useTheme().comp.button.*` reads, so a caller cannot observe a different
 * value than the one painted. Pure data: call it inside JSX/computed when it
 * must be reactive (each token read is tracked).
 *
 * The toggle sets engage only when the caller passed `selected` (making the
 * button a toggle) AND the variant has a toggle — the hub has no toggle text
 * button, and `comp.button.text.toggle.on` carries that fact. A toggle state
 * whose `disabled` row is `null` falls back to the variant's own disabled row.
 */
export function buttonColors(
  variant: ButtonVariant,
  state: {
    selected?: boolean
    disabled?: boolean
    /** The live interaction whose label/icon rows paint (default `rest`). */
    interaction?: ButtonInteraction
  },
  tokens: ComponentTokenTree<ButtonTokenContract>,
): ButtonColors {
  const v = tokens[variant]
  const engaged = state.selected !== undefined && v.toggle.on()
  const toggleSet: ComponentTokenTree<ButtonToggleStateContract> | null = engaged
    ? state.selected === true
      ? v.selected
      : v.unselected
    : null
  const set: ComponentTokenTree<ButtonStateSetContract> = toggleSet ?? v
  const disabled: ComponentTokenTree<ButtonDisabledContract>
    = toggleSet === null
      ? v.disabled
      : toggleSet.disabled
  const off = state.disabled === true
  const interaction = state.interaction ?? 'rest'
  // The hub prints label-text/icon color per interaction row. Their values
  // equal the resting row in the table, so only a theme override proves the
  // live row is read; the real Text/Icon take it below.
  const contentRow = off || interaction === 'rest'
    ? null
    : set[interaction]

  const containerColor = off
    ? disabled.container.color()
    : set.container.color()
  const container
    = containerColor === null
      ? null
      : off
        ? withAlpha(containerColor, disabled.container.opacity())
        : containerColor
  const labelText = off
    ? withAlpha(disabled.labelText.color(), disabled.labelText.opacity())
    : contentRow
      ? contentRow.labelText.color()
      : set.labelText.color()
  const icon = off
    ? withAlpha(disabled.icon.color(), disabled.icon.opacity())
    : contentRow
      ? contentRow.icon.color()
      : set.icon.color()
  const outline = off
    ? disabled.outline.color()
    : set.outline.color()
  const layer = (row: typeof set.hovered): ButtonStateLayer => ({
    color: row.stateLayer.color(),
    opacity: row.stateLayer.opacity(),
  })
  return {
    container,
    labelText,
    icon,
    outline,
    elevation: off
      ? disabled.container.elevation()
      : set.container.elevation(),
    hovered: layer(set.hovered),
    focused: layer(set.focused),
    pressed: layer(set.pressed),
  }
}

/**
 * Filled favorite / star, tracing the same 24-grid as foundation/icon.tsx
 * and painting the interior. The shared set only strokes, and that module
 * is shared, so the fill lives with the button that needs it.
 */
function FilledBuiltinIcon(props: { name: 'favorite' | 'star', size: number, color: string }) {
  return (
    <Canvas
      style={{ width: props.size, height: props.size, flexShrink: 0 }}
      draw={(cx) => {
        const scale = props.size / 24
        cx.scale(scale, scale)
        cx.fillStyle = props.color
        cx.strokeStyle = props.color
        cx.lineWidth = 2
        cx.lineCap = 'round'
        cx.lineJoin = 'round'
        cx.beginPath()
        if (props.name === 'favorite') {
          cx.arc(7.5, 8.5, 4.5, Math.PI, Math.PI * 2)
          cx.arc(16.5, 8.5, 4.5, Math.PI, Math.PI * 2)
          cx.lineTo(12, 20)
          cx.lineTo(3, 8.5)
        }
        else {
          const points: [number, number][] = []
          for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + (i * Math.PI) / 5
            const r = i % 2 === 0
              ? 8.8
              : 3.7
            points.push([12 + r * Math.cos(a), 13 + r * Math.sin(a)])
          }
          cx.moveTo(points[0][0], points[0][1])
          for (let i = 1; i < 10; i++)
            cx.lineTo(points[i][0], points[i][1])
        }
        cx.closePath()
        cx.fill()
        cx.stroke()
      }}
    />
  )
}

/**
 * Renders an icon slot per the icon contract (name → sized + colored Icon;
 * element → untouched). `filled` swaps a closed built-in for
 * {@link FilledBuiltinIcon}.
 */
function renderIconSlot(
  spec: ButtonIcon | undefined,
  size: number,
  color: string,
  strokeWidth?: number,
  filled?: boolean,
): JSX.Element | null {
  if (spec === undefined)
    return null
  const name = iconName(spec)
  if (filled && (name === 'favorite' || name === 'star'))
    return <FilledBuiltinIcon name={name} size={size} color={color} />
  return isIconSource(spec)
    ? <Icon name={name} icon={iconData(spec)} size={size} color={color} strokeWidth={strokeWidth} />
    : spec
}

/**
 * The leading slot while loading: with an icon, the icon stays mounted but
 * hidden so the slot keeps its size and the spinner overlays it (no width
 * change); without one the spinner is the slot and the button widens.
 */
function LoadingSlot(props: { icon?: JSX.Element, spinner: JSX.Element }) {
  if (!props.icon)
    return props.spinner
  return (
    <View style={{ position: 'relative', flexShrink: 0 }}>
      <View style={{ opacity: 0 }}>{props.icon}</View>
      <View style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: 'center',
        justifyContent: 'center',
      }}
      >
        {props.spinner}
      </View>
    </View>
  )
}

/**
 * The primary action buttons of MD3: filled, tonal, elevated, outlined
 * and text, in the five Expressive sizes.
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component bodies
 * (the body runs once per mount) — the theme is bound once with
 * `useMaterialTheme()` and every color is READ (`md.sys.color.*()`) inside a
 * `computed` or a JSX expression, so theme, provider and appearance switches
 * re-resolve the colors.
 *
 * Press feedback: hover/focus are state layers on every platform; the
 * PRESSED indication is the Material ink ripple — Android's native
 * `android.ripple`, the ported ./ripple ink elsewhere (the ink REPLACES
 * the former flat pressed blend, matching Android and material-web). The
 * root carries overflow:hidden so its (morphing) corner clips the ink.
 *
 * Toggle behavior (M3 Expressive): passing `selected` at all makes the
 * button a toggle — it reports `accessibilityState.pressed` (nsh ≥0.4's
 * `aria-pressed`; see the body comment for why button+checked is not a
 * valid combo), uses the variant's TOGGLE color rows (a toggle-filled
 * button rests surface-container/on-surface-variant, selected fills
 * primary), and inverts its resting shape (round → the per-size selected
 * corner, square → full); pressed still wins with the shared pressed
 * shape. The text variant has no toggle per the hub spec ("There is no
 * toggle text button") — `selected` is a documented no-op there.
 */
export function Button(props: ButtonProps) {
  const variant = props.variant ?? 'filled'
  // specs.md Configurations: Size defaults to Small (40dp) for M3 and Expressive.
  const size = props.size ?? 'sm'
  const shape = props.shape ?? 'round'
  const ripple = createRipple()
  /**
   * The Button's own component tokens (md.comp.button.*), bound to the
   * nearest theme. Bound here, in the body, because a context lookup happens
   * once; this is also why an UNREGISTERED button still renders: the defaults
   * live in the component's definition, not in the app's theme type.
   */
  const tokens = useCompTokens<ButtonTokenContract>('button', BUTTON_TOKENS)
  // The reading scope: the press-morph transition reads `md.sys.motion.easing`
  // inside the JSX below, so an easing override re-resolves.
  const md = useMaterialTheme()
  /**
   * This instance's size row (`md.comp.button.<size>.*`). The handle is
   * bound here; every VALUE is read inside a JSX expression below, so a
   * theme override of a size token re-resolves instead of freezing.
   */
  const sz = tokens[BUTTON_SIZE_TOKENS[size]]
  /**
   * The live interaction for the label/icon content rows. nsh gives no
   * press-cancel callback, but `onPressUp` IS "the press ended: released,
   * moved away or cancelled" (ops.rs), and `onMouseLeave` / `onBlur` end the
   * other two, so no signal can stick past its state.
   */
  const hoveredState = signal(false)
  const focusedState = signal(false)
  const pressedState = signal(false)
  const interaction = (): ButtonInteraction =>
    pressedState()
      ? 'pressed'
      : focusedState()
        ? 'focused'
        : hoveredState()
          ? 'hovered'
          : 'rest'

  /**
   * The button's colors for its current variant/toggle/disabled state (null
   * container = transparent; null outline = no border). Every input is read
   * inside the computed — the props AND the token accessors — so a prop flip, a
   * provider change or a theme override re-resolves the colors.
   */
  const colors = computed(() =>
    buttonColors(
      props.variant ?? 'filled',
      {
        selected: props.selected,
        disabled: props.disabled,
        interaction: interaction(),
      },
      tokens,
    ),
  )

  /**
   * The pressed state layer, captured when a press begins. androidx evaluates
   * its ripple color once per press, at press start (Ripple.kt
   * `calculateColor` reads LocalContentColor then), and a running ripple
   * never recolors — Android's native ripple keeps fading after release,
   * exactly when the toggle flip lands, and a live `colors().pressed`
   * binding would repaint that fading ripple in the new state's layer color.
   * The ink shader takes the same frozen layer so the platforms stay
   * symmetric. Recaptured on every press (touch start covers the native
   * ripple's own ACTION_DOWN start), so a state or theme change between
   * presses applies from the next one.
   */
  const rippleLayer = signal<ButtonStateLayer>({
    color: colors().pressed.color,
    opacity: colors().pressed.opacity,
  })
  /** Reads the live layer once — the press handlers' capture step. */
  const captureRippleLayer = () =>
    rippleLayer.set({ color: colors().pressed.color, opacity: colors().pressed.opacity })

  /**
   * The flat state-layer composite for hover/focus over the CURRENT
   * toggle state's container (theme helper: a null container gets the
   * layer color at alpha, an opaque one a pre-blended background). Reads
   * `colors()` → reactive to selection.
   */
  const layeredBackground = (layer: ButtonStateLayer): string | null => {
    const c = colors()
    return c.container === null
      ? withAlpha(layer.color, layer.opacity)
      : blend(c.container, layer.color, layer.opacity)
  }

  /**
   * Resting fill, with the hover/focus layer composited in. The layer also
   * lives on hoverStyle/focusStyle; repeating it here is what paints it on a
   * transparent container (text, outlined), whose focusStyle fill does not
   * show on the web in light.
   */
  const containerBackground = (): string | undefined => {
    if (!props.disabled && !props.loading && !pressedState()) {
      if (focusedState())
        return layeredBackground(colors().focused) ?? undefined
      if (hoveredState())
        return layeredBackground(colors().hovered) ?? undefined
    }
    return colors().container ?? undefined
  }

  /**
   * Toggle engagement: the caller passed `selected` and the variant has
   * toggle rows (text has none).
   */
  /**
   * Whether this instance is a toggle: the caller passed `selected` at all AND
   * the variant HAS a toggle. Asked of the component TOKEN
   * (`comp.button.<variant>.toggle.on`), not of the data, so the rendering
   * decision and the color rows read one source.
   */
  const engaged = () =>
    props.selected !== undefined
    && tokens[props.variant ?? 'filled'].toggle.on()

  // The leading slot's selected state; the text variant has no toggle, so it
  // never swaps/raises its icon.
  const leadingIcon = computed(() =>
    toggleIconState({
      icon: props.icon,
      selectedIcon: props.selectedIcon,
      selected: engaged() && props.selected === true,
    }),
  )
  /** The hidden loading placeholder only accepts a caller-built element. */
  const loadingIcon = () => {
    const icon = leadingIcon().icon
    return typeof icon === 'object' && !isIconifyIcon(icon)
      ? icon
      : undefined
  }

  // Toggle semantics: an engaged toggle reports `accessibilityState.pressed`
  // (nsh ≥0.4 maps it to ARIA's `aria-pressed` — the W3C APG toggle-button
  // pattern), NOT `checked`: ARIA's button role supports no checked state,
  // and `role="button" aria-checked` renders as the invalid web combo.
  // (nsh 0.3.0 had no pressed state, so this library reported `checkbox` +
  // checked instead — androidx's ToggleButton Role.Checkbox reading. The
  // pressed state is the valid button mapping on every platform mapping,
  // and the component sets no `pressedStyle`, so the state carries no
  // visual side effect.) The expression stays inline in the JSX, not a
  // body local: nsh runs component bodies once per mount, so a frozen
  // `const` would desync the state from the (reactive) `selected` crossing
  // the undefined boundary (undefined→false must add `pressed: false`,
  // false→undefined must drop it).

  return (
    <View
      // Spread, never `ref={props.ref}`: the compiler writes a ref value that
      // is neither a signal nor a function back into `props`, and a props
      // object (a spread/merge proxy) is read-only — the write throws.
      {...(props.ref
        ? { ref: props.ref }
        : {})}
      role="button"
      accessibilityLabel={props.accessibilityLabel}
      accessibilityHint={props.accessibilityHint}
      disabled={props.disabled}
      onPress={props.loading ? undefined : props.onPress}
      accessibilityState={
        engaged() || props.loading || props.disabled
          ? {
              ...(engaged()
                ? { pressed: !!props.selected }
                : {}),
              ...(props.loading
                ? { busy: true }
                : {}),
              ...(props.disabled
                ? { disabled: true }
                : {}),
            }
          : undefined
      }
      hitSlop={hitSlopForTarget(sz.container.height(), sz.container.height())}
      testID={props.testID}
      onTouchStart={(e) => {
        if (!props.disabled && !props.loading) {
          captureRippleLayer()
          ripple.touchProps.onTouchStart(e)
        }
      }}
      onMouseEnter={() => {
        if (!props.disabled && !props.loading)
          hoveredState.set(true)
      }}
      onMouseLeave={() => {
        hoveredState.set(false)
      }}
      onFocus={() => {
        if (!props.disabled && !props.loading)
          focusedState.set(true)
      }}
      onBlur={() => focusedState.set(false)}
      onPressDown={(e) => {
        if (props.disabled || props.loading)
          return
        captureRippleLayer()
        pressedState.set(true)
        ripple.touchProps.onPressDown(e)
      }}
      onPressUp={() => {
        pressedState.set(false)
        ripple.touchProps.onPressUp()
      }}
      onLayout={ripple.touchProps.onLayout}
      android={{
        ripple: {
          color: withAlpha(rippleLayer().color, rippleLayer().opacity),
          foreground: true,
        },
      }}
      class={props.class}
      style={[
        {
          // minHeight (not height): at large text sizes the label wraps and
          // the container grows with it instead of clipping it — buttons/
          // accessibility.md "200% text size" (the rest height is the token).
          minHeight: sz.container.height(),
          paddingLeft: sz.leadingSpace(),
          paddingRight: sz.trailingSpace(),
          borderRadius: restCorner(sz, shape, engaged() && props.selected === true),
          borderWidth: variant === 'outlined' && colors().outline
            ? sz.outlined.outline.width()
            : 0,
          borderColor: colors().outline ?? undefined,
          backgroundColor: containerBackground(),
          ...(colors().elevation.boxShadow === null
            ? {}
            : { boxShadow: colors().elevation.boxShadow }),
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          columnGap: sz.iconLabelSpace(),
          minWidth: BUTTON_MIN_WIDTH,
          alignSelf: props.fullWidth ? undefined : 'flex-start',
          ...(props.fullWidth
            ? { width: '100%' }
            : {}),
          // Snap the fill on a transparent container: a background-color
          // transition from an omitted transparent color never paints the
          // light focus layer on the web.
          transitionProperty: colors().container === null
            ? 'borderRadius, borderColor'
            : 'backgroundColor, borderRadius, borderColor',
          // One curve per view covers both the colors and the corner morph.
          // The spring projection folds fastSpatial's overshoot into its
          // bezier (y peaks ≈1.09); Android's transition engine lerps colors
          // WITHOUT the clamp the Rust core applies (nsh-core transition.rs
          // clamps the progress and each channel), so the overshoot lobe
          // wraps out-of-range channels into garbage frames — the Android
          // toggle flash: deselecting tonal lerps secondary →
          // secondaryContainer and its blue channel wraps past 255 to ~0
          // (a yellow frame), filled/elevated wrap red → cyan, outlined
          // wraps alpha → white/black. Android therefore settles the whole
          // transition on the monotonic curve (same settle duration, no
          // overshoot), which also keeps the label below riding the same
          // clock; elsewhere the engine clamps colors, so the shape morph
          // keeps its bounce.
          ...(IS_ANDROID
            ? settleTransition(
                sz.pressed.container.cornerSize.motion.spring(),
                bezierFrom(md, 'standard'),
              )
            : springTransition(
                sz.pressed.container.cornerSize.motion.spring(),
                bezierFrom(md, 'standard'),
              )),
          // The pressed corner size is a shape morph: land it at once when
          // the user asked for less motion (color snaps with it).
          ...noTransitionWhenReduced(),
          overflow: 'hidden',
        },
        props.style,
      ]}
      hoverStyle={{
        backgroundColor: layeredBackground(colors().hovered) ?? undefined,
      }}
      focusStyle={{
        backgroundColor: layeredBackground(colors().focused) ?? undefined,
      }}
      focusVisibleStyle={{
        backgroundColor: layeredBackground(colors().focused) ?? undefined,
      }}
      activeStyle={{
        borderRadius: pressedCorner(sz),
      }}
      disabledStyle={{
        // The disabled container/content/outline colors come from the
        // base style via `colors()` (disabled-aware); the patch only has
        // to strip the elevated shadow.
        boxShadow: 'none',
      }}
    >
      {/* The pressed ink (non-Android): clipped by this view's own rounded,
       morphing frame (overflow:hidden above); color = the press-time state
       layer (frozen per press, see rippleLayer — same recolor hazard as the
       native ripple). */}
      {IS_ANDROID
        ? null
        : ripple.ink(rippleLayer().color)}
      {props.loading
        ? (
            <LoadingSlot
              icon={loadingIcon()}
              spinner={(
                <CircularProgress
                  size={18}
                  strokeWidth={2.5}
                  color={colors().pressed.color}
                />
              )}
            />
          )
        : (
            renderIconSlot(leadingIcon().icon, sz.icon.size(), colors().icon, leadingIcon().strokeWidth, leadingIcon().filled)
          )}
      {props.children
        ?? (props.label != null
          ? (
              <Text style={[
                sz.labelText(),
                {
                  color: colors().labelText,
                  // The label rides the container's own color clock (same
                  // press-spring settle duration, started by the same commit):
                  // the toggle flip changes container AND content at once, and
                  // a content color that snaps while the container still
                  // animates inverts the contrast for the transition's first
                  // frames — white on surface-container, then dark on primary.
                  // That desync was the toggle flash. The curve is the settle
                  // projection (settleTransition), NOT the container's
                  // overshoot curve: the engine does not clamp interpolated
                  // color channels, so an overshoot past the near-white
                  // on-primary endpoint wraps the label to black mid-curve.
                  transitionProperty: 'color',
                  ...settleTransition(
                    sz.pressed.container.cornerSize.motion.spring(),
                    bezierFrom(md, 'standard'),
                  ),
                  ...noTransitionWhenReduced(),
                },
              ]}
              >{props.label}
              </Text>
            )
          : null)}
      {renderIconSlot(props.trailingIcon, sz.icon.size(), colors().icon)}
    </View>
  )
}

/* ═══════════════════════════════════════════════════════════════════════
 * IconButton — rebuilt on the token stack (md.comp.icon-button.*, see
 * ./icon-button-tokens.ts): the same L1→L4 layering and the single
 * ripple strategy as Button above. Expressive configurations are on the
 * API: the five hub size sets via `size` (Button's xs/sm/md/lg/xl names)
 * and the three hub width configurations via `width` (narrow/default/
 * wide); the `tinted` variant is component-owned (no hub or androidx token
 * set exists).
 * ═══════════════════════════════════════════════════════════════════════ */

export type IconButtonVariant = 'standard' | 'filled' | 'tonal' | 'outlined' | 'tinted'

/**
 * The five hub size sets (md.comp.icon-button.xsmall…xlarge), named
 * like Button's scale — "sm" (40dp) is the default.
 */
export type IconButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

/**
 * The three hub width configurations (specs.md Measurements: "Default
 * width size; Narrow width size; Wide width size") — the container grows
 * around the icon via the width's per-size leading/trailing spaces.
 */
export type IconButtonWidth = 'narrow' | 'default' | 'wide'

/**
 * The interaction whose CONTENT row paints (hub names
 * `hovered`/`focused`/`pressed`). The renderer tracks hover/focus/press with
 * signals and passes the live one to `iconButtonColors`; `rest` reads the
 * selection's resting row.
 */
export type IconButtonInteraction = 'rest' | 'hovered' | 'focused' | 'pressed'

export interface IconButtonProps {
  /** The button's root view (focus it, measure it). */
  ref?: ViewRef | ((node: ViewRef) => void)
  /**
   * Emphasis: "standard" (icon only, default), "filled", "tonal",
   * "outlined" (contained) or "tinted" (component-owned tint — see the
   * data's variant.tinted.sourceNote).
   */
  variant?: IconButtonVariant
  /**
   * The hub size set: "xs" (32dp), "sm" (40dp, default), "md" (56dp),
   * "lg" (96dp) or "xl" (136dp).
   */
  size?: IconButtonSize
  /**
   * The hub width configuration: "narrow", "default" (the default) or
   * "wide" — the container's horizontal padding around the icon.
   */
  width?: IconButtonWidth
  /**
   * The icon: a name from ./icon (recommended — colored per the variant,
   * selection and disabled states) or an element (caller owns its color).
   */
  icon: ButtonIcon
  /**
   * The icon while this button is a SELECTED toggle. Omitted, a closed
   * built-in (favorite, star) fills and any other built-in gains a heavier
   * Canvas stroke; a caller asset (SVG/Iconify/element) is used as-is.
   */
  selectedIcon?: ButtonIcon
  /**
   * What screen readers read. Icon-only buttons have no text, so callers
   * should always label them. When omitted, `tooltip` is the fallback name
   * (the page's "Use plain tooltips to label icon-only buttons"); an explicit
   * label always wins over the tooltip text.
   */
  accessibilityLabel?: string
  /**
   * Toggle state: selected containers/colors and the inverted rest shape
   * per the MD3 icon button spec. Passing it at all makes the button a
   * toggle (its accessibility state reports `pressed`); the caller flips
   * it from `onPress` (controlled, like Button's contract).
   */
  selected?: boolean
  /** Ignores presses and applies the disabled container/content tokens. */
  disabled?: boolean
  /**
   * The expansion state of the surface this control opens — a menu, a
   * disclosure panel. Reports `accessibilityState.expanded` (nsh's state
   * channel; `aria-expanded` on the web): menus/accessibility.md §Screen
   * reader support requires people to be able to "Navigate to, open, and
   * close a menu", which a trigger cannot convey without saying whether its
   * surface is open. Omit it for a plain button (no expanded state is
   * reported); the caller owns the flip from `onPress`, like `selected`.
   */
  expanded?: boolean
  /**
   * A hover/long-press tooltip label, rendered through the Tooltip family's
   * neutral wrapper: the wrapper stays out of the accessibility tree and the
   * Tab order, so this button remains the one element and the one stop. The
   * control's own keyboard focus also reveals it. With no explicit
   * `accessibilityLabel`, the tooltip text is the button's accessible name
   * (tooltips/guidelines.md: "Use plain tooltips to label icon-only buttons").
   * When this is omitted, the accessibility label is the tooltip
   * (icon-buttons/accessibility.md "Hover": on web, show a tooltip with the
   * accessibility label).
   */
  tooltip?: string
  /**
   * Whether the button is a stop of the keyboard focus. Unset keeps nsh's
   * default for a pressable view (it IS a stop). `false` lets an OWNER make a
   * run of buttons one Tab stop and move the focus between them itself
   * (foundation/roving-focus): e.g. a toolbar whose actions are arrow-walked
   * (toolbars/accessibility.md:66 "Tab or Arrows | Navigate between
   * interactive elements").
   */
  focusable?: boolean
  /**
   * The caller's own focus/blur actions, run IN ADDITION to the button's
   * internal state (hover/focus layers, the tooltip reveal) — the roving-focus
   * `itemProps` wiring. They never replace the built-in handling.
   */
  onFocus?: () => void
  onBlur?: () => void
  onPress?: () => void
  /**
   * Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles).
   */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

/** One interaction row's state layer as the renderer consumes it. */
export interface IconButtonStateLayerValues {
  color: string
  opacity: number
}

/**
 * The resolved colors of an IconButton for one variant + toggle/disabled
 * state. `container`/`outline` null = transparent / no border; the three
 * interaction rows carry the spec's state-layer COLOR and OPACITY.
 */
export interface IconButtonColors {
  container: string | null
  content: string
  outline: AnimatedColor | null
  hovered: IconButtonStateLayerValues
  focused: IconButtonStateLayerValues
  pressed: IconButtonStateLayerValues
}

/**
 * The colors of an IconButton for a variant + toggle/disabled state, read
 * from the component token tree (`md.comp.icon-button.*`) — the spec's row
 * shape: the nontoggle default row, `disabled`, `unselected` and `selected`,
 * each with `hovered`/`focused`/`pressed` interaction rows.
 *
 * The TOGGLE sets engage only when the caller passed `selected`; a button
 * without it uses the variant's default row (filled default = primary, NOT
 * the toggle-unselected surface-container row). This is the SAME resolver the
 * component runs and the same paths a theme's
 * `useTheme().comp.iconButton.*` reads, so a caller cannot observe a
 * different value than the one painted. Exported because the headless tests
 * can only read TEXT spans (spanStyle) and the button's content is a Canvas
 * icon — the fixture binds probe Texts to this same resolver; the CDP probe
 * is the visual cross-check. `tokens` is REQUIRED: it comes from
 * `useCompTokens` in a component body, never from a context lookup in a
 * parameter default. Pure data: call it inside JSX/computed when it must be
 * reactive (each token read is tracked).
 */
export function iconButtonColors(
  variant: IconButtonVariant,
  state: {
    selected?: boolean
    disabled?: boolean
    /** The live interaction whose `icon.color` row paints (default `rest`). */
    interaction?: IconButtonInteraction
  },
  tokens: ComponentTokenTree<IconButtonTokenContract>,
): IconButtonColors {
  const v = tokens[variant]
  const toggle
    = state.selected === undefined
      ? null
      : state.selected ? v.selected : v.unselected
  const set = toggle ?? v
  const disabled = toggle?.disabled ?? v.disabled
  const off = state.disabled === true
  const interaction = state.interaction ?? 'rest'
  // The hub prints `hovered|focused|pressed.icon.color`; every value equals
  // that set's rest icon, so only a theme override proves the live row is
  // read. The real Canvas icon takes this color below.
  const contentRow = off || interaction === 'rest'
    ? null
    : set[interaction]
  const containerColor = off
    ? disabled.container.color()
    : set.container.color()
  const container
    = containerColor === null
      ? null
      : off
        ? withAlpha(containerColor, disabled.container.opacity())
        : containerColor
  const content = off
    ? withAlpha(disabled.icon.color(), disabled.icon.opacity())
    : contentRow
      ? contentRow.icon.color()
      : set.icon.color()
  const layer = (
    row: ComponentTokenTree<IconButtonInteractionContract>,
  ): IconButtonStateLayerValues => ({
    color: row.stateLayer.color(),
    opacity: row.stateLayer.opacity(),
  })
  return {
    container,
    content,
    outline: off
      ? disabled.outline.color()
      : set.outline.color(),
    // While disabled the engine skips hover/focus/active; the enabled rows
    // are reported for completeness (the resolved sets still switch with
    // `selected`).
    hovered: layer(set.hovered),
    focused: layer(set.focused),
    pressed: layer(set.pressed),
  }
}

/**
 * The icon-only actions of MD3: standard (icon only), filled, tonal,
 * outlined and the component-owned tinted (see the data's
 * variant.tinted.sourceNote), in the Expressive round configuration at
 * any of the five hub sizes (`size`, default sm/40dp) and the three hub
 * width configurations (`width`, default) — width grows the container
 * around the icon via the width's per-size leading/trailing spaces.
 *
 * Toggle behavior: passing `selected` at all makes the button a toggle —
 * it reports `accessibilityState.pressed`, and the selected state swaps
 * the container/content/state-layer colors AND inverts the rest shape
 * (round full → the per-size selected.container.shape.round, per the
 * data's selectedShapeRound); pressed still wins with the shared pressed
 * shape.
 *
 * Reactivity + press feedback: identical to Button (see its notes) —
 * colors resolve in a `computed`/JSX, hover/focus are flat state layers
 * on the element, the PRESSED indication is the ink (Android native
 * ripple, ported ink elsewhere), and the host's own rounded frame clips
 * it. The size/width/variant lookups sit inside `computed`s (geo/colors)
 * for the same reason: bodies run once, so post-mount prop flips must
 * re-resolve there or the frame/colors would freeze at mount. The 48dp
 * accessibility target (hub: "Extra small and small icon buttons must
 * have a target size of 48x48dp or larger") is hit-slop on native. Web
 * hit-tests the border box (`elementFromPoint`), so there the press host
 * grows to 48dp and negative margins keep the visual margin box.
 */
export function IconButton(props: IconButtonProps) {
  const ripple = createRipple()

  /**
   * The component's own tokens (`md.comp.iconButton.*`), bound in the body
   * exactly as the app registers/overrides them.
   */
  const tokens = useCompTokens<IconButtonTokenContract>('iconButton', ICON_BUTTON_TOKENS)
  // The reading scope: the press-morph transition reads `md.sys.motion.easing`
  // inside the JSX below, so an easing override re-resolves.
  const md = useMaterialTheme()

  /**
   * The configured size token row + the width configuration's spaces and the
   * resulting container width. The props are read INSIDE the computed —
   * component bodies run once (CONVENTIONS.md expression-level reactivity), so
   * a post-mount `size`/`width` flip must re-resolve here or the frame would
   * freeze at the mount-time values. Every value is a
   * `md.comp.icon-button.<size>.*` token, not a data field.
   */
  const geo = computed(() => {
    const s = tokens[ICON_BUTTON_SIZE_TOKENS[props.size ?? 'sm']]
    const spaces
      = (props.width ?? 'default') === 'narrow'
        ? s.narrow
        : (props.width ?? 'default') === 'wide'
            ? s.wide
            : s.default
    return { s, width: s.icon.size() + spaces.leadingSpace() + spaces.trailingSpace() }
  })
  /**
   * The live interaction for the icon content row. `onPressUp` is "the
   * press ended: released, moved away or cancelled" (nsh ops.rs), and
   * `onMouseLeave` / `onBlur` end the other two, so no signal sticks past its
   * state. Disabled presses never set them (the resolver also reads the
   * disabled row first).
   */
  const hoveredState = signal(false)
  const focusedState = signal(false)
  const pressedState = signal(false)
  // The control's own keyboard focus (the neutral wrapper cannot carry it).
  const tooltipFocused = signal(false)
  const interaction = (): IconButtonInteraction =>
    pressedState()
      ? 'pressed'
      : focusedState()
        ? 'focused'
        : hoveredState()
          ? 'hovered'
          : 'rest'
  const colors = computed(() =>
    iconButtonColors(
      props.variant ?? 'standard',
      {
        selected: props.selected,
        disabled: props.disabled,
        interaction: interaction(),
      },
      tokens,
    ),
  )

  /**
   * The pressed state layer frozen at press start — Button's `rippleLayer`
   * rationale applies verbatim (androidx Ripple.kt's per-press color
   * evaluation): the toggle flip lands while the native ripple (or the ink)
   * is still fading, and a live binding would recolor the in-flight press
   * feedback at that moment.
   */
  const rippleLayer = signal<IconButtonStateLayerValues>({
    color: colors().pressed.color,
    opacity: colors().pressed.opacity,
  })
  const captureRippleLayer = () =>
    rippleLayer.set({ color: colors().pressed.color, opacity: colors().pressed.opacity })

  /**
   * The flat state-layer composite for one interaction row (theme helper: a
   * null container gets the layer color at its alpha, an opaque one a
   * pre-blended background). Reads `colors()` → reactive to selection; the
   * alpha is the spec's state-layer opacity token, not a hardcoded constant.
   */
  const layeredBackground = (layer: IconButtonStateLayerValues): string | null => {
    const c = colors()
    return c.container === null
      ? withAlpha(layer.color, layer.opacity)
      : blend(c.container, layer.color, layer.opacity)
  }

  /**
   * Rest corner: the selected toggle's per-size shape inverts; the pressed
   * shape overrides it in activeStyle. The values are already resolved
   * `borderRadius` numbers from `md.comp.icon-button.<size>.container.shape.*`
   * (`full` = half the row's height). Called from JSX style expressions, so
   * the `props.selected` read re-runs with them.
   */
  const restRadius = () => {
    const { s } = geo()
    return props.selected
      ? s.selected.container.shape.round()
      : s.container.shape.round()
  }

  /** The icon slot the current toggle state paints (and its Canvas weight). */
  const iconState = computed(() =>
    toggleIconState({
      icon: props.icon,
      selectedIcon: props.selectedIcon,
      selected: props.selected === true,
      // Default buttons fill; a passed `selected` (true or false) is a toggle.
      preferFilled: props.selected === undefined,
    }),
  )

  /**
   * The visible container. A caller `style` width/height wins, matching the
   * merge below. Called from JSX.
   */
  const visualSize = () => ({
    width: readStyleLength(props.style, 'width') ?? geo().width,
    height: readStyleLength(props.style, 'height') ?? geo().s.container.height(),
  })
  const faceStyle = () => [
    {
      width: geo().width,
      height: geo().s.container.height(),
      borderRadius: restRadius(),
      borderWidth: colors().outline
        ? geo().s.outlined.outline.width()
        : 0,
      borderColor: colors().outline ?? undefined,
      backgroundColor: colors().container ?? undefined,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      transitionProperty: 'backgroundColor, borderRadius, borderColor',
      // Android settles instead of the overshoot bezier — Button's
      // rationale above (the engine's unclamped color lerp wraps the
      // overshoot lobe into garbage frames on a toggle flip).
      ...(IS_ANDROID
        ? settleTransition(
            geo().s.pressed.container.cornerSize.motion.spring(),
            bezierFrom(md, 'standard'),
          )
        : springTransition(
            geo().s.pressed.container.cornerSize.motion.spring(),
            bezierFrom(md, 'standard'),
          )),
      ...noTransitionWhenReduced(),
      overflow: 'hidden' as const,
    },
    props.style,
  ]
  /**
   * Web paints hover/focus/press on the visual element (its own background
   * and radius — not an overlay child). The hit host is larger and
   * transparent, so a host hoverStyle would fill the 48dp box.
   */
  const webFaceState = () => {
    const background = focusedState()
      ? layeredBackground(colors().focused)
      : hoveredState()
        ? layeredBackground(colors().hovered)
        : undefined
    return {
      ...(background != null
        ? { backgroundColor: background }
        : {}),
      ...(pressedState()
        ? {
            borderRadius: geo().s.pressed.container.shape(),
          }
        : {}),
      pointerEvents: 'none' as const,
    }
  }
  const tooltipLabel = () => {
    if (props.tooltip != null && props.tooltip !== '')
      return props.tooltip
    if (props.accessibilityLabel != null && props.accessibilityLabel !== '')
      return props.accessibilityLabel
    return undefined
  }

  const control = (
    <View
      // The caller's ref as a prop (see the note above): absent when unset.
      {...(props.ref
        ? { ref: props.ref }
        : {})}
      role="button"
      focusable={props.focusable}
      disabled={props.disabled}
      onPress={props.disabled ? undefined : props.onPress}
      accessibilityLabel={props.accessibilityLabel ?? (props.tooltip || undefined)}
      accessibilityState={
        props.selected !== undefined || props.expanded !== undefined || props.disabled
          ? {
              ...(props.selected !== undefined
                ? { pressed: !!props.selected }
                : {}),
              // A menu/disclosure trigger's open state (aria-expanded).
              ...(props.expanded !== undefined
                ? { expanded: props.expanded }
                : {}),
              ...(props.disabled
                ? { disabled: true }
                : {}),
            }
          : undefined
      }
      hitSlop={platform.os === 'web'
        ? undefined
        : hitSlopForTarget(geo().width, geo().s.container.height())}
      testID={props.testID}
      onTouchStart={(e) => {
        if (props.disabled)
          return
        captureRippleLayer()
        if (platform.os !== 'web') {
          ripple.touchProps.onTouchStart(e)
          return
        }
        const visual = visualSize()
        const frame = iconButtonTouchFrame(visual.width, visual.height)
        ripple.touchProps.onTouchStart({
          ...e,
          locationX: e.locationX - (frame.width - visual.width) / 2,
          locationY: e.locationY - (frame.height - visual.height) / 2,
        })
      }}
      onMouseEnter={() => {
        if (!props.disabled)
          hoveredState.set(true)
      }}
      onMouseLeave={() => {
        hoveredState.set(false)
      }}
      onFocus={() => {
        if (!props.disabled) {
          focusedState.set(true)
          tooltipFocused.set(true)
        }
        // The caller's own focus wiring runs IN ADDITION (never instead).
        props.onFocus?.()
      }}
      onBlur={() => {
        focusedState.set(false)
        tooltipFocused.set(false)
        props.onBlur?.()
      }}
      onPressDown={(e) => {
        if (props.disabled)
          return
        captureRippleLayer()
        pressedState.set(true)
        if (platform.os !== 'web') {
          ripple.touchProps.onPressDown(e)
          return
        }
        const visual = visualSize()
        const frame = iconButtonTouchFrame(visual.width, visual.height)
        const dx = (frame.width - visual.width) / 2
        const dy = (frame.height - visual.height) / 2
        ripple.touchProps.onPressDown({
          ...e,
          position: e.position
            ? { x: e.position.x - dx, y: e.position.y - dy }
            : e.position,
        })
      }}
      onPressUp={() => {
        pressedState.set(false)
        ripple.touchProps.onPressUp()
      }}
      onLayout={platform.os === 'web'
        ? undefined
        : ripple.touchProps.onLayout}
      android={{
        ripple: {
          color: withAlpha(rippleLayer().color, rippleLayer().opacity),
          foreground: true,
        },
      }}
      class={props.class}
      style={platform.os === 'web'
        ? (() => {
            const visual = visualSize()
            const frame = iconButtonTouchFrame(visual.width, visual.height)
            return {
              width: frame.width,
              height: frame.height,
              marginTop: frame.marginTop,
              marginRight: frame.marginRight,
              marginBottom: frame.marginBottom,
              marginLeft: frame.marginLeft,
              alignItems: 'center' as const,
              justifyContent: 'center' as const,
            }
          })()
        : faceStyle()}
      hoverStyle={platform.os === 'web'
        ? undefined
        : {
            backgroundColor: layeredBackground(colors().hovered) ?? undefined,
          }}
      focusStyle={platform.os === 'web'
        ? undefined
        : {
            backgroundColor: layeredBackground(colors().focused) ?? undefined,
          }}
      activeStyle={platform.os === 'web'
        ? undefined
        : {
            borderRadius: geo().s.pressed.container.shape(),
          }}
    >
      {platform.os === 'web'
        ? (
            <View
              onLayout={ripple.touchProps.onLayout}
              style={[
                ...faceStyle(),
                webFaceState(),
              ]}
            >
              {IS_ANDROID
                ? null
                : ripple.ink(rippleLayer().color)}
              {renderIconSlot(iconState().icon, geo().s.icon.size(), colors().content, iconState().strokeWidth, iconState().filled)}
            </View>
          )
        : (
            <>
              {/* The pressed ink (non-Android): clipped by this view's own rounded,
               morphing frame (overflow:hidden above); color = the press-time state
               layer (frozen per press, see rippleLayer). */}
              {IS_ANDROID
                ? null
                : ripple.ink(rippleLayer().color)}
              {renderIconSlot(iconState().icon, geo().s.icon.size(), colors().content, iconState().strokeWidth, iconState().filled)}
            </>
          )}
    </View>
  )

  return (
    <If when={tooltipLabel() != null} else={control}>
      <Tooltip
        label={tooltipLabel() ?? ''}
        wrapper="neutral"
        reveal={tooltipFocused()}
        testID={props.testID
          ? `${props.testID}-tooltip`
          : undefined}
      >
        {control}
      </Tooltip>
    </If>
  )
}
