/**
 * The basic dialog's scrim: the backdrop View under the card, its own fade, and the scrim-press
 * dismissal.
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/guidelines.md
 * - .agents/skills/material-implementation/source/androidx-material3/Scrim.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ScrimTokens.kt
 */

import type { DialogModel } from './model'

import { View } from 'nsh'
import { withAlpha } from '../../foundation/style'

export function DialogScrim(props: { model: DialogModel }) {
  const { model } = props
  const { tokens } = model

  // The family's scrim + card inside the native modal popup. The scrim:
  // comp.dialog.scrim.{color,opacity} — androidx ScrimDefaults; the dialog
  // set defines no scrim rows, so the two leaves are the recorded extension.
  // A BACKDROP, not a control: the card is its SIBLING above. Web turns a
  // pressable with no role into a button, so it is named and hidden from
  // the platform trees (a labelled visible scrim would hide the card).
  return (
    <View
      testID={model.id('scrim')}
      focusable={false}
      // Web turns a pressable with no role into a button; name it, and the
      // hidden flag keeps it out of the platform trees.
      role="button"
      accessibilityLabel="Dismiss"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onPress={model.dismiss}
      style={[
        {
          position: 'absolute',
          left: 0,
          top: 0,
          right: 0,
          bottom: 0,
          backgroundColor: withAlpha(tokens.scrim.color(), tokens.scrim.opacity()),
        },
        model.scrim.style,
      ]}
    />
  )
}
