/**
 * The destination's content face: the icon slot, the single-line label (the active weight row when
 * selected) and the badge element, inside the wrapper that dims the content while disabled.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

import type { NavigationDrawerDestinationModel } from './destination-model'

import { Text, View } from 'nsh'
import { RenderIconSlot } from '../../foundation/icon-slot'
import { navigationDrawerDestinationContentBox } from './layout'

/** androidx DisabledAlpha 0.38 (ColorScheme.kt:1544); no drawer disabled row. */
const DISABLED_OPACITY = 0.38

/** The icon, label and badge inside one destination row. */
export function NavigationDrawerDestinationContent(props: { model: NavigationDrawerDestinationModel }) {
  const m = props.model
  return (
    <View
      style={[
        navigationDrawerDestinationContentBox(),
        {
          opacity: m.disabled()
            ? DISABLED_OPACITY
            : 1,
        },
      ]}
    >
      <RenderIconSlot
        slot={m.icon()}
        size={m.iconSize()}
        color={m.colors().icon}
        strokeWidth={m.iconStrokeWidth()}
      />
      {/* The selected label rides the active weight row; single line, truncates. */}
      <Text
        style={[
          m.labelType(),
          {
            ...(m.selected()
              ? {
                  fontWeight: m.activeLabelWeight(),
                }
              : {}),
            color: m.colors().label,
            flexShrink: 1,
            numberOfLines: 1,
          },
        ]}
      >
        {m.label()}
      </Text>
      {/* The row's one name already carries `badgeLabel`, so the subtree hides. */}
      {m.badge()
        ? (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{ flexShrink: 0 }}
            >
              {m.badge()}
            </View>
          )
        : null}
    </View>
  )
}
