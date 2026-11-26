/**
 * MenuItem's label layer: the label with its optional badge and trailing text, and the
 * optional supporting text under them — ONE action, so the supporting/badge text is
 * composed into the row's accessible name instead of being announced separately.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

import type { MenuItemModel } from './item-model'

import { Text, View } from 'nsh'
import { typeStyleFrom } from '../../foundation/token/read'

export function MenuItemContent(props: { model: MenuItemModel }) {
  const m = props.model
  return (
    /* The label + supporting text column: the row is ONE action, so the
        supporting/badge text is composed into the row's accessible name. */
    <View style={{
      flex: 1,
      minWidth: 0,
      flexDirection: 'column',
      rowGap: 2,
    }}
    >
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'stretch',
        columnGap: m.rowGap(),
      }}
      >
        <Text
          style={[
            // specs.md baseline list-item label-text is label-large; the standalone
            // list row is body-large and would paint 16/400.
            m.expressive()
              ? m.menus.labelText.type()
              : typeStyleFrom(m.md, 'labelLarge'),
            {
              color: m.colors().label,
              flexGrow: 1,
              flexShrink: 1,
              numberOfLines: 1,
            },
          ]}
        >
          {m.props.label}
        </Text>
        {m.props.badge !== undefined
          ? (
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={{ pointerEvents: 'none' }}
              >
                {m.props.badge}
              </View>
            )
          : null}
        {m.props.trailingText != null
          ? (
              <Text
                style={[
                  m.tokens.trailingText.type(),
                  { color: m.colors().trailingText, flexShrink: 0, numberOfLines: 1 },
                ]}
              >
                {m.props.trailingText}
              </Text>
            )
          : null}
      </View>
      {m.props.supportingText != null
        ? (
            <Text
              style={[
                m.menus.supportingText.type(),
                { color: m.colors().supporting, flexShrink: 1, numberOfLines: 1 },
              ]}
            >
              {m.props.supportingText}
            </Text>
          )
        : null}
    </View>
  )
}
