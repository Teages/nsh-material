/**
 * MD3 Expressive buttons for nsh, rebuilt on the token-data architecture
 * (L1 ./token-data.ts + ./icon-button.json + sys.json →
 * L2 ../../foundation/theme.ts → this renderer). `Button` is the reference
 * implementation of the layering; `IconButton` follows it exactly — its
 * official token sets (md.comp.icon-button.*) live in
 * ./icon-button.json (icon-button tokens).
 *
 * ── Where every value comes from ─────────────────────────────────
 * - Sizes xs/sm/md/lg/xl: height 32/40/56/96/136, leading/trailing space
 *   12/16/24/48/64, icon-label space 8/8/8/12/16, icon size 20/20/24/32/40,
 *   outlined border width 1/1/1/2/3, typescale label-large ×2,
 *   title-medium, headline-small, headline-large.
 * - Shape: every size rests ROUND (`full` = half the height); on press the
 *   corner MORPHS DOWN to small(8)/medium(12)/large(16) per size — the
 *   Expressive press shape shift, spring `fast.spatial` per the token
 *   set. (The pre-rebuild library morphed lg/xl UP to a pill — reversed.)
 * - Variants per the current md.comp.button.* color sets: outlined uses an
 *   `outline-variant` border with `on-surface-variant` content; disabled
 *   containers are `on-surface` at 0.10 with content at 0.38.
 * - State layers: hover 8% / focus 10% / pressed 10% of the content
 *   color (md.sys.state.*). Elevated rests at elevation level 1; hover
 *   elevation is NOT applied (hub marks that token obsolete).
 *
 * ── Single press-feedback strategy (engine-verified) ───────────────────
 * nsh applies `activeStyle` on every platform and draws `android.ripple`
 * on Android at the same time (platform-specific.md shows both active),
 * so layering both would double the pressed feedback. M3 on Android
 * renders the PRESSED state layer as a native ripple; on other platforms
 * it is a flat overlay. Therefore: on Android the pressed feedback is the
 * ripple alone (content color at the 10% pressed alpha) and activeStyle
 * carries only the shape morph; hover/focus state layers stay on every
 * platform (Android pointers hover without rippling).
 *
 * ── Icon contract ──────────────────────────────────────────────────────
 * `icon`/`trailingIcon` accept an icon NAME or a JSX element. A name is
 * rendered by this component at the size token of the button's size, in
 * the variant's content color (disabled included) — the spec-true path.
 * A passed element renders as-is and owns its size and color (escape
 * hatch; icons draw on Canvas and cannot inherit the container color).
 *
 * ── Deviations from the token data (framework limits, not choices) ─────
 * - The press corner morph runs on a CSS transition approximating the
 *   `fast.spatial` spring (springTransition, ../../foundation/theme.ts documents the
 *   math); AnimatedValue cannot bind borderRadius in nsh.
 * - The leading-space tokens are applied uniformly; androidx shrinks the
 *   40dp baseline start padding to 16dp only with a leading icon, which
 *   equals that size's token anyway (behavior.minWidthSource note).
 */

import type { JSX } from 'nsh'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/component-tokens'
import type { IconName } from '../../foundation/icon'

import type { ElevationRow } from '../../foundation/material-theme'
import type { IconButtonInteractionContract, IconButtonTokenContract } from './icon-button-tokens'
import type { ButtonDisabledContract, ButtonSizeTokenContract, ButtonStateSetContract, ButtonToggleStateContract, ButtonTokenContract } from './tokens'
import { computed, platform, signal, Text, View } from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { Icon } from '../../foundation/icon'
import { createRipple } from '../../foundation/ripple'
import {
  blend,
  hitSlopForTarget,
  springTransition,
  withAlpha,
} from '../../foundation/theme'
import { CircularProgress } from '../progress'
import {
  ICON_BUTTON_SIZE_TOKENS,
  ICON_BUTTON_TOKENS,

} from './icon-button-tokens'
import { BUTTON_TOKEN_DATA as buttonData } from './token-data'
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
export type ButtonIcon = IconName | JSX.Element

export interface ButtonProps {
  /** Visual emphasis: "filled" (default) > "tonal" > "elevated" > "outlined" > "text". */
  variant?: ButtonVariant
  /** Expressive size: xs 32, sm 40, md 56 (default), lg 96, xl 136 high. */
  size?: ButtonSize
  /** Container silhouette: "round" (default, pill) or "square" (per-size corner). */
  shape?: ButtonShape
  /** Label text (rendered unless `children` is given). */
  label?: string
  /** Custom content; overrides `label` and the icon slots. */
  children?: JSX.Element
  /** Leading icon: a name (recommended) or an element. */
  icon?: ButtonIcon
  /** Trailing icon: a name (recommended) or an element. */
  trailingIcon?: ButtonIcon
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
   * a toggle (its accessibility state reports `checked`); the caller flips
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
 * Renders an icon slot per the icon contract (name → sized + colored Icon;
 * element → untouched).
 */
function renderIconSlot(
  spec: ButtonIcon | undefined,
  size: number,
  color: string,
): JSX.Element | null {
  if (spec === undefined)
    return null
  return typeof spec === 'string'
    ? <Icon name={spec as IconName} size={size} color={color} />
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
 * button a toggle — it reports `accessibilityState.checked` under the
 * `checkbox` role (see the body comment for why button+checked is not a
 * valid combo), uses the variant's TOGGLE color rows (a toggle-filled
 * button rests surface-container/on-surface-variant, selected fills
 * primary), and inverts its resting shape (round → the per-size selected
 * corner, square → full); pressed still wins with the shared pressed
 * shape. The text variant has no toggle per the hub spec ("There is no
 * toggle text button") — `selected` is a documented no-op there.
 */
export function Button(props: ButtonProps) {
  const variant = props.variant ?? 'filled'
  const size = props.size ?? 'md'
  const shape = props.shape ?? 'round'
  const ripple = createRipple()
  /**
   * The Button's own component tokens (md.comp.button.*), bound to the
   * nearest theme. Bound here, in the body, because a context lookup happens
   * once; this is also why an UNREGISTERED button still renders: the defaults
   * live in the component's definition, not in the app's theme type.
   */
  const tokens = useCompTokens<ButtonTokenContract>('button', BUTTON_TOKENS)
  /**
   * This instance's size row (`md.comp.button.<size>.*`). The handle is
   * bound here; every VALUE is read inside a JSX expression below, so a
   * theme override of a size token re-resolves instead of freezing.
   */
  const sz = tokens[BUTTON_SIZE_TOKENS[size]]
  /**
   * The live interaction for the label/icon content rows. nsh gives no
   * press-cancel callback, but `onPressUp` IS "the press ended: released,
   * moved away or cancelled" (ops.rs), and `onHoverOut` / `onBlur` end the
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

  // Accessibility role: an engaged toggle reports `checkbox` +
  // `accessibilityState.checked`, NOT `button` + checked — ARIA's button
  // role supports no checked state (the W3C APG button pattern expresses
  // toggles with `aria-pressed`, which nsh v0.3.0 has no pressed state
  // for), and the web mapping renders button+checked as the invalid
  // `role="button" aria-checked` combo. `checkbox` + checked is valid on
  // every platform mapping (web role=checkbox + aria-checked, GTK
  // Checked, AXCheckBox value, UIA Toggle pattern, Android checked state)
  // and matches androidx's ToggleButton (Role.Checkbox). Plain buttons
  // keep role="button" (and carry no checked state). The ternary lives
  // in the JSX expression, not a body local: nsh runs component bodies
  // once per mount, so a frozen `const` would desync the role from the
  // (reactive) checked state when `selected` crosses the undefined
  // boundary (undefined→false must swap the role, false→undefined must
  // swap it back).

  return (
    <View
      role={engaged()
        ? 'checkbox'
        : 'button'}
      disabled={props.disabled}
      onPress={props.loading ? undefined : props.onPress}
      accessibilityState={
        engaged() || props.loading || props.disabled
          ? {
              ...(engaged()
                ? { checked: !!props.selected }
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
        if (!props.disabled && !props.loading)
          ripple.touchProps.onTouchStart(e)
      }}
      onHoverMove={ripple.touchProps.onHoverMove}
      onHoverIn={() => {
        if (!props.disabled && !props.loading)
          hoveredState.set(true)
      }}
      onHoverOut={() => {
        hoveredState.set(false)
        ripple.touchProps.onHoverOut()
      }}
      onFocus={() => {
        if (!props.disabled && !props.loading)
          focusedState.set(true)
      }}
      onBlur={() => focusedState.set(false)}
      onPressDown={() => {
        if (props.disabled || props.loading)
          return
        pressedState.set(true)
        ripple.touchProps.onPressDown()
      }}
      onPressUp={() => {
        pressedState.set(false)
        ripple.touchProps.onPressUp()
      }}
      onLayout={ripple.touchProps.onLayout}
      android={{
        ripple: {
          color: withAlpha(colors().pressed.color, colors().pressed.opacity),
          foreground: true,
        },
      }}
      class={props.class}
      style={[
        {
          height: sz.container.height(),
          paddingLeft: sz.leadingSpace(),
          paddingRight: sz.trailingSpace(),
          borderRadius: restCorner(sz, shape, engaged() && props.selected === true),
          borderWidth: variant === 'outlined' && colors().outline
            ? sz.outlined.outline.width()
            : 0,
          borderColor: colors().outline ?? undefined,
          backgroundColor: colors().container ?? undefined,
          ...(colors().elevation.boxShadow === null
            ? {}
            : { boxShadow: colors().elevation.boxShadow }),
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          columnGap: sz.iconLabelSpace(),
          minWidth: buttonData.behavior.minWidth,
          alignSelf: props.fullWidth ? undefined : 'flex-start',
          ...(props.fullWidth
            ? { width: '100%' }
            : {}),
          transitionProperty: 'backgroundColor, borderRadius, borderColor',
          ...springTransition(sz.pressed.container.cornerSize.motion.spring()),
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
       morphing frame (overflow:hidden above); color = the state layer's
       content color, selection-aware. */}
      {IS_ANDROID
        ? null
        : ripple.ink(colors().pressed.color)}
      {props.loading
        ? (
            <LoadingSlot
              icon={typeof props.icon === 'object'
                ? props.icon
                : undefined}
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
            renderIconSlot(props.icon, sz.icon.size(), colors().icon)
          )}
      {props.children
        ?? (props.label != null
          ? (
              <Text style={[
                sz.labelText(),
                { color: colors().labelText },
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
 * ./icon-button.json): the same L1→L4 layering and the single
 * ripple strategy as Button above. Expressive configurations are on the
 * API: the five hub size sets via `size` (Button's xs/sm/md/lg/xl names)
 * and the three hub width configurations via `width` (narrow/default/
 * wide); the `tinted` variant is component-owned (see the data's
 * variant.tinted.sourceNote — no hub or androidx token set exists).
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
   * What screen readers read. Icon-only buttons have no text, so callers
   * should always label them (no default is provided).
   */
  accessibilityLabel?: string
  /**
   * Toggle state: selected containers/colors and the inverted rest shape
   * per the MD3 icon button spec. Passing it at all makes the button a
   * toggle (its accessibility state reports `checked`); the caller flips
   * it from `onPress` (controlled, like Button's contract).
   */
  selected?: boolean
  /** Ignores presses and applies the disabled container/content tokens. */
  disabled?: boolean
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
 * it reports `accessibilityState.checked`, and the selected state swaps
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
 * have a target size of 48x48dp or larger") is lifted by hit-slop over
 * BOTH axes — the narrow widths of the two small sizes are under 48dp
 * wide.
 */
export function IconButton(props: IconButtonProps) {
  const ripple = createRipple()

  /**
   * The component's own tokens (`md.comp.iconButton.*`), bound in the body
   * exactly as the app registers/overrides them.
   */
  const tokens = useCompTokens<IconButtonTokenContract>('iconButton', ICON_BUTTON_TOKENS)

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
   * `onHoverOut` / `onBlur` end the other two, so no signal sticks past its
   * state. Disabled presses never set them (the resolver also reads the
   * disabled row first).
   */
  const hoveredState = signal(false)
  const focusedState = signal(false)
  const pressedState = signal(false)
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

  return (
    <View
      role="button"
      disabled={props.disabled}
      onPress={props.disabled ? undefined : props.onPress}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={
        props.selected !== undefined || props.disabled
          ? {
              ...(props.selected !== undefined
                ? { checked: !!props.selected }
                : {}),
              ...(props.disabled
                ? { disabled: true }
                : {}),
            }
          : undefined
      }
      hitSlop={hitSlopForTarget(geo().width, geo().s.container.height())}
      testID={props.testID}
      onTouchStart={(e) => {
        if (!props.disabled)
          ripple.touchProps.onTouchStart(e)
      }}
      onHoverMove={ripple.touchProps.onHoverMove}
      onHoverIn={() => {
        if (!props.disabled)
          hoveredState.set(true)
      }}
      onHoverOut={() => {
        hoveredState.set(false)
        ripple.touchProps.onHoverOut()
      }}
      onFocus={() => {
        if (!props.disabled)
          focusedState.set(true)
      }}
      onBlur={() => focusedState.set(false)}
      onPressDown={() => {
        if (props.disabled)
          return
        pressedState.set(true)
        ripple.touchProps.onPressDown()
      }}
      onPressUp={() => {
        pressedState.set(false)
        ripple.touchProps.onPressUp()
      }}
      onLayout={ripple.touchProps.onLayout}
      android={{
        ripple: {
          color: withAlpha(colors().pressed.color, colors().pressed.opacity),
          foreground: true,
        },
      }}
      class={props.class}
      style={[
        {
          width: geo().width,
          height: geo().s.container.height(),
          borderRadius: restRadius(),
          borderWidth: colors().outline
            ? geo().s.outlined.outline.width()
            : 0,
          borderColor: colors().outline ?? undefined,
          backgroundColor: colors().container ?? undefined,
          alignItems: 'center',
          justifyContent: 'center',
          transitionProperty: 'backgroundColor, borderRadius, borderColor',
          ...springTransition(geo().s.pressed.container.cornerSize.motion.spring()),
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
      activeStyle={{
        borderRadius: geo().s.pressed.container.shape(),
      }}
    >
      {/* The pressed ink (non-Android): clipped by this view's own rounded,
       morphing frame (overflow:hidden above); color = the pressed
       state-layer color, selection-aware. */}
      {IS_ANDROID
        ? null
        : ripple.ink(colors().pressed.color)}
      {renderIconSlot(props.icon, geo().s.icon.size(), colors().content)}
    </View>
  )
}
