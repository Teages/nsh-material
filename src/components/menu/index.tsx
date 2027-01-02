/**
 * MD3 menu: the anchored dropdown panel (`Menu`), its row (`MenuItem`) and the
 * anatomy's divider entry (`MenuDivider`).
 *
 * The family is split by layer: `types` (props + unions), `context` (the surface's focus
 * model), `colors`/`colors-expressive` and `data` (resolvers over the token tree),
 * `geometry`/`layout` (pure value and placement math), `model`/`item-model` (signals + the
 * reads they combine with), `keys`/`gesture`/`motion` (input and the panel timeline),
 * `panel`/`surface`/`menu` and `item`/`item-content`/`item-submenu` (one file per rendered
 * layer), the Expressive section label, group container and gap, the divider and the three
 * option fields. This
 * file preserves the family's public surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 *
 * NOTE: the pinned hub deprecates the nested `list-item.*`, `divider.*` and
 * `cascading-menu-indicator.*` rows in favour of the standalone components, so
 * the row colors/state layers come from the List family and the rule from
 * Divider.
 */

export { AutocompleteField } from './autocomplete'
export type { AutocompleteFieldTokensProps, AutocompleteFieldWithTokensProps } from './autocomplete'
export { menuFocusIndicator, menuItemColors } from './colors'
export { expressiveMenuItemColors } from './colors-expressive'
export { MenuDivider } from './divider'
export { ExposedDropdown } from './exposed-dropdown'
export type { ExposedDropdownTokensProps, ExposedDropdownWithTokensProps } from './exposed-dropdown'
export { FieldMenuBox } from './field-menu-box'
export { MenuGap } from './gap'
export { fieldMenuWidth, menuMaxHeight } from './geometry'
export { MenuGroup } from './group'
export { MenuItem } from './item'
export { menuGroupPosition, menuGroupRadii, menuItemPosition, menuItemRadii, menuPanelInactive } from './layout'
export type { MenuShapeRadii } from './layout'
export { Menu } from './menu'
export { MultiAutocompleteField } from './multi-autocomplete'
export { filterMenuOptions } from './options'
export { MenuSectionLabel } from './section-label'
export * from './tokens'
export * from './tokens-autocomplete'
export type {
  AutocompleteFieldMenuScope,
  AutocompleteFieldProps,
  ExposedDropdownMenuScope,
  ExposedDropdownProps,
  FieldMenuBoxProps,
  FieldMenuBoxScope,
  FieldMenuContent,
  FieldMenuOptions,
  FieldMenuTokenScope,
  MenuAlign,
  MenuAnchor,
  MenuColor,
  MenuDividerProps,
  MenuGapProps,
  MenuGroupPosition,
  MenuGroupProps,
  MenuIcon,
  MenuItemInteraction,
  MenuItemPosition,
  MenuItemProps,
  MenuProps,
  MenuSectionLabelProps,
  MenuVariant,
  MultiAutocompleteFieldMenuScope,
  MultiAutocompleteFieldProps,
  OptionFieldMenuProps,
  OptionFieldTextProps,
} from './types'
