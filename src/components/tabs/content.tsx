/**
 * The tab cell's composition: the icon slot, the leading icon→label spacer, the padded label and the
 * inline badge, in the hub's leading/stacked anatomy order. A render helper, not a component: it is
 * part of the cell's own JSX.
 *
 * References:
 * - .agents/skills/material-design/references/components/tabs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tab,TabRow}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Primary,Secondary}NavigationTabTokens.kt
 */

import type { JSX } from 'nsh'
import type { TabsColors } from './data'
import type { TabsModel } from './model'
import type { TabItem } from './types'
import { Text, View } from 'nsh'
import { tabIconSize, tabLabelType } from './data'
import { TabIconSlot } from './icon'
import { badgeInlineBox, inlineIconSpacer, tabsLabelBox } from './layout'

export function renderTabContent(
  model: TabsModel,
  tab: () => TabItem,
  colors: () => TabsColors,
): JSX.Element {
  const leading = () => tab().icon !== undefined && tab().iconPosition === 'leading'

  return (
    <>
      {/* The composition: leading = a row (the icon→label gap is an explicit spacer);
          stacked/label-only = the column with the padded label. */}
      <TabIconSlot
        icon={tab().icon}
        leading={leading()}
        badge={tab().badge}
        size={tabIconSize(model.variant(), model.tokens)}
        color={colors().icon}
      />
      {leading() && tab().label !== undefined
        ? (
            <View style={inlineIconSpacer()} />
          )
        : null}
      {/* The label: title-small; the text BOX carries the 16dp padding in stacked composition. */}
      {tab().label !== undefined
        ? (
            <Text
              onLayout={({ bounds }) => model.props.onLabelLayout?.(tab().id, bounds)}
              style={[
                tabLabelType(model.variant(), model.tokens),
                tabsLabelBox({
                  color: colors().label,
                  padded: !leading(),
                }),
              ]}
            >
              {tab().label}
            </Text>
          )
        : null}
      {leading() && tab().badge !== undefined
        ? (
            <View style={badgeInlineBox()}>
              {tab().badge}
            </View>
          )
        : null}
      {/* A stacked tab WITHOUT an icon has no icon corner to anchor on — its badge
          rides inline after the label. */}
      {!leading() && tab().icon === undefined && tab().badge !== undefined
        ? (
            <View style={badgeInlineBox()}>
              {tab().badge}
            </View>
          )
        : null}
    </>
  )
}
