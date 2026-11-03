/**
 * Text-action theme projection — the Button family's one composition primitive
 * for host families whose spec publishes the ACTION rows of their own set:
 * `md.comp.dialog.action.*`, `md.comp.full-screen-dialog.header.action.*`,
 * `md.comp.sheet.side.docked.action.*`.
 *
 * ## The problem it solves
 *
 * Those hosts render their actions as the library's text Button (they own the
 * label typography, the ink, the disabled semantics and the focus/hover/press
 * machinery — a second button renderer would duplicate all of that). But each
 * host ALSO publishes its own action rows, and a hub-guided theme may override
 * them. A row that no consumer reads is not "carried by the Button": an
 * override of `comp.dialog.action.hover.labelText.color` would paint nothing.
 *
 * ## The mechanism (no new Button prop, no global state)
 *
 * A component reads its tokens from the nearest `MaterialThemeProvider`. So a
 * host wraps its action row in one nested provider that re-provides the
 * enclosing layers and extends the component overrides (`extendComponents`)
 * with `comp.button.*` values that ARE the host's own resolved action rows: the
 * Button then paints exactly what the host's set publishes, through its normal
 * single renderer, and the host's rows become genuinely consumed — an app
 * override of either layer reaches the real Text (both the label color per
 * state and the typography) and the state layer's color/opacity.
 *
 * The override values are RESOLVED reads of the host's token nodes. They are
 * passed from a JSX expression, which is the reactive site in nsh (a component
 * body runs once), so the provider's mirrored `components` accessor follows
 * a theme switch, a scheme change or a host-token override.
 *
 * ## What is projected, and what deliberately is not
 *
 * - `comp.button.text.labelText.color` ← the host's REST label color (only the
 *   families that publish one: the dialog; the side sheet's docked set has no
 *   rest row, so the Button's own text-variant color stays at rest);
 * - `comp.button.text.<state>.{labelText.color, stateLayer.{color, opacity}}`
 *   ← the host's `action.<state>.*` rows (hover/focus/pressed). The Button's
 *   own state machine still chooses the state; only the values come from the
 *   host set;
 * - `comp.button.<size>.labelText` ← the host's `action.labelText.type` (the
 *   TYPOGRAPHY aggregate of its five columns, so a column override reaches the
 *   label too). The Button paints its label from its SIZE row, which is the
 *   row this projection has to address. Nothing else of the size row (height,
 *   paddings, icon size) is touched;
 * - NOT projected: `disabled` (neither host set publishes an action disabled
 *   row — the Button's own disabled contract, `onSurface` at 38%, is the
 *   correct source, and the hosts expose `disabled` on their actions);
 *   `icon`/`outline`/`container.elevation` (a text action has no icon slot, no
 *   border and level0); and the container color (a text button is transparent —
 *   the host sets publish no container row either).
 *
 * The helper lives in the Button family, not in `foundation/`: it knows the
 * `comp.button.*` addresses, and `foundation/` must not know a component. Hosts
 * already import `Button` from here, so this adds no dependency edge.
 */

import type { TextStyle } from 'nsh'

import type { ButtonSize } from '.'
import type { StaticColor } from '../../foundation/token/component-tokens'
import type { ComponentOverrideTree } from '../../foundation/token/material-theme'
import { BUTTON_SIZE_TOKENS } from './tokens'

/**
 * One host action interaction row, as its token tree resolves it:
 * `md.comp.<family>.action.<state>.{label-text.color, state-layer.*}`.
 */
export interface TextActionStateRow {
  readonly labelText: { readonly color: StaticColor }
  readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
}

/**
 * What a host hands the projection: its three interaction rows plus, for the
 * families that publish one, the REST label row (color + the typography
 * aggregate).
 */
export interface TextActionTheme {
  readonly hover: TextActionStateRow
  readonly focus: TextActionStateRow
  readonly pressed: TextActionStateRow
  /**
   * The rest label row (`action.labelText.color` + `.type`). The side sheet's
   * docked set publishes no rest color — omit it and the Button's own text
   * variant color stays.
   */
  readonly label?: { readonly color: StaticColor, readonly type: TextStyle }
}

/** One interaction row as the Button's `comp.button.text.<state>` row. */
function stateRow(row: TextActionStateRow): Record<string, unknown> {
  return {
    labelText: { color: row.labelText.color },
    stateLayer: { color: row.stateLayer.color, opacity: row.stateLayer.opacity },
  }
}

/**
 * The component-token overrides a host lays over its enclosing theme around
 * its action row (`components={extendComponents(parent.components(), …)}`),
 * derived from its own action rows. `size` is the same `size` the host gives its action
 * Buttons — the typography row is the SIZE row's `labelText`.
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
