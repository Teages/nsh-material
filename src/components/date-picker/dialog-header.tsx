/**
 * The date dialogs' 120dp header: the supporting-text title row and the headline draft beneath it,
 * with the calendar surface's mode switch in the title row.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {DatePickerDialog,DateInput}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{DatePickerModal,DateInputModal}Tokens.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { ButtonIcon } from '../button'
import type { DatePickerHeaderTextTokenContract } from './tokens'

import { Text, View } from 'nsh'
import { IconButton } from '../button'
import { MODAL_HEADLINE_PADDING, MODAL_TITLE_PADDING, NAV_TARGET_STYLE } from './data'

export function DatePickerDialogHeader(props: {
  header: ComponentTokenTree<DatePickerHeaderTextTokenContract & {
    readonly container: { readonly width: number, readonly height: number }
  }>
  headline?: string
  draftText: string
  testID?: string
  /** The calendar surface's mode switch; the input-only surface has none. */
  switchMode?: {
    icon: ButtonIcon
    label: string
    onPress: () => void
  }
}) {
  return (
    <View style={{
      height: props.header.container.height(),
      flexDirection: 'column',
    }}
    >
      <View
        style={{
          paddingLeft: MODAL_TITLE_PADDING.start,
          paddingRight: MODAL_TITLE_PADDING.end,
          paddingTop: MODAL_TITLE_PADDING.top,
          ...(props.switchMode === undefined
            ? {}
            : {
                flexDirection: 'row' as const,
                alignItems: 'center' as const,
                zIndex: 2,
              }),
        }}
      >
        <Text
          testID={props.testID
            ? `${props.testID}-supporting`
            : undefined}
          style={[
            props.header.supportingText.type(),
            {
              color: props.header.supportingText.color(),
              ...(props.switchMode === undefined
                ? {}
                : { flex: 1 }),
            },
          ]}
        >
          {props.headline ?? 'Select date'}
        </Text>
        {props.switchMode === undefined
          ? null
          : (
              <IconButton
                variant="standard"
                icon={props.switchMode.icon}
                accessibilityLabel={props.switchMode.label}
                focusable
                onPress={props.switchMode.onPress}
                testID={props.testID
                  ? `${props.testID}-mode`
                  : undefined}
                style={NAV_TARGET_STYLE}
              />
            )}
      </View>
      <View
        style={{
          paddingLeft: MODAL_HEADLINE_PADDING.start,
          paddingRight: MODAL_HEADLINE_PADDING.end,
          paddingBottom: MODAL_HEADLINE_PADDING.bottom,
        }}
      >
        <Text
          testID={props.testID
            ? `${props.testID}-draft`
            : undefined}
          style={[
            props.header.headline.type(),
            {
              color: props.header.headline.color(),
            },
          ]}
        >
          {props.draftText}
        </Text>
      </View>
    </View>
  )
}
