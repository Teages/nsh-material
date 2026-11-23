/**
 * The Side sheet's header row: the optional leading icon (a button when it has a handler), the
 * headline and the always-present close affordance.
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Scrim.kt
 */

import type { JSX, ViewRef } from 'nsh'
import type { SideSheetFocusNodes, SideSheetModel } from './model'
import type { SideSheetIcon } from './types'

import { Keyboard, Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { IconButton } from '../button'
import { sideSheetFocusClass, sideSheetFocusRing } from './focus'
import {
  ICON_SIZE,
  sideSheetHeaderBox,
  sideSheetHeaderRow,
  sideSheetHeadlineBox,
  sideSheetIconSlotBox,
} from './layout'

function renderIconSlot(spec: SideSheetIcon, size: number, color: string): JSX.Element {
  return isIconSource(spec)
    ? <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
    : spec
}

/** The header: the leading slot, the title-large headline and the close. */
export function SideSheetHeader(props: {
  model: SideSheetModel
  nodes: SideSheetFocusNodes
  /** The modal overlay's own close ref, written beside the sheet's. */
  closeRef?: (node: ViewRef) => void
}) {
  const { model, nodes } = props
  const { props: sheetProps, tokens } = model
  return (
    <>
      {/* The header must read props.leadingIcon INSIDE JSX: a body-level
          `const hasIcon = ...` freezes on the first render (component
          bodies run once), so a live undefined→icon→undefined toggle would
          neither add/remove the slot nor re-resolve the 16/24 start pad. */}
      <View style={sideSheetHeaderBox(sheetProps.leadingIcon != null)}>
        <View
          onLayout={sheetProps.onHeaderLayout}
          style={sideSheetHeaderRow()}
        >
          {sheetProps.leadingIcon != null
            ? sheetProps.onLeadingPress !== undefined
              ? (
                  <IconButton
                    ref={(node) => {
                      nodes.leading = node
                    }}
                    variant="standard"
                    size="sm"
                    icon={renderIconSlot(sheetProps.leadingIcon, ICON_SIZE, tokens.docked.headline.color() as string)}
                    accessibilityLabel={sheetProps.leadingIconLabel ?? 'Back'}
                    onPress={() => {
                      Keyboard.dismiss()
                      sheetProps.onLeadingPress?.()
                    }}
                    class={sideSheetFocusClass(tokens)}
                    style={sideSheetFocusRing(tokens)}
                    testID={model.id('icon')}
                  />
                )
              : (
                  <View
                    testID={model.id('icon')}
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                    style={sideSheetIconSlotBox()}
                  >
                    {/* The hub publishes NO icon row: the recorded engineering
                    default (on-surface-variant) rides docked.headline.color so
                    a caller override applies. The Icon paints through its
                    Canvas (a static slot), hence the cast. */}
                    {renderIconSlot(sheetProps.leadingIcon, ICON_SIZE, tokens.docked.headline.color() as string)}
                  </View>
                )
            : null}
          {sheetProps.headline != null
            ? (
                <View
                  testID={model.id('headline')}
                  style={sideSheetHeadlineBox()}
                >
                  <Text
                    style={[
                      tokens.docked.headline.type(),
                      {
                        color: tokens.docked.headline.color(),
                      },
                    ]}
                  >
                    {sheetProps.headline}
                  </Text>
                </View>
              )
            : (
                <View style={{ flex: 1 }} />
              )}
          {/* accessibility.md: a close affordance is ALWAYS present. */}
          <IconButton
            // Always a function: the compiler writes anything a ref is not (a
            // signal or a function) back into `props`, which is read-only.
            ref={(node) => {
              nodes.close = node
              props.closeRef?.(node)
            }}
            variant="standard"
            size="sm"
            icon={<Icon name="close" size={ICON_SIZE} color={tokens.docked.headline.color() as string} />}
            accessibilityLabel="Close side sheet"
            onPress={() => {
              Keyboard.dismiss()
              sheetProps.onDismiss?.()
            }}
            class={sideSheetFocusClass(tokens)}
            style={sideSheetFocusRing(tokens)}
            testID={model.id('close')}
          />
        </View>
      </View>
    </>
  )
}
