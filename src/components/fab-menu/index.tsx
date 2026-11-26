/**
 * MD3 Expressive FAB menu: a FAB anchor that transforms into the menu's close
 * button over a vertical column of 56dp `-container` rows; on the web the
 * panel is the baseline Menu anchored to the FAB.
 *
 * The family is split by layer: `types` (the public props), `data`/`colors`/`anchor-colors`
 * (resolvers over the three token trees), `geometry`/`motion`/`layout` (pure value math, the
 * reveal's timing and pure style construction), `phase`/`model` (the signals and every read over
 * props/tokens), `choreography` (the glyph morph, the open pass's focus and the cancellable
 * dismissal), `gesture` (pointer input) and one file per rendered layer (`anchor`, `item-row`,
 * `native-panel`, `web-panel`). This file binds the context and composes those layers.
 *
 * References:
 * - .agents/skills/material-design/references/components/fab-menu/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButtonMenu.kt
 */

import type { ExtendedFabTokenContract, FabSpecTokenContract } from '../fab/tokens'
import type { FabMenuTokenContract } from './tokens'
import type { FabMenuProps } from './types'

import { View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import {
  EXTENDED_FAB_TOKEN_NAME,
  EXTENDED_FAB_TOKENS,
  FAB_SPEC_TOKEN_NAME,
  FAB_SPEC_TOKENS,
} from '../fab/tokens'
import { FabMenuAnchor } from './anchor'
import { createFabMenuChoreography } from './choreography'
import { createFabMenuModel } from './model'
import { FabMenuNativePanel } from './native-panel'
import { FAB_MENU_TOKEN_NAME, FAB_MENU_TOKENS } from './tokens'
import { FabMenuWebPanel } from './web-panel'

export { fabMenuAnchorColors } from './anchor-colors'
export type { FabMenuColors } from './colors'
export { fabMenuItemColors } from './colors'
export * from './tokens'
export type { FabMenuItem, FabMenuItemIcon, FabMenuProps } from './types'

/** A FAB that transforms into the close button of a vertical menu of `-container` rows. */
export function FabMenu(props: FabMenuProps) {
  /**
   * The menu's own tokens and the FAB's (the CLOSED anchor IS the FAB), bound in
   * the body because a context lookup happens once.
   */
  const tokens = useCompTokens<FabMenuTokenContract>(FAB_MENU_TOKEN_NAME, FAB_MENU_TOKENS)
  const md = useMaterialTheme()
  const fabTokens = useCompTokens<FabSpecTokenContract>(FAB_SPEC_TOKEN_NAME, FAB_SPEC_TOKENS)
  const extendedFabTokens = useCompTokens<ExtendedFabTokenContract>(
    EXTENDED_FAB_TOKEN_NAME,
    EXTENDED_FAB_TOKENS,
  )
  const model = createFabMenuModel(props, tokens, fabTokens, extendedFabTokens, md)
  const { cancel, icon } = createFabMenuChoreography(model)

  return (
    <View
      testID={props.testID}
      ref={node => (model.rootHost.node = node)}
      class={props.class}
      style={[
        { position: 'relative', alignSelf: 'flex-start' },
        props.style,
      ]}
    >
      {/* The web panel keeps the FAB's FAB form; native hangs the column over it. */}
      {model.web
        ? <FabMenuWebPanel model={model} />
        : (
            <If when={model.mounted()}>
              <FabMenuNativePanel model={model} onCancel={cancel} />
            </If>
          )}
      {/* The anchor: one persistent host for the FAB ↔ close-button transform. */}
      <FabMenuAnchor
        model={model}
        icon={icon}
        onRef={node => (model.anchorHost.node = node)}
      />
    </View>
  )
}
