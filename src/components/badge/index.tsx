/**
 * MD3 Badge: a 6dp error dot or a 16dp error pill with a count or a short text label,
 * optionally pinned to a child's top-trailing corner.
 *
 * The family is split by layer: `types` (props), `text` (the drawn count and its spoken mirror)
 * and `layout` (the pin offsets, the pin slot and the slot frame); this file binds the context
 * and composes those layers.
 *
 * References:
 * - .agents/skills/material-design/references/components/badges/{overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Badge.kt,tokens/BadgeTokens.kt}
 *
 * NOTE: a pinned badge OVERFLOWS the anchor's box, so a host that clips its content crops it.
 */

import type { JSX } from 'nsh'
import type { BadgeTokenContract } from './tokens'
import type { BadgeProps } from './types'

import { context, Text, View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import {
  BADGE_SLOT_STYLE,
  badgePinSlot,
  DOT_OFFSET,
  LABEL_HORIZONTAL_PADDING,
  LARGE_HORIZONTAL_OFFSET,
  LARGE_MIN_SIZE,
  LARGE_VERTICAL_OFFSET,
} from './layout'
import { badgeAnnouncement, badgeCountText } from './text'
import { BADGE_TOKENS } from './tokens'

export { badgeAnnouncement } from './text'
export * from './tokens'
export type { BadgeProps } from './types'

const badgePinContext = context<boolean>(false)

export function BadgeSlot(props: { children?: JSX.Element }) {
  return (
    <View style={BADGE_SLOT_STYLE}>
      <badgePinContext.Provider value={true}>
        {props.children}
      </badgePinContext.Provider>
    </View>
  )
}

/** The MD3 badge: a 6dp error dot or a 16dp error pill, optionally pinned to a child. */
export function Badge(props: BadgeProps) {
  const tokens = useCompTokens<BadgeTokenContract>('badge', BADGE_TOKENS)
  const md = useMaterialTheme()

  const wrapped = props.children !== undefined
  const pinned = props.pin === true || badgePinContext()
  const hasLabel = () => (props.label ?? '') !== ''
  const isDot = () => props.dot === true || (props.count === undefined && !hasLabel())
  const visible = () =>
    isDot() || hasLabel() || props.showZero === true || (props.count ?? 0) > 0
  // NOTE: PRESENTATIONAL — unread-hides-on-selection belongs to the selecting host.
  const badgeText = () => (hasLabel()
    ? (props.label ?? '')
    : badgeCountText(props.count ?? 0))
  const spokenLabel = () => badgeAnnouncement({
    count: props.count,
    label: props.label,
    dot: props.dot,
    showZero: props.showZero,
    accessibilityLabel: props.accessibilityLabel,
  })

  /**
   * NOTE: the sizes are DEFINITE, not androidx's `defaultMinSize` — a minimum-only box takes the
   * parent's cross-axis stretch here (a lone badge in a wide column draws a bar).
   */
  const badgeBox = () => isDot()
    ? (
        <View
          accessible
          role="text"
          accessibilityLabel={spokenLabel()}
          style={{
            pointerEvents: 'none',
            width: tokens.size(),
            height: tokens.size(),
            borderRadius: cornerRadiusFrom(md, tokens.shape(), tokens.size()),
            backgroundColor: tokens.color(),
          }}
        />
      )
    : (
        <View
          accessible
          role="text"
          accessibilityLabel={spokenLabel()}
          class="whitespace-nowrap"
          style={{
            pointerEvents: 'none',
            minWidth: LARGE_MIN_SIZE,
            height: tokens.large.size(),
            borderRadius: cornerRadiusFrom(md, tokens.large.shape(), tokens.large.size()),
            backgroundColor: tokens.large.color(),
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: LABEL_HORIZONTAL_PADDING,
          }}
        >
          <Text style={[
            tokens.large.labelText.type(),
            {
              color: tokens.large.labelText.color(),
            },
          ]}
          >
            {badgeText()}
          </Text>
        </View>
      )

  const pinRows = () => isDot()
    ? badgePinSlot(DOT_OFFSET, DOT_OFFSET)
    : badgePinSlot(LARGE_HORIZONTAL_OFFSET, LARGE_VERTICAL_OFFSET)

  const pinnedSlot = () => (
    <View style={pinRows()}>{badgeBox()}</View>
  )

  if (pinned) {
    return (
      <View
        testID={props.testID}
        class={props.class}
        style={[
          pinRows(),
          props.style,
        ]}
      >
        {visible()
          ? badgeBox()
          : null}
      </View>
    )
  }

  if (wrapped) {
    return (
      <View
        testID={props.testID}
        class={props.class}
        style={
          [
            { alignSelf: 'flex-start', position: 'relative' },
            props.style,
          ]
        }
      >
        {props.children}
        {visible()
          ? pinnedSlot()
          : null}
      </View>
    )
  }

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        { alignSelf: 'center' },
        props.style,
      ]}
    >
      {visible()
        ? badgeBox()
        : null}
    </View>
  )
}
