/**
 * MD3 Badge: a 6dp error dot or a 16dp error count pill (on-error
 * label-small), optionally pinned to a child's top-trailing corner.
 * Non-interactive by spec: neither source defines state or disabled rows.
 *
 * References (under .agents/skills/material-3/references/):
 * - md3-reference-hub/docs/components/badges/{specs,guidelines}.md
 * - androidx-material3/Badge.kt
 * - androidx-material3/tokens/BadgeTokens.kt
 */

import type { JSX } from 'nsh'

import type { BadgeTokenContract } from './tokens'
import { Text, View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'

import { BADGE_TOKENS } from './tokens'

export * from './tokens'

export interface BadgeProps {
  /** Count shown in a pill (capped at "99+"); leave out for a dot. */
  count?: number
  /** Show the pill even when the count is 0. */
  showZero?: boolean
  /** Force the 6dp dot regardless of `count`. */
  dot?: boolean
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

const HORIZONTAL_PADDING = 4
const ONE_DIGIT_MIN_WIDTH = 16

/** The 6dp dot's box lands exactly on the anchor's top-trailing corner. */
const DOT_OFFSET = { top: 0, right: 0 }
/** The hub's 14dp/12dp bottom-leading corner, resolved for a 16dp box. */
const LARGE_OFFSET = { top: -2, right: -4 }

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
  const isDot = () => props.dot === true || props.count === undefined
  const visible = () => isDot() || props.showZero === true || (props.count ?? 0) > 0
  const count = () => Math.max(0, props.count ?? 0)

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={
        [
          // The wrapper sizes itself to the child (no column stretch);
          // absolute badge children anchor to it.
          wrapped
            ? { alignSelf: 'flex-start', position: 'relative' }
            : {},
          props.style,
        ]
      }
    >
      {props.children}
      {visible()
        ? (
            isDot()
              ? (
                  <View
                    style={[
                      {
                        pointerEvents: 'none',
                        width: tokens.size(),
                        height: tokens.size(),
                        borderRadius: cornerRadiusFrom(md, tokens.shape(), tokens.size()),
                        backgroundColor: tokens.color(),
                      },
                      wrapped
                        ? { position: 'absolute', ...DOT_OFFSET }
                        : {},
                    ]}
                  />
                )
              : (
                  <View
                    style={[
                      {
                        pointerEvents: 'none',
                        height: tokens.large.size(),
                        minWidth: ONE_DIGIT_MIN_WIDTH,
                        borderRadius: cornerRadiusFrom(md, tokens.large.shape(), tokens.large.size()),
                        backgroundColor: tokens.large.color(),
                        alignItems: 'center',
                        justifyContent: 'center',
                        paddingHorizontal: HORIZONTAL_PADDING,
                      },
                      wrapped
                        ? { position: 'absolute', ...LARGE_OFFSET }
                        : {},
                    ]}
                  >
                    <Text style={[
                      tokens.large.labelText.type(),
                      {
                        color: tokens.large.labelText.color(),
                      },
                    ]}
                    >
                      {count() > 99
                        ? '99+'
                        : String(count())}
                    </Text>
                  </View>
                )
          )
        : null}
    </View>
  )
}
