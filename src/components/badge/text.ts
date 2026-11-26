/**
 * The Badge's drawn text and the spoken mirror of it.
 *
 * References:
 * - .agents/skills/material-design/references/components/badges/{overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Badge.kt,tokens/BadgeTokens.kt}
 */

import type { BadgeProps } from './types'

export function badgeCountText(count: number): string {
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
