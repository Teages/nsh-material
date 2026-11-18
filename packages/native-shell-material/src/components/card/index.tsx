/**
 * MD3 Card: elevated, filled and outlined containers; `onPress` makes the card
 * a press host (a `button` by default, or a `link` — see `role`).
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
import { cardActiveStyle, cardDisabledStyle, cardFocusIndicator, cardFocusStyle, cardHoverStyle } from './styles'
import {
  CARD_TOKEN_NAMES,
  CARD_TOKENS,

} from './tokens'

export * from './tokens'

export type CardVariant = 'elevated' | 'filled' | 'outlined'
/** The actionable card's role (default `"button"`; cards/accessibility.md §Labeling elements). */
export type CardRole = 'button' | 'link'

/**
 * One custom accessibility action on the actionable card: the caller's own name/label and its handler.
 *
 * TODO(nsh): nsh forwards `accessibilityActions` on iOS and Android only; macOS, Linux, GPUI and
 * the web drop them — remove when every platform maps them, and keep `onLongPress` or a visible
 * menu/button child as the alternative until then.
 */
export interface CardAccessibilityAction {
  /** The platform action name the handler matches (`onAccessibilityAction.actionName`). */
  name: string
  /** The spoken label for the action. */
  label?: string
  /** Runs when assistive tech invokes the action. */
  onPress: () => void
}

export interface CardProps {
  /** Visual treatment per the hub's three token sets (default "filled"). */
  variant?: CardVariant
  /**
   * Makes the card pressable (an implied button). The pressable card is one accessibility element
   * named by its content, so it must NOT contain buttons, links or other actionable content
   * (accessibility.md §Interaction & style: "An action shouldn't be placed on an actionable
   * surface.") — use a non-actionable card with the actions inside instead.
   */
  onPress?: (e?: PressEvent) => void
  /**
   * The actionable card's role, the caller's usage decision (default `"button"`). Ignored on a
   * static card, which stays role-less (accessibility.md §Labeling elements).
   */
  role?: CardRole
  /**
   * Long press on the actionable card — the single-pointer alternative for a drag/swipe
   * (cards/accessibility.md §Dragging and dismissing): the caller opens its own menu here and
   * keeps it off the card. Never fires `onPress` as well.
   */
  onLongPress?: (e?: PressEvent) => void
  /**
   * The same alternative actions from assistive tech (caller-owned names and labels); inert while
   * the card is disabled. Actionable cards only — give a static card a visible menu/button child.
   */
  actions?: CardAccessibilityAction[]
  /** Blocks presses and applies the variant's disabled rows. */
  disabled?: boolean
  /**
   * Caller-owned content; purely decorative media must be hidden from assistive tech by the caller
   * (accessibility.md §Labeling elements).
   */
  children?: JSX.Element
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

const PADDING_H = 16
/** NOTE: the hub publishes left/right padding only; top/bottom reuse it. */
const PADDING_V = 16

const IS_ANDROID = platform.os === 'android'

/** The MD3 card container: the variant's shape, padding, container row and — with `onPress` — its interaction states. */
export function Card(props: CardProps) {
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
  const actionable = () => props.onPress !== undefined
  const cardActions = () =>
    actionable() && !disabled()
      ? (props.actions ?? []).map(action => ({
          name: action.name,
          ...(action.label === undefined
            ? {}
            : { label: action.label }),
        }))
      : []
  const handleAccessibilityAction = (e: { actionName: string }) => {
    if (disabled())
      return
    props.actions?.find(action => action.name === e.actionName)?.onPress()
  }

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
      // Static cards stay role-less, so their actionable children keep the stops
      // (accessibility.md §Labeling elements).
      role={props.onPress
        ? props.role ?? 'button'
        : undefined}
      disabled={props.disabled}
      onPress={props.disabled ? undefined : props.onPress}
      onLongPress={actionable() && !disabled()
        ? props.onLongPress
        : undefined}
      {...(cardActions().length === 0
        ? {}
        : {
            accessibilityActions: cardActions(),
          })}
      {...(cardActions().length === 0
        ? {}
        : { onAccessibilityAction: handleAccessibilityAction })}
      onTouchStart={props.onPress ? onTouchStart : undefined}
      onPressDown={props.onPress ? onPressDown : undefined}
      onPressUp={props.onPress ? ripple.touchProps.onPressUp : undefined}
      onLayout={props.onPress ? ripple.touchProps.onLayout : undefined}
      android={
        props.onPress
          ? {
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
          ? {
              ...cardFocusStyle(
                focusLayer(),
                t.focus.container.elevation(),
                t.focus.outline.color() ?? undefined,
              ),
            }
          : undefined
      }
      focusVisibleStyle={
        props.onPress
          ? cardFocusIndicator(
              t.focus.indicator.color(),
              t.focus.indicator.thickness(),
              t.focus.indicator.outline.offset(),
            )
          : undefined
      }
      activeStyle={
        props.onPress
          ? cardActiveStyle(
              t.pressed.container.elevation(),
              t.pressed.outline.color() ?? undefined,
            )
          : undefined
      }
      disabledStyle={cardDisabledStyle(
        t.disabled.container.color() !== null
          ? container()
          : undefined,
        disabledBorder(),
        t.disabled.container.elevation(),
      )}
    >
      {!IS_ANDROID && props.onPress
        ? ripple.ink(t.pressed.stateLayer.color())
        : null}
      {props.children}
    </View>
  )
}
