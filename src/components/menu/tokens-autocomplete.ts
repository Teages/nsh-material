/**
 * The option fields' component tokens: the hub's four sets
 * `md.comp.filled-autocomplete`, `md.comp.outlined-autocomplete`,
 * `md.comp.filled-select` and `md.comp.outlined-select`.
 *
 * References:
 * - .agents/skills/material-design/tokens/data/text-fields-2.json
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 *
 * Each set nests a `text-field.*` group and a `menu.*` group. The text-field
 * groups are the matching baseline TextField set (`comp.filledTextField.*` /
 * `comp.outlinedTextField.*`) with the option-field deltas applied; the menu
 * group is the shared `menu.container.*` row the baseline `Menu` reads. Both
 * nested components read their own families, so the option fields project
 * these resolved rows onto those two namespaces through a nested
 * `MaterialThemeProvider` (./autocomplete.tsx, ./exposed-dropdown.tsx).
 *
 * NOTE: the hub deprecates the nested `menu.list-item.*`, `menu.divider.*` and
 * `menu.cascading-menu-indicator.*` rows — the List/Divider families own them
 * — so none is published here. The outlined sets' `text-field.container.color`
 * has no channel on the outlined field, so it is not published. The
 * autocomplete sets lack the base set's prefix/suffix/placeholder colours and
 * `focus.activeIndicator.thickness`: those base values carry through from the
 * base set.
 */

import type {
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type { ComponentOverrideTree, ElevationRow } from '../../foundation/token/material-theme'
import type {
  FilledTextFieldTokenContract,
  OutlinedTextFieldTokenContract,
} from '../text-field/tokens'
import type { TextFieldVariant } from '../text-field/types'
import { colorRef } from '../../foundation/token/component-refs'
import { extendDefinition } from '../../foundation/token/token-definition'
import { FILLED_TEXT_FIELD_TOKENS, OUTLINED_TEXT_FIELD_TOKENS } from '../text-field/tokens'

/** The hub's `md.comp.filled-autocomplete` registration key (`comp.filledAutocomplete.*`). */
export const FILLED_AUTOCOMPLETE_TOKEN_NAME = 'filledAutocomplete'

/** The hub's `md.comp.outlined-autocomplete` registration key (`comp.outlinedAutocomplete.*`). */
export const OUTLINED_AUTOCOMPLETE_TOKEN_NAME = 'outlinedAutocomplete'

/** The hub's `md.comp.filled-select` registration key (`comp.filledSelect.*`). */
export const FILLED_SELECT_TOKEN_NAME = 'filledSelect'

/** The hub's `md.comp.outlined-select` registration key (`comp.outlinedSelect.*`). */
export const OUTLINED_SELECT_TOKEN_NAME = 'outlinedSelect'

export interface AutocompleteMenuTokenContract {
  readonly container: {
    readonly color: StaticColor
    readonly elevation: ElevationRow
    readonly shadowColor: StaticColor
    readonly shape: CornerToken
  }
}

export interface FilledAutocompleteTokenContract {
  readonly textField: FilledTextFieldTokenContract
  readonly menu: AutocompleteMenuTokenContract
}

export interface OutlinedAutocompleteTokenContract {
  readonly textField: OutlinedTextFieldTokenContract
  readonly menu: AutocompleteMenuTokenContract
}

export interface FilledSelectTokenContract {
  readonly textField: FilledTextFieldTokenContract
  readonly menu: AutocompleteMenuTokenContract
}

export interface OutlinedSelectTokenContract {
  readonly textField: OutlinedTextFieldTokenContract
  readonly menu: AutocompleteMenuTokenContract
}

/** The `menu.container.*` group all four option-field sets share. */
const OPTION_MENU_TOKENS: ComponentDefaults<AutocompleteMenuTokenContract> = {
  container: {
    color: colorRef('surfaceContainer'),
    elevation: md => md.sys.elevation.level2,
    shadowColor: colorRef('shadow'),
    shape: 'extraSmall',
  },
}

/** `md.comp.filledAutocomplete.*` — the filled autocomplete's token definitions. */
export const FILLED_AUTOCOMPLETE_TOKENS: ComponentDefaults<FilledAutocompleteTokenContract> = {
  textField: extendDefinition(FILLED_TEXT_FIELD_TOKENS, {
    // The hub draws the autocomplete's leading icon at 20dp (base 24dp).
    leadingIcon: { size: 20 },
  }),
  menu: OPTION_MENU_TOKENS,
}

/** `md.comp.outlinedAutocomplete.*` — the outlined autocomplete's token definitions. */
export const OUTLINED_AUTOCOMPLETE_TOKENS: ComponentDefaults<OutlinedAutocompleteTokenContract> = {
  textField: extendDefinition(OUTLINED_TEXT_FIELD_TOKENS, {
    hover: {
      labelText: {
        color: colorRef('onSurfaceVariant'),
      },
    },
    focus: {
      // The autocomplete's focused outline is 2dp (base 3dp).
      outline: {
        width: 2,
        color: colorRef('primary'),
      },
    },
  }),
  menu: OPTION_MENU_TOKENS,
}

/** `md.comp.filledSelect.*` — the filled select's token definitions. */
export const FILLED_SELECT_TOKENS: ComponentDefaults<FilledSelectTokenContract> = {
  textField: extendDefinition(FILLED_TEXT_FIELD_TOKENS, {
    hover: {
      labelText: {
        color: colorRef('onSurface'),
      },
    },
    focus: {
      trailingIcon: {
        color: colorRef('primary'),
      },
    },
  }),
  menu: OPTION_MENU_TOKENS,
}

/** `md.comp.outlinedSelect.*` — the outlined select's token definitions. */
export const OUTLINED_SELECT_TOKENS: ComponentDefaults<OutlinedSelectTokenContract> = {
  textField: extendDefinition(OUTLINED_TEXT_FIELD_TOKENS, {
    focus: {
      trailingIcon: {
        color: colorRef('primary'),
      },
      // NOTE: the hub aliases this width to `md.sys.state.focus-indicator.thickness`; the base
      // set keeps the literal 3 with a NOTE, so the select keeps the base literal too.
    },
  }),
  menu: OPTION_MENU_TOKENS,
}

/**
 * The `comp.<filled|outlined>TextField.*` override tree for a nested option field:
 * calling the group node reads the whole resolved group, so every leaf read is
 * tracked and a theme change re-evaluates the expression.
 */
export function autocompleteFieldOverrides<
  T extends { readonly textField: () => unknown },
>(
  tokens: T,
  variant: TextFieldVariant,
): ComponentOverrideTree {
  return {
    [variant === 'filled'
      ? 'filledTextField'
      : 'outlinedTextField']: tokens.textField(),
  }
}

/**
 * The `comp.menu.container.*` override tree for an option field's nested menu.
 * Calling the container group node reads the whole resolved row, so every leaf
 * read is tracked and a theme change re-evaluates the expression.
 */
export function autocompleteMenuOverrides<
  T extends { readonly menu: { readonly container: () => unknown } },
>(
  tokens: T,
): ComponentOverrideTree {
  return {
    menu: {
      container: tokens.menu.container(),
    },
  }
}
