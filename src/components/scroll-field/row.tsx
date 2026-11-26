/**
 * One row of the wheel: an absolutely positioned slot at its offset, carrying the caller's
 * `renderItem` slot or the default typescaled label. Called from the host's JSX (not mounted as a
 * component) so its offset follows the travelling position.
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
import { withAlpha } from '../../foundation/style'
import { typeStyleFrom } from '../../foundation/token/read'
import { IS_ANDROID, scrollFieldRowColor } from './data'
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
  // NOTE: AndroidX interpolates the typescale during travel. The wheel
  // switches row styling on commit.
  const selected = () => row.index === m.index()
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
        ? () => {
            if (g.pressSuppressed())
              return
            m.focusField()
            void wheel.animateScrollToOption(row.index)
          }
        : undefined}
      android={IS_ANDROID
        ? {
            ripple: {
              color: withAlpha(
                md.sys.color.onSurface(),
                md.sys.state.pressed.stateLayerOpacity(),
              ),
              borderless: true,
              foreground: true,
            },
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
            p.renderItem(row.index, selected(), m.enabled())
          )
        : (
            <Text
              style={[
                typeStyleFrom(
                  md,
                  selected()
                    ? (p.selectedTypeRole ?? SELECTED_TYPE_ROLE)
                    : (p.itemTypeRole ?? ITEM_TYPE_ROLE),
                  selected()
                    ? (p.selectedTypeSet ?? SELECTED_TYPE_SET)
                    : 'baseline',
                ),
                {
                  color: scrollFieldRowColor(m.overrides(), m.colors(), selected(), m.enabled()),
                },
              ]}
            >
              {m.labelAt(row.index)}
            </Text>
          )}
    </View>
  )
}
