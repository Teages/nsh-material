/**
 * The Side sheet's dock: the width-stable shell both variants sit in — the container rows, the
 * shape, and the `dialog` role the headline names.
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Scrim.kt
 */

import type { JSX } from 'nsh'
import type { SideSheetModel } from './model'

import { View } from 'nsh'
import { sideSheetContainerSurface } from './data'
import { sideSheetDockBox } from './layout'

/** The dock: accessibility.md's `dialog`, named by the headline. */
export function SideSheetDock(props: { model: SideSheetModel, children?: JSX.Element }) {
  const { model } = props
  return (
    <View
      role="dialog"
      accessibilityLabel={model.props.headline ?? 'Side sheet'}
      testID={model.props.testID}
      class={model.props.class}
      style={[
        sideSheetDockBox(model.width(), model.tokens.docked.container.height()),
        sideSheetContainerSurface({
          md: model.md,
          tokens: model.tokens,
          modal: model.modal(),
        }),
        model.props.style,
      ]}
    >
      {props.children}
    </View>
  )
}
