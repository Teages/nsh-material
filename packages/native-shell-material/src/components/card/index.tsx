/**
 * MD3 Card: elevated, filled and outlined containers; `onPress` makes the
 * card a press host (role="button", ripple, state styles).
 *
 * References:
 * - .agents/skills/material-design/references/components/cards/{specs,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Card.kt
 */

import type { GestureResponderEvent, JSX, PressEvent } from 'nsh'
import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { CardTokenContract, CardVariantTokenContract } from './tokens'

import { computed, platform, View } from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { blend, springTransition, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, springFrom } from '../../foundation/token/read'
import { cardActiveStyle, cardDisabledStyle, cardFocusStyle, cardHoverStyle } from './styles'
import {
  CARD_TOKEN_NAMES,
  CARD_TOKENS,

} from './tokens'

export * from './tokens'

// UNIMPLEMENTED(configuration): the actionable card's link role — .agents/skills/material-design/references/components/cards/accessibility.md §Labeling elements "Directly actionable cards can have the button or link role, depending on how they're used."; `onPress` always reports role="button" (CardProps exposes no role choice; the repo reserves `link` for targets outside the app).
// UNIMPLEMENTED(behavior): drag/swipe reorder's single-pointer alternative — .agents/skills/material-design/references/components/cards/accessibility.md §Dragging and dismissing "To meet Material's accessibility standards, any dragging and swiping interactions need a single-pointer alternative, like selecting the same actions from a menu."; Card exposes no drag/swipe reorder gesture or menu, so a caller adding one must provide the alternative (a menu/bottom sheet) and keep it off the card while dragging.

export type CardVariant = 'elevated' | 'filled' | 'outlined'

export interface CardProps {
  /** Visual treatment per the hub's three token sets (default "filled"). */
  variant?: CardVariant
  /**
   * Makes the card pressable (an implied button — accessibility.md:
   * actionable cards ripple; static ones don't). The pressable card is ONE
   * accessibility element named by its content: nsh's pressable wrapper is a
   * single element on iOS (and an ARIA button's content is presentational), so
   * it must NOT contain buttons, links or other actionable content —
   * accessibility.md §Interaction & style: "An action shouldn't be placed on
   * an actionable surface." Use a non-actionable card with the actions inside
   * instead.
   */
  onPress?: (e?: PressEvent) => void
  /** Blocks presses and applies the variant's disabled rows. */
  disabled?: boolean
  /**
   * Caller-owned content. Decorative media (a purely illustrative image or
   * icon) must be hidden from assistive tech by the caller —
   * accessibility.md §Labeling elements: "If an image in a card is purely
   * decorative, hide it from screen readers." The card does not inspect
   * children.
   */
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

const PADDING_H = 16
/** The hub specifies left/right padding only; top/bottom reuse it. */
const PADDING_V = 16

/** Android draws the native ripple; other platforms render the ink. */
const IS_ANDROID = platform.os === 'android'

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
  const t = tokens[variant]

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
  /** `null` color = no disabled border. */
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
  const onPressDown = (e: PressEvent) => {
    if (props.onPress && !props.disabled)
      ripple.touchProps.onPressDown(e)
  }

  return (
    <View
      testID={props.testID}
      // Actionable: one named button element (its content is the name and is
      // presentational); non-actionable: a pure container with NO role and no
      // Tab stop (accessibility.md §Labeling elements "Non-actionable cards
      // are purely containers, so they don't need a role"), whose actionable
      // children stay the stops.
      role={props.onPress ? 'button' : undefined}
      disabled={props.disabled}
      onPress={props.disabled ? undefined : props.onPress}
      onTouchStart={props.onPress ? onTouchStart : undefined}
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
          paddingLeft: PADDING_H,
          paddingRight: PADDING_H,
          paddingTop: PADDING_V,
          paddingBottom: PADDING_V,
          backgroundColor: container(),
          borderWidth: t.outline.width(),
          borderColor: t.outline.color() ?? undefined,
          boxShadow: t.container.elevation().boxShadow ?? undefined,
          // Clips the (non-Android) ink at the morphing rounded frame.
          overflow: 'hidden',
          transitionProperty: 'backgroundColor, borderColor, boxShadow',
          ...springTransition(springFrom(md, 'fastEffects'), bezierFrom(md, 'standard')),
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
