/**
 * `textActionThemeOverrides`: projects a host family's own `action.*` token rows
 * onto `comp.button.text.<state>` for its action buttons.
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/specs.md
 * - .agents/skills/material-design/references/components/side-sheets/specs.md
 *
 * NOTE: those hosts render their actions with the shared text Button, so their
 * own `md.comp.<family>.action.*` rows had no consumer and a theme override of
 * one painted nothing. The overrides below ARE the host's resolved rows, so the
 * Button paints what the host publishes through its one renderer.
 */

import type { TextStyle } from 'nsh'

import type { ButtonSize } from '.'
import type { StaticColor } from '../../foundation/token/component-tokens'
import type { ComponentOverrideTree } from '../../foundation/token/material-theme'
import { BUTTON_SIZE_TOKENS } from './tokens'

export interface TextActionStateRow {
  readonly labelText: { readonly color: StaticColor }
  readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
}

export interface TextActionTheme {
  readonly hover: TextActionStateRow
  readonly focus: TextActionStateRow
  readonly pressed: TextActionStateRow
  /**
   * Omit when the host's set publishes no rest colour (the Button's own text
   * variant colour stays).
   */
  readonly label?: { readonly color: StaticColor, readonly type: TextStyle }
}

/** One interaction row as `comp.button.text.<state>`. */
function stateRow(row: TextActionStateRow): Record<string, unknown> {
  return {
    labelText: { color: row.labelText.color },
    stateLayer: { color: row.stateLayer.color, opacity: row.stateLayer.opacity },
  }
}

/**
 * The `comp.button.*` overrides for a host's action row. `size` is the size the
 * host gives its action buttons: the typography lands on that size row.
 */
export function textActionThemeOverrides(
  rows: TextActionTheme,
  options: { readonly size?: ButtonSize } = {},
): ComponentOverrideTree {
  const variant: Record<string, unknown> = {
    text: {
      hovered: stateRow(rows.hover),
      focused: stateRow(rows.focus),
      pressed: stateRow(rows.pressed),
      ...(rows.label === undefined
        ? {}
        : {
            labelText: { color: rows.label.color },
          }),
    },
  }
  if (rows.label !== undefined) {
    variant[BUTTON_SIZE_TOKENS[options.size ?? 'sm']] = { labelText: rows.label.type }
  }
  return { button: variant }
}
