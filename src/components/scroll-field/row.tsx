/**
 * One row of the wheel: an absolutely positioned slot at its offset, carrying the caller's
 * `renderItem` slot or the default typescaled label. Called from the host's JSX (not mounted as a
 * component) so its offset follows the travelling position — and the default label's colour and
 * type travel with it: each row blends from the unselected toward the selected style by its
 * distance from the selection slot (androidx `ScrollFieldDefaults.Item` on its selection fraction).
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/ScrollField.kt
 * - .agents/skills/material-implementation/source/androidx-material3/Ripple.kt
 */

import type { JSX } from 'nsh'
import type { TypeRole, TypeSet } from '../../foundation/token/keys'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { ScrollFieldGesture } from './gesture'
import type { ScrollFieldRow } from './layout'
import type { ScrollFieldModel } from './model'
import type { ScrollFieldWheel } from './wheel'

import { Text, View } from 'nsh'
import { scrollFieldRowColor, scrollFieldRowTextStyle } from './data'
import { scrollFieldSelection } from './geometry'
import { scrollFieldRowTop } from './layout'

const ITEM_TYPE_ROLE: TypeRole = 'displayMedium'
const SELECTED_TYPE_ROLE: TypeRole = 'displayLarge'
const SELECTED_TYPE_SET: TypeSet = 'emphasized'

export function renderScrollFieldRow(props: {
  model: ScrollFieldModel
  gesture: ScrollFieldGesture
  wheel: ScrollFieldWheel
  row: ScrollFieldRow
  md: BaseTheme
}): JSX.Element {
  const { model: m, gesture: g, wheel, row, md } = props
  const p = m.props
  // NOTE: `selected` names the COMMITTED option (a custom row switches on it); `selection` is
  // how far this slot sits toward the selected one, so the default label blends along the travel.
  const selected = row.index === m.index()
  const selection = scrollFieldSelection(row.offset)
  return (
    <View
      // Pressable rows would add separate stops. The wheel owns the adjustable semantics.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      focusable={false}
      disabled={p.disabled}
      testID={p.testID !== undefined && !row.duplicate
        ? `${p.testID}-${row.index}`
        : undefined}
      onPressDown={m.enabled()
        ? (e) => {
            m.focusField()
            g.rippleAt(
              e.position.x,
              e.position.y + scrollFieldRowTop(row.offset, m.itemH(), m.boxH()),
            )
          }
        : undefined}
      onPressUp={() => g.rippleEnd()}
      onPress={m.enabled()
        ? (e) => {
            // A drag's trailing press owns no ink: the drag already ended it.
            if (g.pressSuppressed())
              return
            // A row press is the ink's own when a press down above started it;
            // one with no press down (a keyboard or TalkBack activation) pulses
            // through the wrapper.
            m.ripple.wrapOnPress(() => {
              m.focusField()
              void wheel.animateScrollToOption(row.index)
            })(e)
          }
        : undefined}
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: scrollFieldRowTop(row.offset, m.itemH(), m.boxH()),
        height: m.itemH(),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {p.renderItem !== undefined
        ? (
            p.renderItem(row.index, selected, m.enabled(), selection)
          )
        : (
            <Text
              style={[
                scrollFieldRowTextStyle(
                  md,
                  p.itemTypeRole ?? ITEM_TYPE_ROLE,
                  p.selectedTypeRole ?? SELECTED_TYPE_ROLE,
                  p.selectedTypeSet ?? SELECTED_TYPE_SET,
                  selection,
                ),
                {
                  color: scrollFieldRowColor(m.overrides(), m.colors(), selection, m.enabled()),
                },
              ]}
            >
              {m.labelAt(row.index)}
            </Text>
          )}
    </View>
  )
}
