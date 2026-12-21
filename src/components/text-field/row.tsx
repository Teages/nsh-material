/**
 * TextField's content row: the leading icon, the text group (the prefix, the input cell and the
 * suffix) and the trailing slot (a caller icon, or the hub's error icon when the field is in
 * error).
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TextField,OutlinedTextField}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/internal/TextFieldImpl.kt
 */

import type { JSX } from 'nsh'
import type { TextFieldModel } from './model'

import { Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { ErrorIcon } from './error-icon'
import { TextFieldInput } from './input'
import { AFFIX_TEXT_GAP } from './layout'

/** A translateY step for a slot the placement moves; undefined where it does not (no transform at all). */
function lift(px: number): { transform: Array<{ translateY: number }> } | undefined {
  return px === 0
    ? undefined
    : {
        transform: [
          { translateY: px },
        ],
      }
}

/**
 * A name renders as an Icon in the state's colour; an element renders as-is in the slot box. The
 * slot is a component so the state colours update its style in place: re-evaluating a child
 * expression on the field's focus change would replace a caller control in the trailing slot and
 * drop the keyboard focus that just landed on it.
 */
function TextFieldIconSlot(props: { model: TextFieldModel, side: 'leading' | 'trailing' }) {
  const m = props.model
  const spec = () => props.side === 'leading'
    ? m.props.leadingIcon
    : m.props.trailingIcon !== undefined
      ? m.props.trailingIcon
      : m.props.error === true
        ? (
            <ErrorIcon
              size={m.colors().trailingIconSize}
              color={m.colors().trailingIcon}
              testID={m.props.testID != null
                ? `${m.props.testID}-error-icon`
                : undefined}
            />
          )
        : undefined
  const size = () => props.side === 'leading'
    ? m.colors().leadingIconSize
    : m.colors().trailingIconSize
  const color = () => props.side === 'leading'
    ? m.colors().leadingIcon
    : m.colors().trailingIcon
  const custom = (): JSX.Element | undefined => {
    const value = spec()
    return value !== undefined && !isIconSource(value)
      ? value
      : undefined
  }

  return (
    <If when={spec() !== undefined}>
      <View
        style={{
          width: size(),
          height: size(),
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          // android centres the icons in the container whatever the text does: a filled field's
          // row sits a slot below the centre, so its icons rise back by half a slot.
          ...lift(m.iconShift()),
        }}
      >
        {isIconSource(spec())
          ? (
              <Icon
                name={iconName(spec())}
                icon={iconData(spec())}
                size={size()}
                color={color()}
              />
            )
          : custom()}
      </View>
    </If>
  )
}

export function TextFieldRow(props: { model: TextFieldModel }) {
  const m = props.model
  const textShift = m.textShift()
  // An affix fades under its own fast transition, apart from the label's spring (androidx
  // `affixAlpha`); its layout place stays while it hides, as the alpha-only layer does there.
  const affixFade = () => ({
    flexShrink: 0,
    opacity: m.affixVisible()
      ? 1
      : 0,
    transitionProperty: 'opacity',
    ...m.transition(),
  })
  // The prefix, the input and the suffix travel together as the text group: androidx pads each
  // affix by `PrefixSuffixTextPadding` (2dp) against the text and moves the three as one under a
  // label (a filled field's text follows the label's float). The icons do not move with them; the
  // icon-text gap is the field's own row (16dp on both appearances).
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: m.iconTextGap(),
      }}
    >
      <TextFieldIconSlot model={m} side="leading" />
      <View
        style={{
          flex: 1,
          minWidth: 0,
          flexDirection: 'row',
          alignItems: 'center',
          columnGap: AFFIX_TEXT_GAP,
          ...(textShift === undefined
            ? {}
            : {
                transform: [
                  { translateY: textShift },
                ],
              }),
        }}
      >
        {m.props.prefix != null
          ? (
              <Text
                accessibilityLabel={m.props.prefixLabel}
                testID={m.props.testID != null
                  ? `${m.props.testID}-prefix`
                  : undefined}
                style={[
                  m.colors().inputType,
                  affixFade(),
                  { color: m.colors().prefix },
                ]}
              >
                {m.props.prefix}
              </Text>
            )
          : null}
        <TextFieldInput model={m} />
        {m.props.suffix != null
          ? (
              <Text
                accessibilityLabel={m.props.suffixLabel}
                testID={m.props.testID != null
                  ? `${m.props.testID}-suffix`
                  : undefined}
                style={[
                  m.colors().inputType,
                  affixFade(),
                  { color: m.colors().suffix },
                ]}
              >
                {m.props.suffix}
              </Text>
            )
          : null}
      </View>
      <TextFieldIconSlot model={m} side="trailing" />
    </View>
  )
}
