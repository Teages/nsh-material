/**
 * MD3 Card for nsh, rebuilt on the token-data architecture (L1
 * ./tokens.json + sys.json → L2 ../../foundation/theme.ts → this renderer;
 * ../button/index.tsx is the reference implementation this follows).
 *
 * ── Where every value comes from ───────────────────────────────────────
 * The COLOR/dimension tables are component tokens in ./tokens.ts (md.comp.<variant>Card.*:
 * containers, state layers, the outlined per-state border and the disabled
 * rows — sources and androidx deltas cited there). This file keeps the
 * non-color data from ./tokens.json: corner medium (12dp), 16dp side
 * paddings, the per-state elevation rows (rest at L0/L1/L0, lifting ONE
 * level on HOVER; focus/pressed/disabled stay at rest) and the outlined
 * 1dp border width. Every state style is built by ./styles from THAT state's
 * elevation row, so overriding `focus.container.elevation` (or the disabled
 * row) changes what focus/disabled draws, not only what the token tree reads.
 * - The hub ships THREE card sets (md.comp.filled/elevated/outlined-card,
 *   25/25/31 tokens); the hub defines NO Expressive card forms beyond the
 *   classic trio (guidelines name only the container-transform motion
 *   pattern).
 * - State-layer opacities are the md.sys.state alphas (the layer color is
 *   constant across states — no swapped pressed pairs here).
 *
 * ── Pressable vs static ───────────────────────────────────────────────
 * A card with `onPress` is a press host (accessibility.md: "a touch
 * ripple appears across the card"; "non-actionable cards don't ripple"):
 * role="button" + the single ripple strategy (Android native
 * android.ripple at on-surface @ the 10% pressed alpha, the ported
 * ./ripple ink elsewhere clipped by the card's own rounded frame), and
 * hover/focus as flat on-surface blends + the one-level hover elevation
 * lift on the element itself. A card without onPress is a static
 * surface — no role, no state styles, no ripple.
 *
 * ── Deviations (framework limits, recorded in card.json) ──────────────
 * - Elevation/hover/color transitions run as CSS transitions
 *   approximating the fast.effects spring (fab.tsx hover-elevation
 *   precedent); androidx springs elevation and SNAPS to the disabled
 *   level with no transition (its disabled level equals rest here).
 * - Children keep their own colors (no androidx contentColor
 *   propagation; recorded under notExposed.contentColor).
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component
 * bodies (the body runs once per mount) — every token read lives in the
 * `colors` computed or inside a JSX expression, so theme and appearance
 * switches re-resolve.
 */

import type { GestureResponderEvent, JSX, PressEvent } from 'nsh'
import type { ComponentDefaults } from '../../foundation/component-tokens'
import type { CardTokenContract, CardVariantTokenContract } from './tokens'

import { computed, platform, View } from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { useMaterialTheme } from '../../foundation/material-theme'
import { createRipple } from '../../foundation/ripple'
import { blend, springFrom, springTransition, withAlpha } from '../../foundation/theme'
import { cardActiveStyle, cardDisabledStyle, cardFocusStyle, cardHoverStyle } from './styles'
import {
  CARD_TOKEN_NAMES,
  CARD_TOKENS,

} from './tokens'
import data from './tokens.json'

export * from './tokens'

export type CardVariant = 'elevated' | 'filled' | 'outlined'

export interface CardProps {
  /** Visual treatment per the hub's three token sets (default "filled"). */
  variant?: CardVariant
  /**
   * Makes the card pressable (an implied button — accessibility.md:
   * actionable cards ripple; static ones don't).
   */
  onPress?: (e?: PressEvent) => void
  /** Blocks presses and applies the variant's disabled rows. */
  disabled?: boolean
  children?: JSX.Element
  /**
   * Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles).
   */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

/** The geometry columns ./tokens.json keeps (measurements, not tokens). */
/** The geometry rows of ./tokens.json: each length carries its citation. */
interface GeometryData {
  paddingH: { dp: number }
  paddingV: { dp: number }
}

const GEOMETRY = data.geometry as GeometryData

/**
 * Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ink.
 */
const IS_ANDROID = platform.os === 'android'

/** The card's enabled container / disabled selection. */
/**
 * The containers of MD3: elevated, filled and outlined cards. Content
 * (children) is caller-owned; the card draws the hub's container, shape,
 * paddings and — when `onPress` is given — the ripple and interaction
 * states.
 */
export function Card(props: CardProps) {
  // The reading scope for the container's color transition.
  const md = useMaterialTheme()
  const variant = props.variant ?? 'filled'
  const ripple = createRipple()
  /**
   * The three hub sets are SEPARATE component-token namespaces (the hub
   * spells the variant as a prefix: `md.comp.filled-card`), so each is bound
   * under its own name. Bound here, in the body, because a context lookup
   * happens once; this is also why an UNREGISTERED card still renders: the
   * defaults live in the component's definitions, not in the app's theme
   * type.
   */
  const tokens = {
    elevated: useCompTokens<CardTokenContract['elevated']>(
      CARD_TOKEN_NAMES.elevated,
      CARD_TOKENS.elevated as ComponentDefaults<CardVariantTokenContract>,
    ),
    filled: useCompTokens<CardTokenContract['filled']>(
      CARD_TOKEN_NAMES.filled,
      CARD_TOKENS.filled as ComponentDefaults<CardVariantTokenContract>,
    ),
    outlined: useCompTokens<CardTokenContract['outlined']>(
      CARD_TOKEN_NAMES.outlined,
      CARD_TOKENS.outlined as ComponentDefaults<CardVariantTokenContract>,
    ),
  } satisfies { [K in CardVariant]: unknown }
  /** The variant's token group. */
  const t = tokens[variant]

  // Only the values that are genuinely COMPUTED stay as accessors: the
  // disabled selection and the M3 state-layer composites (`blend`/`withAlpha`).
  // Every plain leaf below is read at its consuming JSX expression instead.
  const disabled = () => props.disabled === true
  const enabledContainer = () => t.container.color()
  const container = computed(() => {
    const row = t.disabled.container
    const color = row.color()
    return disabled() && color !== null
      ? withAlpha(color, row.opacity())
      : enabledContainer()
  })
  const hoverLayer = computed(() =>
    blend(enabledContainer(), t.hover.stateLayer.color(), t.hover.stateLayer.opacity()),
  )
  const focusLayer = computed(() =>
    blend(enabledContainer(), t.focus.stateLayer.color(), t.focus.stateLayer.opacity()),
  )
  const pressedRipple = computed(() =>
    withAlpha(t.pressed.stateLayer.color(), t.pressed.stateLayer.opacity()),
  )
  /**
   * The disabled border, composited from its color + opacity tokens
   * (`null` = draw no disabled border).
   */
  const disabledBorder = () => {
    const row = t.disabled.outline
    const color = row.color()
    return color === null
      ? undefined
      : withAlpha(color as string, row.opacity())
  }
  /**
   * Press handlers only run for actionable, enabled cards (the ripple
   * instance is inert otherwise).
   */
  const onTouchStart = (e: GestureResponderEvent) => {
    if (props.onPress && !props.disabled)
      ripple.touchProps.onTouchStart(e)
  }
  const onPressDown = () => {
    if (props.onPress && !props.disabled)
      ripple.touchProps.onPressDown()
  }

  return (
    <View
      testID={props.testID}
      role={props.onPress ? 'button' : undefined}
      disabled={props.disabled}
      onPress={props.disabled ? undefined : props.onPress}
      onTouchStart={props.onPress ? onTouchStart : undefined}
      onHoverMove={props.onPress ? ripple.touchProps.onHoverMove : undefined}
      onHoverOut={props.onPress ? ripple.touchProps.onHoverOut : undefined}
      onPressDown={props.onPress ? onPressDown : undefined}
      onPressUp={props.onPress ? ripple.touchProps.onPressUp : undefined}
      onLayout={props.onPress ? ripple.touchProps.onLayout : undefined}
      android={
        props.onPress
          ? {
              // Native ripple at the pressed state-layer alpha; the
              // card's own rounded frame clips it (foreground).
              ripple: {
                color: pressedRipple(),
                foreground: true,
              },
            }
          : undefined
      }
      class={props.class}
      style={[
        {
          borderRadius: t.container.shape(),
          paddingLeft: GEOMETRY.paddingH.dp,
          paddingRight: GEOMETRY.paddingH.dp,
          paddingTop: GEOMETRY.paddingV.dp,
          paddingBottom: GEOMETRY.paddingV.dp,
          backgroundColor: container(),
          borderWidth: t.outline.width(),
          borderColor: t.outline.color() ?? undefined,
          boxShadow: t.container.elevation().boxShadow ?? undefined,
          // Clips the (non-Android) ink at the morphing rounded frame.
          overflow: 'hidden',
          transitionProperty: 'backgroundColor, borderColor, boxShadow',
          ...springTransition(springFrom(md, 'fastEffects')),
        },
        props.style,
      ]}
      hoverStyle={
        props.onPress
          ? cardHoverStyle(hoverLayer(), t.hover.container.elevation())
          : undefined
      }
      focusStyle={
        props.onPress
          // The focus row's own elevation (rest in every set) and —
          // outlined only — the row's border swap to on-surface.
          ? cardFocusStyle(
              focusLayer(),
              t.focus.container.elevation(),
              t.focus.outline.color() ?? undefined,
            )
          : undefined
      }
      activeStyle={
        props.onPress
          // Pressed elevation = rest: cancels the hover lift while
          // pressed (active wins over hover/focus); the pressed outline
          // equals rest, so it restores the border against focus.
          ? cardActiveStyle(
              t.pressed.container.elevation(),
              t.pressed.outline.color() ?? undefined,
            )
          : undefined
      }
      disabledStyle={cardDisabledStyle(
        // Elevated/filled: the hub's disabled container row; outlined: no
        // container row (keeps its surface) — both undefined-safe here.
        t.disabled.container.color() !== null
          ? container()
          : undefined,
        disabledBorder(),
        t.disabled.container.elevation(),
      )}
    >
      {/* The pressed ink (non-Android): clipped by this view's own
          rounded frame (overflow:hidden above); color = on-surface. */}
      {!IS_ANDROID && props.onPress
        ? ripple.ink(t.pressed.stateLayer.color())
        : null}
      {props.children}
    </View>
  )
}
