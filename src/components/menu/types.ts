/**
 * Menu's public types: the anchored panel, the row, the Expressive vertical menu's
 * section label, group container and gap, the divider and the three option fields.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

import type { Bounds, JSX, Point, ViewRef } from 'nsh'
import type { IconSlot } from '../../foundation/icon-slot'
import type {
  TextFieldAppearance,
  TextFieldProps,
  TextFieldVariant,
} from '../text-field'

export type MenuAlign = 'top' | 'bottom'

export type MenuVariant = 'baseline' | 'expressive'

export type MenuColor = 'standard' | 'vibrant'

/** Where a `MenuGroup` sits among its menu's groups. */
export type MenuGroupPosition = 'single' | 'first' | 'middle' | 'last'

/** Where a `MenuItem` sits among its group's rows. */
export type MenuItemPosition = 'single' | 'first' | 'middle' | 'last'

/** An item icon slot: an element rendered as it is, or a constructor the item mounts with its reactive size and colour. */
export type MenuIcon = IconSlot

/**
 * Where the panel hangs from: a trigger view (`ViewRef`), a point (`{ x, y }` in the
 * root view's coordinates, e.g. `ContextMenuEvent.pagePosition`), or a box
 * (`{ origin, size }` in the root view's coordinates).
 */
export type MenuAnchor = ViewRef | Point | Bounds

export interface MenuProps {
  open: boolean
  /** The Expressive vertical menu (default), or the baseline M3 menu (`"baseline"`). */
  variant?: MenuVariant
  /** The Expressive vertical menu's color style (default standard). */
  color?: MenuColor
  /**
   * Called when the area around the menu is tapped or Escape is pressed.
   */
  onDismiss?: () => void
  /** Returns focus to the trigger after a keyboard dismissal. */
  returnFocus?: () => void
  /** Closes the menu when Tab leaves it, preserving the destination Tab selects. */
  dismissOnTab?: boolean
  /** The trigger's edge the panel hangs from (default `"bottom"` = below). */
  align?: MenuAlign
  /** The gap between the trigger's edge and the panel, in points (default 8). */
  gap?: number
  /** The panel container's role: `"menu"` (default) or `"group"` for a custom panel. */
  panelRole?: 'menu' | 'group'
  /** The panel's accessible name (the `role="menu"` container's label). */
  panelLabel?: string
  /**
   * Where the panel hangs from: a trigger `ViewRef`, a `Point` (`{ x, y }` in root view
   * coordinates, e.g. `ContextMenuEvent.pagePosition`), or `Bounds` (`{ origin, size }` in
   * root view coordinates). Given, the panel shows through the native `<Overlay>`; omitted
   * (or `null`), it stays absolutely positioned against the caller's `relative` parent.
   */
  anchor?: MenuAnchor | null
  /** The `MenuItem`s (and optional `MenuDivider`s). */
  children?: JSX.Element
  testID?: string
  /** Extra classes for the panel, merged after the component's own. */
  class?: string
  /** Style passthrough for the panel. */
  style?: any
  /**
   * Scrolls the entries once they no longer fit; a menu that fits mounts no Scroll and
   * stays unclipped. For an anchored menu the cap is the room the Overlay has on the
   * panel's side (reported by `onPosition`, further clamped to `maxHeight` when given,
   * so the panel never runs past the window); for an in-place menu it is `maxHeight` or
   * `menuMaxHeight(windowHeight)`.
   */
  scrollable?: boolean
  /**
   * Overrides the scrollable height cap, in points; an anchored menu is still held to
   * the room on its side (default `menuMaxHeight(windowHeight)`).
   */
  maxHeight?: number
  /**
   * Moves the screen reader's focus to the first row on open (default true); a menu
   * filtering under an editable field passes false so typing continues.
   */
  focusOnOpen?: boolean
  onLayout?: (e: { bounds: Bounds }) => void
}

export interface MenuItemProps {
  label: string
  /** Optional supporting text under the label (Expressive anatomy element 8). */
  supportingText?: string
  /** Optional badge element (Expressive anatomy element 5); pass its spoken text in `badgeLabel`. */
  badge?: JSX.Element
  /** The badge's spoken text, composed after the row's name. */
  badgeLabel?: string
  /** A free leading slot (image, progress, swatch); replaces `icon`, decorative. */
  leading?: JSX.Element
  /** A free trailing slot (image, progress, swatch); replaces `trailingIcon`, decorative. */
  trailing?: JSX.Element
  /** Optional leading icon (24dp): a constructor (coloured per state) or an element. */
  icon?: MenuIcon
  /** Optional trailing icon; a SELECTED row draws its check first, then this. */
  trailingIcon?: MenuIcon
  /** Optional trailing text (shortcuts, keyboard commands). */
  trailingText?: string
  onPress?: () => void
  /** Takes no presses and dims the row; a disabled row still receives focus. */
  disabled?: boolean
  /**
   * Fills the row with the selection and draws the trailing check. Passing it (true OR
   * false) makes the row a `menuitemradio` (or `menuitemcheckbox`) reporting `checked`.
   */
  selected?: boolean
  /** Which selection role a `selected` row reports: `"single"` (default) or `"multiple"`. */
  selectMode?: 'single' | 'multiple'
  /**
   * A lazy cascading submenu: called only while its panel is open. Focus alone does NOT
   * open it — the open pass focuses the first item, which must not cascade a submenu.
   */
  submenu?: () => JSX.Element
  /** testID for the submenu panel (default `${testID}-submenu`). */
  submenuTestID?: string
  onLayout?: (e: { bounds: Bounds }) => void
  /** Reports the submenu panel's real frame relative to this row. */
  onSubmenuLayout?: (e: { bounds: Bounds }) => void
  testID?: string
  /** Extra classes, merged after the component's own. */
  class?: string
  /** Style passthrough. */
  style?: any
}

/** A group divider between entries, rendered with the standalone Divider; 8dp/12dp are measurements. */
export interface MenuDividerProps {
  testID?: string
  onLayout?: (e: { bounds: Bounds }) => void
  /** Extra classes, merged after the component's own. */
  class?: string
  /** Style passthrough (applied to the spacing wrapper). */
  style?: any
}

/** The interaction state a row resolves its content rows for. */
export type MenuItemInteraction = 'rest' | 'hover' | 'focus' | 'pressed'

/** The Expressive vertical menu's non-interactive section label. */
export interface MenuSectionLabelProps {
  label: string
  /** Optional supporting text under the section label. */
  supportingText?: string
  testID?: string
  class?: string
  style?: any
}

/** The Expressive vertical menu's grouped surface container. */
export interface MenuGroupProps {
  /** The group's `MenuItem`s (and optional section labels/dividers). */
  children?: JSX.Element
  testID?: string
  class?: string
  style?: any
}

/** The Expressive vertical menu's group gap (non-focusable, 2dp default). */
export interface MenuGapProps {
  testID?: string
  class?: string
  style?: any
}

/**
 * Menu presentation and behavior overrides accepted by `FieldMenuBox` and the
 * option fields. `open`, `onDismiss`, `anchor`, `children` and `testID` are
 * owned by the field wrapper itself.
 */
export type FieldMenuOptions = Pick<
  MenuProps,
  | 'variant'
  | 'color'
  | 'align'
  | 'gap'
  | 'scrollable'
  | 'maxHeight'
  | 'panelRole'
  | 'panelLabel'
  | 'dismissOnTab'
  | 'returnFocus'
  | 'focusOnOpen'
  | 'onLayout'
  | 'class'
  | 'style'
>

/** Which MD3 option-field token projection `FieldMenuBox` applies to its subtree. */
export type FieldMenuTokenScope = 'none' | 'select' | 'autocomplete'

/**
 * Custom menu content: static/reactive JSX children or a render callback receiving
 * reactive signal getters so NSH's single-mount execution stays live as state changes.
 */
export type FieldMenuContent<Scope> = JSX.Element | ((scope: Scope) => JSX.Element)

/** Reactive scope passed to `FieldMenuBox`'s `trigger` and `children` render props. */
export interface FieldMenuBoxScope {
  /** Whether the field's open intent is currently true (before any `panelOpen` gate). */
  open: () => boolean
  /** Whether the menu panel is currently shown (`!disabled && open() && panelOpen`). */
  expanded: () => boolean
  /** Sets the open state (no-op when opening while `disabled`). */
  setOpen: (next: boolean) => void
  /** Opens the menu (no-op when `disabled`). */
  openMenu: () => void
  /** Closes the menu. */
  close: () => void
  /** Measured width of the anchor host view in dp (`0` before first layout). */
  anchorWidth: () => number
}

/**
 * Low-level composable anchor/scope container for field-anchored menus.
 * Owns host layout width measurement (`fieldMenuWidth`), controlled/uncontrolled
 * open state, optional MD3 select/autocomplete token projection and the anchored
 * `<Menu>`, while letting callers compose any trigger and menu content.
 */
export interface FieldMenuBoxProps {
  /** Controlled open state. Omit to let `FieldMenuBox` manage its own open signal. */
  open?: boolean
  /** Initial open state when uncontrolled (default `false`). */
  defaultOpen?: boolean
  /** Called whenever the open state changes (trigger, dismissal, or scope actions). */
  onOpenChange?: (open: boolean) => void
  /**
   * Optional visibility gate layered on top of `open` (default `true`).
   * Option fields in built-in `options` mode pass `filtered().length > 0`.
   */
  panelOpen?: boolean
  /** Blocks opening via `openMenu` / `setOpen(true)` and suppresses the panel. */
  disabled?: boolean
  /**
   * Match the menu's width to the host width clamped to 112–280dp via
   * `fieldMenuWidth` (default `true`). Caller `menu.style` merges after and wins.
   */
  matchAnchorWidth?: boolean
  /**
   * Optional MD3 select or autocomplete token projection (`"none"` default,
   * `"select"`, or `"autocomplete"`). Structural prop — keep constant per instance.
   */
  tokenScope?: FieldMenuTokenScope
  /** Field variant used by `tokenScope` (`"outlined"` default, or `"filled"`). */
  fieldVariant?: TextFieldVariant
  /**
   * Field appearance used by `tokenScope`: `"expressive"` (default, the field a sibling
   * `TextField` draws) or `"baseline"` (the option field's own set).
   */
  fieldAppearance?: TextFieldAppearance
  /** Default `focusOnOpen` for the anchored `<Menu>` (overridden by `menu.focusOnOpen`). */
  focusOnOpen?: boolean
  /**
   * Presentation and behavior overrides forwarded to the anchored `<Menu>`. Its
   * `scrollable` defaults to `true` here (a field's menu scrolls under a short viewport;
   * pass `false` to opt out), unlike the standalone `Menu`.
   */
  menu?: FieldMenuOptions
  /** The menu panel's `testID`. */
  menuTestID?: string
  /** The trigger subtree (e.g. a `role="combobox"` wrapping a `TextField`, plus any chips). */
  trigger: FieldMenuContent<FieldMenuBoxScope>
  /** The menu's content (`MenuItem`s, `MenuGroup`s, `MenuSectionLabel`s, `MenuGap`s, …). */
  children?: FieldMenuContent<FieldMenuBoxScope>
  /** Extra classes for the outer anchor host `<View>`. */
  class?: string
  /** Style passthrough for the outer anchor host `<View>`. */
  style?: any
}

/** Common `TextField` form-field props forwarded by the option field presets. */
export type OptionFieldTextProps = Pick<
  TextFieldProps,
  'leadingIcon' | 'supportingText' | 'error' | 'density' | 'inputRef'
>

/** Shared menu state and presentation props for the three option field presets. */
export interface OptionFieldMenuProps {
  /** Controlled open state. Omit to let the field manage its own open state. */
  open?: boolean
  /** Called whenever the menu opens or closes. */
  onOpenChange?: (open: boolean) => void
  /** Presentation and behavior overrides forwarded to the anchored `<Menu>`. */
  menu?: FieldMenuOptions
}

/** Reactive scope passed to `ExposedDropdown`'s `children` render prop. */
export interface ExposedDropdownMenuScope {
  open: () => boolean
  close: () => void
  /** The field's current committed `value`. */
  value: () => string
  /** Commits `value` via `onChange` (when provided) and closes the menu. */
  select: (value: string) => void
}

export interface ExposedDropdownProps extends OptionFieldTextProps, OptionFieldMenuProps {
  label: string
  /** The committed value shown in the read-only field. */
  value: string
  /** Built-in string option list. Ignored when `children` is provided. */
  options?: readonly string[]
  /** Called with the chosen option (used by built-in `options` rows and `scope.select`). */
  onChange?: (value: string) => void
  /**
   * Custom menu content (`MenuItem`s, `MenuGroup`s, `MenuSectionLabel`s, `MenuGap`s, …)
   * rendered inside the anchored `<Menu>` in place of the built-in `options` rows.
   */
  children?: FieldMenuContent<ExposedDropdownMenuScope>
  placeholder?: string
  disabled?: boolean
  testID?: string
  /** The menu panel's testID (default `${testID}-menu`). */
  menuTestID?: string
  class?: string
  style?: any
}

/** Reactive scope passed to `AutocompleteField`'s `children` render prop. */
export interface AutocompleteFieldMenuScope {
  open: () => boolean
  close: () => void
  /** The field's current text / filter query (`props.value`). */
  query: () => string
  /** The caller's committed choice (`props.selected`). */
  selected: () => string | undefined
  /** Commits `value` via `onSelect ?? onChange` and closes the menu. */
  select: (value: string) => void
}

export interface AutocompleteFieldProps extends OptionFieldTextProps, OptionFieldMenuProps {
  /** The field's floating label. */
  label: string
  /** The field's text — also the filter query (controlled). */
  value: string
  /**
   * The committed choice, if the caller tracks one: that option is the menu's checked
   * radio row. The field's text is only the query.
   */
  selected?: string
  /** Called with the next text on every edit. */
  onChange: (next: string) => void
  /** The full option list; the menu narrows it with `filterMenuOptions`. Ignored when `children` is provided. */
  options?: readonly string[]
  /** Called with the chosen option (defaults to `onChange`). */
  onSelect?: (option: string) => void
  /**
   * Custom menu content rendered inside the anchored `<Menu>` in place of the
   * built-in filtered `options` rows. In custom mode the menu stays open while
   * `open` is true (zero-match auto-hide is owned by the caller or controlled `open`).
   */
  children?: FieldMenuContent<AutocompleteFieldMenuScope>
  placeholder?: string
  disabled?: boolean
  testID?: string
  /** The menu panel's testID (default `${testID}-menu`). */
  menuTestID?: string
  class?: string
  style?: any
}

/** Reactive scope passed to `MultiAutocompleteField`'s `children` render prop. */
export interface MultiAutocompleteFieldMenuScope {
  open: () => boolean
  close: () => void
  /** The current filter query (controlled `props.query` or internal signal). */
  query: () => string
  /** Updates the filter query (syncs internal signal when uncontrolled and notifies `onQueryChange`). */
  setQuery: (next: string) => void
  /** Convenience helper equivalent to `setQuery("")`. */
  clearQuery: () => void
  /** The currently selected values (`props.values`). */
  values: () => readonly string[]
  /** Toggles `option` in `values` via `onChange`, keeping the menu open. */
  toggle: (option: string) => void
}

export interface MultiAutocompleteFieldProps extends OptionFieldTextProps, OptionFieldMenuProps {
  /** The field's floating label. */
  label: string
  /** The selected values (rendered as removable input chips). */
  values: readonly string[]
  /** Called with the next selection after a toggle or a chip removal. */
  onChange: (next: string[]) => void
  /** The full option list; the menu narrows it by the typed query. Ignored when `children` is provided. */
  options?: readonly string[]
  /** Controlled filter query. Omit to let the field manage its own query state. */
  query?: string
  /** Called whenever the filter query changes. */
  onQueryChange?: (next: string) => void
  /**
   * Custom menu content rendered inside the anchored `<Menu>` in place of the
   * built-in filtered `options` rows.
   */
  children?: FieldMenuContent<MultiAutocompleteFieldMenuScope>
  /** `"outlined"` (default) or `"filled"`. */
  variant?: TextFieldVariant
  /** Field appearance forwarded to `TextField`. */
  appearance?: TextFieldAppearance
  placeholder?: string
  disabled?: boolean
  testID?: string
  /** The menu panel's testID (default `${testID}-menu`). */
  menuTestID?: string
  class?: string
  style?: any
}
