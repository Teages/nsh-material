/**
 * The Side sheet's resolvers over its token rows: the dock's container surface (colour, elevation,
 * shape), the scrim's composed fill and the action rows' projection into the hosted text Button.
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Scrim.kt
 */

import type { ViewStyle } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { TextActionTheme } from '../button'
import type { SideSheetTokenContract } from './tokens'

import { withAlpha } from '../../foundation/style'
import { cornerRadiusFrom } from '../../foundation/token/read'

/**
 * NOTE: the hub's `corner.large.start` has no axis in our shape tokens, so this
 * rounds the physically leading corners (LTR only).
 */
function leadingShape(
  md: BaseTheme,
  shape: CornerToken,
  minSide: number,
): { borderTopLeftRadius: number, borderBottomLeftRadius: number } {
  const r = cornerRadiusFrom(md, shape, minSide)
  return { borderTopLeftRadius: r, borderBottomLeftRadius: r }
}

/** The dock's surface: the (modal|standard) container rows, shaped against the dock width. */
export function sideSheetContainerSurface(input: {
  md: BaseTheme
  tokens: ComponentTokenTree<SideSheetTokenContract>
  modal: boolean
}): ViewStyle {
  const { md, tokens, modal } = input
  const minSide = tokens.docked.container.width()
  return {
    backgroundColor: modal
      ? tokens.docked.modal.container.color()
      : tokens.docked.standard.container.color(),
    // docked.(modal|standard).container.elevation — the whole row.
    boxShadow:
      (modal
        ? tokens.docked.modal.container.elevation()
        : tokens.docked.standard.container.elevation()
      ).boxShadow ?? undefined,
    // docked.modal.container.shape (leading corners) vs the shared
    // docked.container.shape on the standard dock.
    ...(modal
      ? leadingShape(md, tokens.docked.modal.container.shape(), minSide)
      : {
          borderRadius: cornerRadiusFrom(md, tokens.docked.container.shape(), minSide),
        }),
  }
}

/** ANDROIDX EXTENSION: no hub scrim rows — androidx ScrimDefaults applies color.scrim @ 0.32. */
export function sideSheetScrimFill(tokens: ComponentTokenTree<SideSheetTokenContract>): string {
  return withAlpha(
    tokens.docked.modal.scrim.color(),
    tokens.docked.modal.scrim.opacity(),
  )
}

/** The action row's node tree: the three interaction rows, as the docked set resolves them. */
export type SideSheetActionTokens = ComponentTokenTree<SideSheetTokenContract>['docked']['action']

/**
 * The docked set's action rows projected into the hosted text Buttons'
 * scope (../button/action-scope.tsx). The hub publishes no REST label row, so
 * `label` is omitted and rest keeps the Button's text-variant color.
 */
export function sideSheetActionTheme(action: SideSheetActionTokens): TextActionTheme {
  return {
    hover: {
      labelText: {
        color: action.hover.labelText.color(),
      },
      stateLayer: {
        color: action.hover.stateLayer.color(),
        opacity: action.hover.stateLayer.opacity(),
      },
    },
    focus: {
      labelText: {
        color: action.focus.labelText.color(),
      },
      stateLayer: {
        color: action.focus.stateLayer.color(),
        opacity: action.focus.stateLayer.opacity(),
      },
    },
    pressed: {
      labelText: {
        color: action.pressed.labelText.color(),
      },
      stateLayer: {
        color: action.pressed.stateLayer.color(),
        opacity: action.pressed.stateLayer.opacity(),
      },
    },
  }
}
