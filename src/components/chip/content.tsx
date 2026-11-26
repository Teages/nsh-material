/**
 * The chip's content row: the leading slot (avatar, icon or the springing check), the label and the
 * trailing slot (a static icon or the remove-only ✕).
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { ChipModel } from './model'

import { Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { hasCheckContract } from './data'
import { ChipDeleteGlyph } from './delete-glyph'

export function ChipContent(props: { model: ChipModel }) {
  const m = props.model

  // A name is sized and coloured by the variant; a caller element is rendered untouched.
  const trailElement = () =>
    isIconSource(m.props.trailingIcon)
      ? (
          <Icon
            name={iconName(m.props.trailingIcon)}
            icon={iconData(m.props.trailingIcon)}
            size={m.iconSize()}
            color={m.colors().trailingIcon}
          />
        )
      : (
          m.props.trailingIcon
        )

  const leadElement = () =>
    isIconSource(m.props.icon)
      ? (
          <Icon name={iconName(m.props.icon)} icon={iconData(m.props.icon)} size={m.iconSize()} color={m.colors().leadingIcon} />
        )
      : (
          m.props.icon
        )

  return (
    <>
      {/* One 18dp leading slot: a selected check-contract chip swaps the icon for the springing check,
          while the input chip keeps (and recolours) its own icon. */}
      {m.inputAvatar() !== undefined
        ? (
      /* The avatar's 24dp full-corner slot, clipped and hidden from AT ("Image / Icon within chip: Hide
         image"); it takes precedence over `icon`, so that branch is not mounted. */
            <View
              testID={m.props.testID
                ? `${m.props.testID}-avatar`
                : undefined}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                width: m.avatarSize(),
                height: m.avatarSize(),
                borderRadius: m.avatarRadius(),
                overflow: 'hidden',
                flexShrink: 0,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: m.avatarOpacity(),
              }}
            >
              {m.props.avatar}
            </View>
          )
        : m.props.icon
          ? (
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={{
                  position: 'relative',
                  minWidth: m.iconSize(),
                  minHeight: m.iconSize(),
                  flexShrink: 0,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <If when={!(hasCheckContract(m.variant()) && m.selected())}>{leadElement()}</If>
                <If when={hasCheckContract(m.variant())}>
                  <View
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: m.checkOpacity,
                      transform: [
                        { scale: m.checkScale },
                      ],
                    }}
                  >
                    <Icon name="check" size={m.iconSize()} color={m.colors().leadingIcon} />
                  </View>
                </If>
              </View>
            )
          : (
              <If when={hasCheckContract(m.variant()) && m.selected()}>
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={{
                    opacity: m.checkOpacity,
                    transform: [
                      { scale: m.checkScale },
                    ],
                  }}
                >
                  <Icon name="check" size={m.iconSize()} color={m.colors().leadingIcon} />
                </View>
              </If>
            )}
      <Text style={[
        m.labelType(),
        { color: m.colors().label },
      ]}
      >{m.props.label}
      </Text>
      {m.props.onDelete
        ? (m.twoActions()
            ? null
            : <ChipDeleteGlyph model={m} />)
        : m.props.trailingIcon !== undefined
          ? (
        // Static at the 18dp token: the guidelines' compact-window ruling keeps the secondary action
        // on the whole-chip press, so the slot marks the affordance without an inner press host.
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                testID={m.props.testID
                  ? `${m.props.testID}-trailing`
                  : undefined}
                style={{
                  width: m.iconSize(),
                  height: m.iconSize(),
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {trailElement()}
              </View>
            )
          : null}
    </>
  )
}
