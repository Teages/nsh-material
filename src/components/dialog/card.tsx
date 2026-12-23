/**
 * The basic dialog's card: the container's token shape/colour/elevation, the icon/headline/content
 * slots, the optional divider and the action row, with a focus-trap sentinel at each end.
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/DialogTokens.kt
 */

import type { DialogModel } from './model'

import { View } from 'nsh'
import { FocusTrapSentinel } from '../../foundation/focus-sentinel'
import { RenderIconSlot } from '../../foundation/icon-slot'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { Divider } from '../divider'
import { DialogActions } from './actions'
import { DialogContent } from './content'
import { dialogFocusFirst, dialogFocusLast } from './focus'
import { DialogHeadline } from './headline'

/** The hub's dialog measurements that are not token rows. */
const CARD_MIN_WIDTH = 280
const CARD_MAX_WIDTH = 560
const CARD_PADDING = 24
const ROW_GAP = 16

export function DialogCard(props: { model: DialogModel }) {
  const { model } = props
  const { md, props: dialogProps, tokens } = model

  return (
    <View
      testID={dialogProps.testID}
      ref={node => (model.nodes.card = node)}
      // accessibility.md: basic dialogs take the alertdialog role, named by the headline.
      role="alertdialog"
      accessibilityLabel={dialogProps.headline}
      // NOTE: NOT pressable — a pressable container would be one accessibility
      // ELEMENT on iOS and hide the actions; the scrim is a sibling behind it.
      focusable={false}
      class={dialogProps.class}
      style={[
        {
          alignSelf: 'center',
          minWidth: CARD_MIN_WIDTH,
          maxWidth: CARD_MAX_WIDTH,
          // The body/form scrolls between the pinned title and actions.
          maxHeight: '100%',
          flexDirection: 'column',
          paddingTop: CARD_PADDING,
          paddingLeft: CARD_PADDING,
          paddingRight: CARD_PADDING,
          paddingBottom: CARD_PADDING,
          // comp.dialog.container.shape resolved against the card's minimum side.
          borderRadius: cornerRadiusFrom(
            md,
            tokens.container.shape(),
            CARD_MIN_WIDTH,
          ),
          backgroundColor: tokens.container.color(),
          boxShadow: tokens.container.elevation().boxShadow ?? undefined,
          // icon→title / title→body.
          rowGap: ROW_GAP,
        },
        model.card.style,
        dialogProps.style,
      ]}
    >
      <FocusTrapSentinel onFocus={() => dialogFocusLast(model)} />
      {dialogProps.icon != null
        ? (
            <View
              testID={model.id('icon')}
              // Decorative: the headline names the dialog; a caller element
              // inside must not become a second, redundant stop.
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{ alignSelf: 'center' }}
            >
              <RenderIconSlot
                slot={dialogProps.icon}
                size={tokens.withIcon.icon.size()}
                color={tokens.withIcon.icon.color()}
              />
            </View>
          )
        : null}
      {dialogProps.headline != null
        ? <DialogHeadline model={model} />
        : null}
      {dialogProps.children != null || dialogProps.form != null
        ? <DialogContent model={model} rowGap={ROW_GAP} />
        : null}
      {dialogProps.divider && (dialogProps.dismiss != null || dialogProps.confirm != null)
        ? (
            <Divider
              testID={model.id('divider')}
              onLayout={dialogProps.onDividerLayout}
            />
          )
        : null}
      {dialogProps.dismiss != null || dialogProps.confirm != null
        ? <DialogActions model={model} />
        : null}
      <FocusTrapSentinel onFocus={() => dialogFocusFirst(model)} />
    </View>
  )
}
