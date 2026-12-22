/**
 * The Side sheet's header row: the optional leading icon (a button when it has a handler), the
 * headline and the always-present close affordance.
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Scrim.kt
 */

import type { ViewRef } from 'nsh'
import type { SideSheetFocusNodes, SideSheetModel } from './model'

import { Keyboard, Text, View } from 'nsh'
import { RenderIconSlot } from '../../foundation/icon-slot'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { IconButton } from '../button'
import {
  ICON_SIZE,
  sideSheetHeaderBox,
  sideSheetHeaderRow,
  sideSheetHeadlineBox,
  sideSheetIconSlotBox,
} from './layout'

/** The header: the leading slot, the title-large headline and the close. */
export function SideSheetHeader(props: {
  model: SideSheetModel
  nodes: SideSheetFocusNodes
  /** The modal overlay's own close ref, written beside the sheet's. */
  closeRef?: (node: ViewRef) => void
}) {
  const { model, nodes } = props
  const { props: sheetProps, tokens } = model
  const leadingIcon = (
    <RenderIconSlot
      slot={sheetProps.leadingIcon}
      size={ICON_SIZE}
      color={tokens.docked.headline.color() as string}
    />
  )
  const closeIcon = (
    <InternalGlyph
      name="close"
      size={ICON_SIZE}
      color={tokens.docked.headline.color() as string}
    />
  )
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
                    icon={leadingIcon}
                    accessibilityLabel={sheetProps.leadingIconLabel ?? 'Back'}
                    onPress={() => {
                      Keyboard.dismiss()
                      sheetProps.onLeadingPress?.()
                    }}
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
                    a caller override applies. The glyph paints through its
                    Canvas (a static slot), hence the cast. */}
                    <RenderIconSlot
                      slot={sheetProps.leadingIcon}
                      size={ICON_SIZE}
                      color={tokens.docked.headline.color() as string}
                    />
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
            icon={closeIcon}
            accessibilityLabel="Close side sheet"
            onPress={() => {
              Keyboard.dismiss()
              sheetProps.onDismiss?.()
            }}
            testID={model.id('close')}
          />
        </View>
      </View>
    </>
  )
}
