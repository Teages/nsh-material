/**
 * ListItem's content layer: the leading slot plus the overline/headline/supporting text column.
 * A render helper (not a component) so the call site stays a JSX binding, as it was inline.
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ListItem,ListItemDefaults,SwipeToDismissBox}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ListTokens.kt
 */

import type { JSX } from 'nsh'
import type { ListItemModel } from './model'

import { Text, View } from 'nsh'
import { RenderIconSlot } from '../../foundation/icon-slot'

/** The leading slot plus the overline/headline/supporting column. */
export function renderItemContent(m: ListItemModel): JSX.Element {
  return (
    <>
      <RenderIconSlot
        slot={m.props.leading}
        size={m.tokens.listItem.leadingIcon.expressive.size()}
        color={m.colors().leadingIcon}
      />
      <View style={{ flex: 1 }}>
        <If when={m.props.overline != null}>
          <Text style={[
            m.tokens.listItem.overline.type(),
            { color: m.colors().overline },
          ]}
          >
            {m.props.overline}
          </Text>
        </If>
        <Text style={[
          m.tokens.listItem.labelText.type(),
          {
            color: m.colors().headline,
            numberOfLines: 1,
            textOverflow: 'ellipsis',
          },
        ]}
        >
          {m.props.headline}
        </Text>
        <If when={m.props.supporting != null}>
          <Text
            style={[
              m.tokens.listItem.supportingText.type(),
              { color: m.colors().supporting, numberOfLines: 1 },
            ]}
          >
            {m.props.supporting}
          </Text>
        </If>
      </View>
    </>
  )
}
