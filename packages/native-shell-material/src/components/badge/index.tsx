/**
 * MD3 Badge: a 6dp error dot, a 16dp error pill carrying a count or a short
 * text label (on-error, label-small), optionally pinned to a child's
 * top-trailing corner. Non-interactive by spec: neither source defines state
 * or disabled rows.
 *
 * Content is the hub's four characters or fewer — "Limit content to four
 * characters, including a +" (badges/overview.md). The count renderer caps at
 * "999+" and a `label` is documented as a short (four-character) string. The
 * pill stays 16dp tall and widens with the label (guidelines.md: "their width
 * expands") so the label stays inside the capsule. specs.md §Measurements'
 * 16×34dp row is that pill measured in Roboto, not a clip width.
 *
 * A pinned badge OVERFLOWS the anchor's box, so a host that clips its content
 * (`overflow: hidden` — the IconButton's ripple bound, for one) crops a count
 * pill that outgrows the room around the anchor; give a wide pill a host that
 * lets it hang.
 *
 * References:
 * - .agents/skills/material-design/references/components/badges/{overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Badge.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/BadgeTokens.kt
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
  /**
   * Count shown in the pill, capped at the hub's four characters ("999+").
   * Leave it (and `label`) out for a dot.
   */
  count?: number
  /**
   * A short text label in a LARGE badge — the hub's "Can contain labels or
   * numbers" (badges/overview.md), "Large badges with one to four characters"
   * (guidelines.md). A non-empty label makes the large pill on its own (no
   * count needed) and wins over `count` for both the drawn text and the spoken
   * name. Keep it to four characters (badges/overview.md). The pill widens
   * with the label so those characters stay inside the 16dp capsule. `dot`
   * still forces the 6dp dot — the label is then not drawn (it still names
   * the badge).
   */
  label?: string
  /**
   * Spoken when the badge is its own accessibility element. Defaults to the
   * visible content — a `label` wins over the count text ("7", "999+"), and a
   * dot with no content announces "New notification". A host that is ONE
   * accessibility element (NavigationBarItem, TabItem) must compose this text
   * into its own label instead — see the host note above.
   */
  accessibilityLabel?: string
  /** Show the pill even when the count is 0. */
  showZero?: boolean
  /** Force the 6dp dot regardless of `count`. */
  dot?: boolean
  /**
   * Pin to a host's anchor box (`NavigationBarItem.badge`, `TabItem.badge`)
   * even though the element is built OUTSIDE it. Needed on item badges:
   * nsh runs a component when its element is BUILT (the items array), which
   * is before any slot's provider exists, so only a literal `<Badge/>`
   * inside `<BadgeSlot>` JSX discovers the pin through context.
   */
  pin?: boolean
  /** Element the badge sits on; without it the badge stands alone. */
  children?: JSX.Element
  testID?: string
  /**
   * Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles).
   */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

/**
 * The pin measurements, named as androidx's `Badge.kt` names them:
 * `BadgeOffset` is the dot's inset from the anchor's top-trailing corner on
 * both axes, `BadgeWithContentHorizontalOffset` / `...VerticalOffset` the count
 * pill's. Their difference is the hub's §Measurements row ("distance from the
 * top trailing icon corner to the bottom leading badge corner" — 6×6dp small,
 * 14×12dp large), with the vertical figure measured to the badge's BOTTOM: the
 * 16dp pill overlaps 14dp of its anchor and hangs 2dp above it.
 *
 * Written from the leading and BOTTOM edges — androidx places the badge at
 * `anchor.width − offset` / `−badge.height + verticalOffset` — rather than the
 * trailing and top ones, so a count pill keeps its inset and grows outward as
 * the configuration figure's "999+" does, and a `large.size` override keeps the
 * hub's overlap (its bottom fixed 14dp below the anchor's top, the box growing
 * upward) instead of drifting. They are the measurement rows themselves, not
 * `md.comp.badge.*` values.
 */
const DOT_OFFSET = 6
const LARGE_HORIZONTAL_OFFSET = 12
const LARGE_VERTICAL_OFFSET = 14
/** androidx `BadgeWithContentHorizontalPadding`: the label's side padding. */
const LABEL_HORIZONTAL_PADDING = 4
/** androidx `BadgeTokens.LargeSize`: the pill's one-digit box, its minimum. */
const LARGE_MIN_SIZE = 16

/**
 * An invisible, pointer-transparent pin slot. Its leading edge sits `inset`
 * points inside the anchor box's trailing edge and its bottom sits `overlap`
 * points below the anchor's top. The badge box is a flow child at that
 * leading edge, so a count pill keeps its inset and grows outward.
 *
 * Width is the pill's max-content, not the hub's 16×34dp Roboto measure
 * (specs.md §Measurements). A fixed 34dp slot wraps a wider face's "999+"
 * onto a second line that leaves the 16dp capsule (guidelines.md: the width
 * expands, and the label stays inside the container). A slot with no width
 * is only as wide as the inset and squeezes the label into a column.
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

/**
 * Set by `BadgeSlot`: the badge is pinned to a host's anchor box, so it places
 * itself at its own kind's measurement rows instead of laying out in flow.
 */
const badgePinContext = context<boolean>(false)

/**
 * The pill's visible count text, capped at the hub's four characters:
 * "Limit content to four characters, including a +" (badges/overview.md) —
 * so 999 prints as is and 1000 prints "999+". One renderer feeds the flow
 * box, the pinned slot and `badgeAnnouncement` (the spoken text mirrors what
 * is drawn).
 */
function badgeCountText(count: number): string {
  const value = Math.max(0, count)
  return value > 999
    ? '999+'
    : String(value)
}

/**
 * The badge's spoken text, for a host that composes it into its own single
 * accessibility element — the hub's §Labeling elements: "The accessibility
 * label for a badge item will be read after its navigation destination. Any
 * numerical badges will have their number read, while non-counting badges will
 * simply announce New notification."
 *
 * A host cannot read this out of `badge`'s element (the item is ONE element and
 * the badge is built in the caller's items array), so it passes the result
 * through its item's `badgeLabel`. The wording mirrors what the badge DRAWS: a
 * hidden badge (count 0, no `dot`, no `showZero`) announces nothing, and an
 * explicit `accessibilityLabel` wins over the derived text.
 *
 * References:
 * - .agents/skills/material-design/references/components/badges/accessibility.md
 */
export function badgeAnnouncement(
  props: Pick<BadgeProps, 'count' | 'label' | 'dot' | 'showZero' | 'accessibilityLabel'>,
): string {
  const label = props.label ?? ''
  const hasLabel = label !== ''
  const isDot = props.dot === true || (props.count === undefined && !hasLabel)
  const drawn = isDot || hasLabel || props.showZero === true || (props.count ?? 0) > 0
  if (!drawn)
    return ''
  // An explicit caller name wins; then the visible content (a label wins over
  // the count, as it does when drawn); a dot with no content announces the
  // hub's phrase. A forced dot does not draw a label but the caller's label
  // still names the badge.
  return props.accessibilityLabel
    ?? (hasLabel
      ? label
      : isDot
        ? 'New notification'
        : badgeCountText(props.count ?? 0))
}

/**
 * The host side of the pin: the anchor box itself (absolute, invisible,
 * pointer-transparent), offering `BadgeSlot`'s children to the badge inside —
 * a `<Badge>` reads the context and pins itself at its own kind's rows, which
 * is exact for the 6dp dot (6×6dp) and the 16dp pill (14×12dp). A custom
 * ELEMENT that is not a `Badge` gets the anchor box's top-trailing corner.
 */
const BADGE_SLOT_STYLE: ViewStyle = {
  pointerEvents: 'none',
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  alignItems: 'flex-end',
}

/**
 * The slot a host's relative ANCHOR BOX hands a caller's badge ELEMENT
 * (`NavigationBarItem.badge`, `TabItem.badge`): the badge pins itself to that
 * box at its own kind's measurement rows.
 */
export function BadgeSlot(props: { children?: JSX.Element }) {
  return (
    <View style={BADGE_SLOT_STYLE}>
      <badgePinContext.Provider value={true}>
        {props.children}
      </badgePinContext.Provider>
    </View>
  )
}

/**
 * The MD3 badge: a 6dp error dot or a 16dp error count pill
 * (label-small, on-error), optionally wrapped around a child element it
 * pins to the child's top-trailing corner per the hub measurements.
 */
export function Badge(props: BadgeProps) {
  /**
   * The badge's own component tokens (md.comp.badge.*), bound to the nearest
   * theme — an UNREGISTERED badge still renders from its definition.
   */
  const tokens = useCompTokens<BadgeTokenContract>('badge', BADGE_TOKENS)
  const md = useMaterialTheme()

  // Once-only decision: wrapping a child vs standing alone.
  const wrapped = props.children !== undefined
  /**
   * A host pinned this badge (`BadgeSlot`) instead of laying it out in flow.
   * The context only reaches a badge whose element is built inside the
   * slot's JSX; an explicit `pin` covers the pre-built ones.
   */
  const pinned = props.pin === true || badgePinContext()
  /**
   * A text label makes the LARGE pill on its own (the hub's "Can contain
   * labels or numbers"); `dot` still forces the dot, which draws no text.
   */
  const hasLabel = () => (props.label ?? '') !== ''
  const isDot = () => props.dot === true || (props.count === undefined && !hasLabel())
  const visible = () =>
    isDot() || hasLabel() || props.showZero === true || (props.count ?? 0) > 0
  // The badge is PRESENTATIONAL: it draws and speaks whatever it is given.
  // The unread-hides-on-selection rule (badges/accessibility.md §Usage "the
  // badge gets hidden once it's selected") belongs to the host that knows the
  // selection — `NavigationBarItem.badgeValue.unread` implements it (draws
  // nothing and speaks nothing while that destination is selected); hosts
  // that take a caller-built element keep the caller in charge of it.
  // The drawn text: a caller's label wins over the (capped) count.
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
   * The badge box itself at the hub's size: the dot is that square exactly, the
   * pill that tall and at least one digit wide, widening with its label. The
   * sizes are DEFINITE rather than androidx's `defaultMinSize`, because a
   * minimum-only box takes the parent's default cross-axis stretch here (a
   * `Badge` alone in a wide column would draw a full-width bar) where Compose
   * never stretches a child; our label-small line height is the pill's height,
   * so the two agree in practice.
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
          // One line, measured at its natural width, so the pill grows with
          // the label instead of wrapping "999+" out of the 16dp capsule.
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

  /** The kind's pin rows, relative to whichever anchor box the badge is in. */
  const pinRows = () => isDot()
    ? pinSlot(DOT_OFFSET, DOT_OFFSET)
    : pinSlot(LARGE_HORIZONTAL_OFFSET, LARGE_VERTICAL_OFFSET)

  /** The box in its pin slot, for an anchor box the badge does not own. */
  const pinnedSlot = () => (
    <View style={pinRows()}>{badgeBox()}</View>
  )

  // A host's `BadgeSlot` pins the badge to its anchor box: the badge carries
  // its own rows into the slot, so a dot and a count pill each land exactly.
  // The box is decided in JSX (the body runs once, a count is a live getter), so
  // a cleared count empties the slot instead of leaving its last box behind.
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

  // Wrapped around its anchor element: the wrapper sizes itself to the child
  // (no column stretch) and the slot anchors to it.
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

  // Neither: the badge stands alone, in flow. The root hugs the box (a
  // minimum-only width would take the parent's default cross-axis stretch and
  // draw a bar), so a standalone badge keeps its size in any slot.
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
