/**
 * MD3 Card: elevated, filled and outlined containers; `onPress` makes the
 * card a press host (a `button` by default, or a `link` — see `role` — with
 * the ripple and the state styles).
 *
 * Accessibility contract (cards/accessibility.md):
 * - §Labeling elements: "Directly actionable cards can have the button or link
 *   role, depending on how they're used." — `role` picks it; a static card
 *   stays role-less ("Non-actionable cards are purely containers, so they don't
 *   need a role").
 * - §Dragging and dismissing: "any dragging and swiping interactions need a
 *   single-pointer alternative, like selecting the same actions from a menu.
 *   For example, tapping a card, or pressing and holding, should open a menu to
 *   change its position in a list." The family owns NO drag/swipe/reorder
 *   gesture (there is nothing to give an alternative to yet): the CHANNELS for
 *   the caller's alternative are `onLongPress` (open your own menu/bottom
 *   sheet; keep it off the card — "Ensure that the menu doesn't cover the
 *   card") and `actions` (the same move/delete-style entries as accessible
 *   custom actions). The menu itself, its placement and a static card's
 *   visible menu/button child stay the caller's.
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
/** The actionable card's role (cards/accessibility.md §Labeling elements). */
export type CardRole = 'button' | 'link'

/**
 * One custom accessibility action on the actionable card — the caller's own
 * name/label (never invented here) and its handler. Forwarded to nsh's
 * `accessibilityActions` / `onAccessibilityAction`, so a move/delete action is
 * reachable from assistive tech without dragging (cards/accessibility.md
 * §Dragging and dismissing).
 *
 * PLATFORM LIMIT: nsh exposes custom actions on **iOS** (UIKit
 * `accessibilityCustomActions`, `crates/nsh-platform-ios/src/native_view.rs:129-131`,
 * built at `:266-285`) and **Android** (`AccessibilityNodeInfo` custom actions,
 * `crates/nsh-platform-android/java/com/longbridge/nsh/A11y.java:43`, `:145`).
 * It does NOT expose them on **macOS** (`crates/nsh-platform-macos/src/access.rs:27`
 * “`accessibilityActions` are not exposed”), **Linux** (no custom actions,
 * `crates/nsh-platform-linux/src/access.rs:22`), **GPUI** (in the nodes but no
 * adapter calls them yet, `crates/gpui/nsh-platform-gpui/src/access.rs:71-74`)
 * or the **web** (`updateAria` maps none, `crates/nsh-platform-web/web/nsh.js:2307-2330`).
 * On those platforms the alternatives are the `onLongPress` pointer path and a
 * visible menu/button child.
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
  /**
   * The actionable card's role — cards/accessibility.md §Labeling elements:
   * "Directly actionable cards can have the button or link role, depending on
   * how they're used." Default `"button"`; it is the CALLER's usage decision
   * (a link navigates away, a button acts). Ignored on a static card, which
   * stays role-less ("Non-actionable cards are purely containers, so they
   * don't need a role").
   */
  role?: CardRole
  /**
   * A long press on the actionable card — the page's single-pointer
   * alternative for a drag/swipe interaction (cards/accessibility.md
   * §Dragging and dismissing: "For example, tapping a card, or pressing and
   * holding, should open a menu to change its position in a list"). The
   * CALLER opens its own menu/bottom sheet from here and keeps it off the card
   * ("Ensure that the menu doesn't cover the card"). A long press never also
   * fires `onPress`.
   */
  onLongPress?: (e?: PressEvent) => void
  /**
   * The same alternative actions reachable from assistive tech, without any
   * pointer gesture: forwarded to nsh's `accessibilityActions` +
   * `onAccessibilityAction` (.nsh/types/nsh/types.d.ts:769-770, :816). Names
   * and labels are CALLER data, and the list is inert while the card is
   * disabled. Actionable cards only — a role-less static card has no element
   * for them; give a static card a visible menu/button child instead.
   *
   * Platform boundary (see `CardAccessibilityAction`): iOS and Android expose
   * the actions; macOS, Linux, GPUI and the web do not, where `onLongPress` or a
   * visible menu/button child is the alternative.
   */
  actions?: CardAccessibilityAction[]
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
  /** An actionable card (the press host exists). */
  const actionable = () => props.onPress !== undefined
  /**
   * The custom accessibility actions, forwarded as nsh's opaque name/label
   * pairs (the caller's data, untouched) — inert on a disabled card, like
   * every other press channel (Material's disabled card is inert, so the AT
   * rotor must not offer move/delete on it).
   */
  const cardActions = () =>
    actionable() && !disabled()
      ? (props.actions ?? []).map(action => ({
          name: action.name,
          ...(action.label === undefined
            ? {}
            : { label: action.label }),
        }))
      : []
  /** Dispatch an accessibility action to the caller's handler by name (enabled cards only). */
  const handleAccessibilityAction = (e: { actionName: string }) => {
    if (disabled())
      return
    props.actions?.find(action => action.name === e.actionName)?.onPress()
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
      // Actionable: one named element whose role is the caller's choice
      // (button/link — its content is the name and is presentational);
      // non-actionable: a pure container with NO role and no Tab stop
      // (accessibility.md §Labeling elements "Non-actionable cards are purely
      // containers, so they don't need a role"), whose actionable children
      // stay the stops.
      role={props.onPress
        ? props.role ?? 'button'
        : undefined}
      disabled={props.disabled}
      onPress={props.disabled ? undefined : props.onPress}
      // The single-pointer alternative's OTHER channel: a long press never
      // fires onPress (the caller opens its menu from here).
      onLongPress={actionable() && !disabled()
        ? props.onLongPress
        : undefined}
      // Custom actions for assistive tech (the role-bearing element only).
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
          // The focus row's own elevation (rest in every set), the
          // outlined border swap to on-surface, and the indicator ring
          // outside the container (state layer stays underneath).
          ? {
              ...cardFocusStyle(
                focusLayer(),
                t.focus.container.elevation(),
                t.focus.outline.color() ?? undefined,
              ),
            }
          : undefined
      }
      // The indicator ring is the KEYBOARD cue (`focus-visible:`); the focus
      // state layer and border swap above stay on `focus:`.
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
