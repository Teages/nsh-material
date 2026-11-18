/**
 * MD3 Badge: a 6dp error dot or a 16dp error pill with a count or a short text label,
 * optionally pinned to a child's top-trailing corner.
 *
 * References:
 * - .agents/skills/material-design/references/components/badges/{overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/{Badge.kt,tokens/BadgeTokens.kt}
 *
 * NOTE: a pinned badge OVERFLOWS the anchor's box, so a host that clips its content crops it.
 */

import type { JSX, ViewStyle } from 'nsh'

import type { BadgeTokenContract } from './tokens'
import { context, Text, View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'

import { BADGE_TOKENS } from './tokens'

export * from './tokens'

export interface BadgeProps {
  /** Count shown in the pill, capped at "999+"; leave it (and `label`) out for a dot. */
  count?: number
  /** A short text label: makes the large pill on its own and wins over `count`; `dot` forces the dot. */
  label?: string
  /** Spoken when the badge is its own element (default: the content, or "New notification"). */
  accessibilityLabel?: string
  showZero?: boolean
  dot?: boolean
  /**
   * Pin to a host's anchor box though the element is built OUTSIDE it: nsh runs a component
   * when its element is built, before any slot's provider exists, so only a literal `<Badge/>`
   * inside `<BadgeSlot>` JSX finds the pin through context.
   */
  pin?: boolean
  children?: JSX.Element
  testID?: string
  class?: string
  style?: any
}

/**
 * NOTE: the pin measurements (dot inset 6dp, pill offsets 12 / 14dp — the hub's §Measurements
 * row) are written from the leading and bottom edges, so a pill keeps its inset and grows
 * outward while a `large.size` override grows upward.
 */
const DOT_OFFSET = 6
const LARGE_HORIZONTAL_OFFSET = 12
const LARGE_VERTICAL_OFFSET = 14
const LABEL_HORIZONTAL_PADDING = 4
const LARGE_MIN_SIZE = 16

/**
 * NOTE: the pin slot is `max-content` wide, not the hub's 34dp Roboto measure — a fixed slot wraps
 * "999+" out of the 16dp capsule.
 */
function pinSlot(inset: number, overlap: number): ViewStyle {
  return {
    pointerEvents: 'none',
    position: 'absolute',
    bottom: '100%',
    marginBottom: -overlap,
    left: '100%',
    marginLeft: -inset,
    width: 'max-content',
    alignItems: 'flex-start',
  }
}

const badgePinContext = context<boolean>(false)

function badgeCountText(count: number): string {
  const value = Math.max(0, count)
  return value > 999
    ? '999+'
    : String(value)
}

/** The spoken text for a ONE-element host (`badgeLabel`); it mirrors what the badge DRAWS. */
export function badgeAnnouncement(
  props: Pick<BadgeProps, 'count' | 'label' | 'dot' | 'showZero' | 'accessibilityLabel'>,
): string {
  const label = props.label ?? ''
  const hasLabel = label !== ''
  const isDot = props.dot === true || (props.count === undefined && !hasLabel)
  const drawn = isDot || hasLabel || props.showZero === true || (props.count ?? 0) > 0
  if (!drawn)
    return ''
  return props.accessibilityLabel
    ?? (hasLabel
      ? label
      : isDot
        ? 'New notification'
        : badgeCountText(props.count ?? 0))
}

const BADGE_SLOT_STYLE: ViewStyle = {
  pointerEvents: 'none',
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  alignItems: 'flex-end',
}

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
    ? pinSlot(DOT_OFFSET, DOT_OFFSET)
    : pinSlot(LARGE_HORIZONTAL_OFFSET, LARGE_VERTICAL_OFFSET)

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
