/**
 * MD3 Card: elevated, filled and outlined containers; `onPress` makes the card
 * a press host (a `button` by default, or a `link` — see `role`).
 *
 * The family is split by layer: `types` (public props), `model` (the reads over props and the
 * variant's token tree), `styles` (the press host's state styles) and `tokens` (the values). This
 * file binds the context, composes those layers and owns the root's accessibility surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/cards/{specs,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Card.kt
 */

import type { GestureResponderEvent, PressEvent } from 'nsh'
import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { CardTokenContract, CardVariantTokenContract } from './tokens'
import type { CardProps, CardVariant } from './types'

import { View } from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { springTransition } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, springFrom } from '../../foundation/token/read'
import { splitCardClass, splitCardStyle } from './layout'
import { createCardModel } from './model'
import { cardActiveStyle, cardDisabledStyle, cardFocusIndicator, cardFocusStyle, cardHoverStyle } from './styles'
import {
  CARD_TOKEN_NAMES,
  CARD_TOKENS,

} from './tokens'

export * from './tokens'
export type { CardAccessibilityAction, CardProps, CardRole, CardVariant } from './types'

const PADDING_H = 16
/** NOTE: the hub publishes left/right padding only; top/bottom reuse it. */
const PADDING_V = 16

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
  const model = createCardModel(props, t)
  const splitClass = () => splitCardClass(props.class)
  const splitStyle = () => splitCardStyle(props.style)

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
      onPress={props.disabled || props.onPress === undefined
        ? undefined
        : ripple.wrapOnPress(props.onPress)}
      onLongPress={model.actionable() && !model.disabled()
        ? props.onLongPress
        : undefined}
      {...(model.cardActions().length === 0
        ? {}
        : {
            accessibilityActions: model.cardActions(),
          })}
      {...(model.cardActions().length === 0
        ? {}
        : { onAccessibilityAction: model.handleAccessibilityAction })}
      onTouchStart={props.onPress ? onTouchStart : undefined}
      onPressDown={props.onPress ? onPressDown : undefined}
      onPressUp={props.onPress ? ripple.touchProps.onPressUp : undefined}
      onLayout={props.onPress ? ripple.touchProps.onLayout : undefined}
      class={splitClass().root}
      style={[
        {
          borderRadius: t.container.shape(),
          paddingLeft: PADDING_H,
          paddingRight: PADDING_H,
          paddingTop: PADDING_V,
          paddingBottom: PADDING_V,
          backgroundColor: model.container(),
          borderWidth: t.outline.width(),
          borderColor: t.outline.color() ?? undefined,
          boxShadow: t.container.elevation().boxShadow ?? undefined,
          overflow: 'hidden',
          transitionProperty: 'backgroundColor, borderColor, boxShadow',
          ...springTransition(springFrom(md, 'fastEffects'), bezierFrom(md, 'standard')),
        },
        splitStyle().root,
      ]}
      hoverStyle={
        props.onPress
          ? cardHoverStyle(model.hoverLayer(), t.hover.container.elevation())
          : undefined
      }
      // The focus layer, its elevation and the ring all follow `focus-visible:`:
      // the focus a press leaves behind draws none of them.
      focusVisibleStyle={
        props.onPress
          ? {
              ...cardFocusStyle(
                model.focusLayer(),
                t.focus.container.elevation(),
                t.focus.outline.color() ?? undefined,
              ),
              ...cardFocusIndicator(
                t.focus.indicator.color(),
                t.focus.indicator.thickness(),
                t.focus.indicator.outline.offset(),
              ),
            }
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
          ? model.container()
          : undefined,
        model.disabledBorder(),
        t.disabled.container.elevation(),
      )}
    >
      <View
        testID={props.testID
          ? `${props.testID}-content`
          : undefined}
        class={splitClass().content}
        style={[
          {
            flexGrow: 1,
            flexBasis: 'auto',
            minHeight: 0,
            minWidth: 0,
            opacity: model.disabled()
              ? t.disabled.container.opacity()
              : 1,
          },
          splitStyle().content,
        ]}
      >
        {props.children}
      </View>
      {/* Last, so the pressed layer tints the card's content. */}
      {props.onPress
        ? ripple.ink(model.pressedLayer())
        : null}
    </View>
  )
}
