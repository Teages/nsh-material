/**
 * MD3 buttons: `Button` and `IconButton`.
 *
 * References:
 * - .agents/skills/material-design/references/components/buttons/{specs,guidelines}.md
 * - .agents/skills/material-design/references/components/icon-buttons/
 *   {guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/{IconButton,ToggleButton}.kt
 * - .agents/skills/material-3/references/androidx-material3/Ripple.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Filled,FilledTonal,Elevated,Outlined,Text}ButtonTokens.kt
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
/** An icon slot: a name from ./icon (sized and coloured by the button) or a caller element. */
export type ButtonIcon = IconSource | JSX.Element

/**
 * NOTE: the page says "increase the weight" but publishes no number; 2.5 is one
 * step above the 2-grid build stroke and matches CircularProgress's.
 */
export const TOGGLE_SELECTED_STROKE_WIDTH = 2.5

/**
 * NOTE: the shared icon set only strokes, and the guidelines want a closed shape
 * filled on a default icon button and on a selected toggle.
 */
const FILLED_BUILTIN_ICONS: ReadonlySet<IconName> = new Set(['favorite', 'star'])

export interface ToggleIconState {
  readonly icon: ButtonIcon | undefined
  /** A Canvas-only weight approximation; undefined leaves the icon unchanged. */
  readonly strokeWidth: number | undefined
  readonly filled: boolean
}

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
 * NOTE: web hit-tests `elementFromPoint` against the border box (`hitSlop` never
 * grows it), so the press host grows to the 48dp target (specs.md "Target
 * sizes") and equal negative margins keep the margin box on the visual box.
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
   * The leading icon while selected. Omitted, `icon` is reused; a built-in glyph
   * gains a heavier stroke and a caller asset is used as-is.
   */
  selectedIcon?: ButtonIcon
  /** Trailing icon: a name (recommended) or an element. */
  trailingIcon?: ButtonIcon
  /** What screen readers read instead of the label; the only name a `children`-only button has. */
  accessibilityLabel?: string
  /** What activating it does, read after a pause (nsh's `accessibilityHint`). */
  accessibilityHint?: string
  /** Ignores presses and applies the disabled container/content tokens. */
  disabled?: boolean
  /** Swaps the leading slot to a spinner, gates presses and reports `busy`. */
  loading?: boolean
  /**
   * Toggle state. Passing it at all makes the button a toggle: it uses the
   * variant's toggle rows, inverts the resting shape and reports `pressed`.
   * A no-op on the text variant.
   */
  selected?: boolean
  /** Stretch to the parent's width instead of hugging the content. */
  fullWidth?: boolean
  onPress?: () => void
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

const IS_ANDROID = platform.os === 'android'

/** NOTE: the hub publishes no minimum width; androidx `ButtonDefaults.MinWidth` supplies it. */
const BUTTON_MIN_WIDTH = 58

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

function pressedCorner(sz: ComponentTokenTree<ButtonSizeTokenContract>): number {
  return sz.pressed.container.shape()
}

/** Which interaction row's content colours paint (`rest` reads the selection's resting row). */
export type ButtonInteraction = 'rest' | 'hovered' | 'focused' | 'pressed'

export interface ButtonStateLayer {
  color: string
  opacity: number
}

/** The resolved colours; `container` / `outline` `null` = transparent / no border. */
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
 * The colours of a `Button` for a variant and toggle/disabled state, read from
 * the component token tree — the same resolver the component runs and the same
 * paths a theme's `useTheme().comp.button.*` reads. Pure data: call it inside
 * JSX/computed when it must be reactive.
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
 * NOTE: with an icon the slot keeps its width (the icon stays mounted, hidden,
 * and the spinner overlays it); without one the spinner widens the button.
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

/** The primary action buttons of MD3: filled, tonal, elevated, outlined and text. */
export function Button(props: ButtonProps) {
  const variant = props.variant ?? 'filled'
  // specs.md Configurations: size defaults to Small (40dp) for M3 and Expressive.
  const size = props.size ?? 'sm'
  const shape = props.shape ?? 'round'
  const ripple = createRipple()
  /**
   * NOTE: nsh looks a context up once, so the tokens bind in the body; the
   * component's own defaults keep an unregistered button rendering.
   */
  const tokens = useCompTokens<ButtonTokenContract>('button', BUTTON_TOKENS)
  const md = useMaterialTheme()
  const sz = tokens[BUTTON_SIZE_TOKENS[size]]
  /**
   * NOTE: nsh has no press-cancel callback; `onPressUp` is the press end
   * (release, move away or cancel), and leave/blur end the other two.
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
   * NOTE: androidx evaluates the ripple colour once per press (Ripple.kt
   * `calculateColor`), and Android's native ripple keeps fading after release —
   * exactly when the toggle flip lands — so a live binding would recolour the
   * in-flight feedback. The ink takes the same frozen layer.
   */
  const rippleLayer = signal<ButtonStateLayer>({
    color: colors().pressed.color,
    opacity: colors().pressed.opacity,
  })
  const captureRippleLayer = () =>
    rippleLayer.set({ color: colors().pressed.color, opacity: colors().pressed.opacity })

  const layeredBackground = (layer: ButtonStateLayer): string | null => {
    const c = colors()
    return c.container === null
      ? withAlpha(layer.color, layer.opacity)
      : blend(c.container, layer.color, layer.opacity)
  }

  /**
   * NOTE: on the web a transparent container paints no `focusStyle` fill, so the
   * resting background composites the hover/focus layer itself.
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

  const engaged = () =>
    props.selected !== undefined
    && tokens[props.variant ?? 'filled'].toggle.on()

  const leadingIcon = computed(() =>
    toggleIconState({
      icon: props.icon,
      selectedIcon: props.selectedIcon,
      selected: engaged() && props.selected === true,
    }),
  )
  const loadingIcon = () => {
    const icon = leadingIcon().icon
    return typeof icon === 'object' && !isIconifyIcon(icon)
      ? icon
      : undefined
  }

  // NOTE: ARIA's button role supports no checked state, so an engaged toggle
  // reports `pressed` (aria-pressed) rather than `checked`. The expression stays
  // inline because a body const would freeze across the undefined→false edge.

  return (
    <View
      // NOTE: spread, never `ref={props.ref}` — the compiler writes a ref value
      // back into the read-only props proxy and the write throws.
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
          // NOTE: a background-color transition from an omitted transparent
          // colour never paints the web focus layer, so that container snaps.
          transitionProperty: colors().container === null
            ? 'borderRadius, borderColor'
            : 'backgroundColor, borderRadius, borderColor',
          // TODO(nsh-android): the Android transition engine lerps colour
          // channels unclamped, so fastSpatial's overshoot lobe wraps out of
          // range (a yellow/cyan/white flash on a toggle flip). Settle the whole
          // transition on the monotonic curve until Android clamps like the Rust
          // core (nsh-core transition.rs).
          ...(IS_ANDROID
            ? settleTransition(
                sz.pressed.container.cornerSize.motion.spring(),
                bezierFrom(md, 'standard'),
              )
            : springTransition(
                sz.pressed.container.cornerSize.motion.spring(),
                bezierFrom(md, 'standard'),
              )),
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
        boxShadow: 'none',
      }}
    >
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
                  // The label rides the container's clock: same settle curve,
                  // so a toggle flip cannot invert the contrast mid-fade.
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

/* ── IconButton ──────────────────────────────────────────────────────── */

export type IconButtonVariant = 'standard' | 'filled' | 'tonal' | 'outlined' | 'tinted'

export type IconButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

/** The hub's width configurations; the container grows around the icon. */
export type IconButtonWidth = 'narrow' | 'default' | 'wide'

/** Which interaction row's content colour paints (`rest` reads the selection's resting row). */
export type IconButtonInteraction = 'rest' | 'hovered' | 'focused' | 'pressed'

export interface IconButtonProps {
  /** The button's root view (focus it, measure it). */
  ref?: ViewRef | ((node: ViewRef) => void)
  /** Emphasis: "standard" (default), "filled", "tonal", "outlined" or "tinted". */
  variant?: IconButtonVariant
  /** Size: "xs" (32dp), "sm" (40dp, default), "md" (56dp), "lg" (96dp) or "xl" (136dp). */
  size?: IconButtonSize
  /** The container's horizontal padding around the icon. */
  width?: IconButtonWidth
  /** The icon: a name from ./icon (coloured by the button) or a caller element. */
  icon: ButtonIcon
  /**
   * The icon while selected. Omitted, `icon` is reused; a built-in closed shape
   * fills, any other built-in gains a heavier stroke and a caller asset is used
   * as-is.
   */
  selectedIcon?: ButtonIcon
  /** What screen readers read. Omitted, `tooltip` is the fallback name. */
  accessibilityLabel?: string
  /**
   * Toggle state. Passing it at all makes the button a toggle: it uses the
   * toggle rows, inverts the resting shape and reports `pressed`.
   */
  selected?: boolean
  /** Ignores presses and applies the disabled container/content tokens. */
  disabled?: boolean
  /** Reports `expanded` (`aria-expanded`) for a surface this control opens. */
  expanded?: boolean
  /**
   * A hover/long-press tooltip; the wrapper is neutral (out of the a11y tree and
   * the Tab order), so this button stays the one element and the one stop.
   */
  tooltip?: string
  /**
   * Whether the button is a keyboard focus stop; `false` lets an owner run the
   * stops itself (roving focus).
   */
  focusable?: boolean
  /** Run in ADDITION to the built-in focus state (roving-focus wiring). */
  onFocus?: () => void
  onBlur?: () => void
  onPress?: () => void
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

export interface IconButtonStateLayerValues {
  color: string
  opacity: number
}

/** The resolved colours; `container` / `outline` `null` = transparent / no border. */
export interface IconButtonColors {
  container: string | null
  content: string
  outline: AnimatedColor | null
  hovered: IconButtonStateLayerValues
  focused: IconButtonStateLayerValues
  pressed: IconButtonStateLayerValues
}

/**
 * The colours of an `IconButton` for a variant and toggle/disabled state, read
 * from the component token tree — the same resolver the component runs. `tokens`
 * is required because a context lookup happens once, in the body. Pure data:
 * call it inside JSX/computed when it must be reactive.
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
    hovered: layer(set.hovered),
    focused: layer(set.focused),
    pressed: layer(set.pressed),
  }
}

/** The icon-only actions of MD3: standard, filled, tonal, outlined and tinted. */
export function IconButton(props: IconButtonProps) {
  const ripple = createRipple()

  const tokens = useCompTokens<IconButtonTokenContract>('iconButton', ICON_BUTTON_TOKENS)
  const md = useMaterialTheme()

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
  /** See Button's interaction signals. */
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

  /** Frozen per press, as Button's `rippleLayer`. */
  const rippleLayer = signal<IconButtonStateLayerValues>({
    color: colors().pressed.color,
    opacity: colors().pressed.opacity,
  })
  const captureRippleLayer = () =>
    rippleLayer.set({ color: colors().pressed.color, opacity: colors().pressed.opacity })

  const layeredBackground = (layer: IconButtonStateLayerValues): string | null => {
    const c = colors()
    return c.container === null
      ? withAlpha(layer.color, layer.opacity)
      : blend(c.container, layer.color, layer.opacity)
  }

  const restRadius = () => {
    const { s } = geo()
    return props.selected
      ? s.selected.container.shape.round()
      : s.container.shape.round()
  }

  const iconState = computed(() =>
    toggleIconState({
      icon: props.icon,
      selectedIcon: props.selectedIcon,
      selected: props.selected === true,
      // Default buttons fill; a passed `selected` (true or false) is a toggle.
      preferFilled: props.selected === undefined,
    }),
  )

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
      // Settled like Button's (the Android colour lerp).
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
  /** The web face; the hit host stays transparent, so it cannot carry the layers. */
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
