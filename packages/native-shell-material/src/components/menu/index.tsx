/**
 * MD3 menu: the anchored dropdown panel (`Menu`), its row (`MenuItem`) and the
 * anatomy's divider entry (`MenuDivider`). The baseline hub set is applied
 * (surface-container container at level 2, extra-small corners, 48dp
 * full-bleed rows); the row colors/state layers come from the standalone List
 * family and the rule from the standalone Divider, because the pinned hub
 * deprecates the nested `list-item.*` / `divider.*` /
 * `cascading-menu-indicator.*` rows in favor of them. The Expressive
 * `md.comp.menus` family is a different component shape and is not applied.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Menu.kt
 * - .agents/skills/material-3/references/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/MenuTokens.kt
 *
 * Anchoring: with an `anchor` view the panel shows through the native
 * `<Overlay>` — above all other content, moved to the side with room, an
 * outside press anywhere in the window dismisses (androidx's Popup). Without
 * one the panel stays absolutely positioned against the caller's `relative`
 * parent (the legacy in-place mode: no paint-order escape, the outside
 * catcher covers the anchor ±64pt). While a row holds keyboard focus the
 * surface binds Up/Down, Home/End, letters, Left/Right, Enter/Space and
 * Escape (accessibility.md Keyboard navigation). The arrows move WITHIN the
 * panel that holds the focus, Right opens the focused row's submenu and moves
 * into it, and Left closes it back to the row that opened it — so a cascading
 * submenu is reachable by keyboard, not only by pointer. A filtering field
 * keeps that focus (`focusOnOpen: false`) so typing is not stolen.
 */

import type { Bounds, JSX, ViewRef, ViewStyle } from 'nsh'
import type { IconName, IconSource } from '../../foundation/icon'
import type { TimingPairing } from '../../foundation/motion'

import type {
  AnimatedColor,
  ComponentTokenTree,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { ListTokenContract } from '../list/tokens'
import type { MenusTokenContract, MenuTokenContract } from './tokens'
import {
  cleanup,
  context,
  createMotion,
  effect,
  Keyboard,
  keymap,
  Overlay,
  platform,
  Scroll,
  setAccessibilityFocus,
  signal,
  Text,
  View,
  windowSize,
} from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { enterOverlayFrom, exitOverlayFrom, noTransitionWhenReduced, specFromCurrent } from '../../foundation/motion'
import { OutsideCatcher } from '../../foundation/outside-catcher'
import { createRipple } from '../../foundation/ripple'
import { blend, shadowWithColor, springTransition, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom, typeStyleFrom } from '../../foundation/token/read'
import { Chip } from '../chip'
import { Divider } from '../divider'
import { LIST_TOKENS } from '../list/tokens'
import { TextField } from '../text-field'
import { MENU_TOKEN_NAME, MENU_TOKENS, MENUS_TOKEN_NAME, MENUS_TOKENS } from './tokens'

export * from './tokens'

/** Which edge of the trigger the panel hangs from. */
export type MenuAlign = 'top' | 'bottom'

/** The baseline menu or the Expressive vertical-menu shape. */
export type MenuVariant = 'baseline' | 'expressive'

/** The Expressive vertical menu's two color mappings. */
export type MenuColor = 'standard' | 'vibrant'

/**
 * An item icon slot: a name from ./icon (sized + colored by the item —
 * the spec-true path) or a caller-built element (escape hatch, owns its
 * size and color).
 */
export type MenuIcon = IconSource | JSX.Element

export interface MenuProps {
  /** Whether the menu shows. */
  open: boolean
  /** `"baseline"` (default) or the Expressive vertical menu. */
  variant?: MenuVariant
  /** The Expressive vertical menu's color style (default standard). */
  color?: MenuColor
  /**
   * Called when the area around the menu is tapped or Escape pressed.
   * Where the screen reader's focus goes afterwards is the CALLER's decision
   * (menus/accessibility.md §Focus: "Where focus is placed after closing the
   * menu depends on the app.") — the caller holds the trigger's ref. The
   * surface does not move it back: a desktop outside press continues to the
   * control it landed on, and a menu that closed after a selection usually
   * leaves the app elsewhere.
   */
  onDismiss?: () => void
  /** The trigger's edge the panel hangs from (default `"bottom"` = below). */
  align?: MenuAlign
  /**
   * The gap between the trigger's edge and the panel, in points. Default 8
   * (the legacy anchor measurement every existing menu keeps); a caller whose
   * spec publishes its own distance passes it — the SplitButton's attached
   * menu uses 4 (split-button/guidelines.md: "The menu should be 4dp from the
   * split button"). Applied in both anchored (the Overlay offset) and
   * in-place modes.
   */
  gap?: number
  /**
   * The role of the panel container. Default `"menu"` (a menu of
   * `MenuItem`s; unchanged for every existing menu). A CUSTOM panel — a card
   * or another component, not a list of menuitems — passes `"group"` so
   * assistive tech does not expect `menuitem` children; the caller then owns
   * the panel's initial focus (the Menu's focus pass only knows its own
   * `MenuItem` rows).
   */
  panelRole?: 'menu' | 'group'
  /**
   * The panel's accessible name (the `role="menu"` container's label). A
   * menu is a landmark for assistive tech, so a caller that can name it
   * should: the trigger's own label is not the panel's name.
   */
  panelLabel?: string
  /**
   * The trigger view the panel hangs from. GIVEN, the panel shows through
   * the native `<Overlay>`: in front of all other content (the hub's "menus
   * temporarily appear in front of all other permanent UI elements"), moved
   * to the side with room when the asked-for one would cut it off
   * (guidelines: "If a menu is in a position to be cut off, it should
   * automatically reposition"), following the trigger as it moves, and
   * dismissed by an outside press anywhere in the window. OMITTED, the
   * panel stays absolutely positioned against the caller's `relative`
   * parent — the legacy in-place mode, whose panel cannot escape later
   * siblings' paint order and whose outside catcher only reaches 64pt
   * beyond the anchor.
   */
  anchor?: ViewRef
  /** The `MenuItem`s (and optional `MenuDivider`s). */
  children?: JSX.Element
  testID?: string
  /** Extra classes for the panel, merged after the component's own. */
  class?: string
  /** Style passthrough for the panel. */
  style?: any
  /**
   * Scrolls the entries once they no longer fit (hub guidelines
   * "Scrolling": "Menus can scroll when all menu items can't display at
   * once … persistent scrollbar"; never use gaps in a scrolling menu).
   * The height cap is `maxHeight` or the androidx-derived
   * `menuMaxHeight(windowSize().height)`.
   */
  scrollable?: boolean
  /**
   * Overrides the scrollable height cap (points). Defaults to
   * `menuMaxHeight(windowHeight)` — the androidx MenuVerticalMargin cap.
   */
  maxHeight?: number
  /**
   * Moves the screen reader's focus to the first row on open (default true —
   * menus/accessibility.md §Focus: "When a menu opens, focus should be placed
   * on the first menu item"). A menu that filters under an EDITABLE text field
   * passes false: the field keeps the focus while the list narrows
   * (menus/guidelines.md §Filtering: "As someone types, the list of menu
   * options filters to show relevant results"), as nsh/base's selectable list
   * does for its search field; moving it would end the typing on every open.
   */
  focusOnOpen?: boolean
  /** Reports the panel's real frame (headless geometry evidence). */
  onLayout?: (e: { bounds: Bounds }) => void
}

export interface MenuItemProps {
  /** The row's label. */
  label: string
  /**
   * Optional supporting text under the label (Expressive vertical menu
   * anatomy element 8). The row remains ONE accessible element; this text is
   * composed into its name.
   */
  supportingText?: string
  /**
   * Optional badge element (Expressive anatomy element 5), rendered after
   * the label. The row stays ONE accessible element: pass the spoken text in
   * `badgeLabel` (the badge element itself is hidden from AT).
   */
  badge?: JSX.Element
  /** The badge's spoken text, composed after the row's name (like other hosts). */
  badgeLabel?: string
  /**
   * A free leading slot for the Expressive vertical menu (image, progress,
   * swatch). It replaces the `icon` slot when given and is decorative/
   * non-interactive (the row is one action).
   */
  leading?: JSX.Element
  /**
   * A free trailing slot (image, progress, swatch). It replaces the
   * `trailingIcon` slot when given and is decorative/non-interactive.
   */
  trailing?: JSX.Element
  /**
   * Optional leading icon (24dp): a name (colored per the state) or an
   * element (caller owns size and color).
   */
  icon?: MenuIcon
  /**
   * Optional trailing icon (the baseline anatomy's trailing slot).
   * A SELECTED row draws its check first, then this.
   */
  trailingIcon?: MenuIcon
  /**
   * Optional trailing text (shortcuts, keyboard commands — the anatomy's
   * trailing text; comp.menu.trailingText, label-large on-surface-variant).
   */
  trailingText?: string
  onPress?: () => void
  /**
   * Takes no presses and dims the row (hub a11y: disabled items receive
   * focus but aren't selectable).
   */
  disabled?: boolean
  /**
   * Fills the row with the secondary-container selection and draws the
   * trailing check. Passing it (true OR false) makes the row a selection
   * row: it reports `checked` as a `menuitemradio` (a single-choice menu) or
   * a `menuitemcheckbox` (`selectMode: "multiple"`) — the menuitem role
   * itself takes no checked/selected state (ARIA; nsh's role list).
   */
  selected?: boolean
  /**
   * Which selection role a `selected` row reports: a single-choice menu
   * (default — menus/guidelines.md §"Single- and multi-select menus":
   * "Single-select menus can have one item selected at a time") or a
   * multi-select menu ("Multi-select menus can have many selected items").
   */
  selectMode?: 'single' | 'multiple'
  /**
   * A row with a cascading submenu draws its panel when hovered or pressed
   * (the hub's keyboard table opens a submenu with **Space** or **Enter** —
   * the press path — and with Left/Right arrows, which nsh cannot deliver: the
   * surface's platform note). Focus alone does NOT open it: the screen
   * reader's open pass places the focus on the first item (accessibility.md
   * §Focus), and that placement must not cascade a submenu before the person
   * acts. The row draws the 24dp submenu indicator in its trailing slot (the
   * standalone list's trailing-icon color); selection inside the submenu
   * reports through the submenu items' own handlers — the same contract as
   * the parent menu.
   */
  /** A lazy cascading submenu: called only while its panel is open. */
  submenu?: () => JSX.Element
  /** testID for the submenu panel (default `${testID}-submenu`). */
  submenuTestID?: string
  /** Reports this row's real frame (headless geometry evidence). */
  onLayout?: (e: { bounds: Bounds }) => void
  /** Reports the submenu panel's real frame relative to this row. */
  onSubmenuLayout?: (e: { bounds: Bounds }) => void
  testID?: string
  /** Extra classes, merged after the component's own. */
  class?: string
  /** Style passthrough. */
  style?: any
}

/**
 * A group divider between entries, rendered with the standalone Divider
 * component (comp.divider.color/thickness); 8dp vertical padding and 12dp
 * inset are measurements. Dividers can't receive focus.
 */
export interface MenuDividerProps {
  testID?: string
  /** Reports the actual rule's frame (the standalone Divider's geometry). */
  onLayout?: (e: { bounds: Bounds }) => void
  /** Extra classes, merged after the component's own. */
  class?: string
  /** Style passthrough (applied to the spacing wrapper). */
  style?: any
}

/**
 * The measurements no hub token row publishes: androidx's dropdown width pair,
 * content padding and row-height/icon measurements, the legacy anchor gap, the
 * submenu geometry and the scroll cap. Every `md.comp.menu.*` row is a token in
 * ./tokens.ts.
 */
const CONTAINER_MIN_WIDTH = 112
const CONTAINER_MAX_WIDTH = 280
/**
 * specs.md Menu (baseline) focus indicator: 3dp, secondary, inner offset
 * -3dp. The pinned `md.sys.state.focusIndicator` rows are null, so the ring
 * uses these measurements until a theme assigns the token.
 */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = -3

/**
 * A field-anchored menu takes the field's width, clamped to the baseline
 * 112–280dp pair (specs.md container width). `0` before the first layout
 * leaves the panel content-sized.
 */
function fieldMenuWidth(anchorWidth: number): number | undefined {
  if (!(anchorWidth > 0))
    return undefined
  return Math.min(CONTAINER_MAX_WIDTH, Math.max(CONTAINER_MIN_WIDTH, anchorWidth))
}
/** androidx `DropdownMenuVerticalPadding`. */
const CONTAINER_PADDING_V = 8
/** The legacy gap between the trigger's edge and the panel. */
const ANCHOR_GAP = 8
/** The authored menu-to-trigger gap (the `gap` prop, default 8). */
function menuAnchorGap(gap?: number): number {
  return gap ?? ANCHOR_GAP
}
/** The baseline measurement: rows keep 48dp (the standalone list's 56 is taller). */
const ITEM_HEIGHT = 48
/** The baseline icon measurement (leading/trailing slots, check, submenu glyph). */
const ITEM_ICON_SIZE = 24
const ITEM_PADDING_H = 12
/** The gap between a row's elements. */
const ITEM_GAP = 12
/** The divider's measurement padding and its inset to the item content edges. */
const DIVIDER_PADDING_V = 8
const DIVIDER_INSET_H = 12
/** The submenu glyph: the house 24-grid directional arrow. */
const SUBMENU_ICON: IconName = 'arrow-forward'
/** androidx `MenuVerticalMargin` (the scroll cap's per-edge inset). */
const MENU_VERTICAL_MARGIN = 48

/**
 * Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ported ink.
 */
const IS_ANDROID = platform.os === 'android'

/**
 * The androidx-derived scroll cap: the whole window minus two `MenuVerticalMargin`s.
 * androidx computes it from the visible window bounds; nsh has no window-bounds
 * API, so the whole window is the safe upper bound. The hub publishes no
 * max-height row.
 */
export function menuMaxHeight(windowHeight: number): number {
  return Math.max(0, windowHeight - 2 * MENU_VERTICAL_MARGIN)
}

/**
 * The submenu context: the open CHAIN from the root item to the deepest
 * submenu (focus follows the hovered/focused submenu, hub guidelines
 * "Focus"). Keeping the ancestors on the path is what lets a nested
 * submenu open without unmounting its parent panel.
 */
interface MenuContextValue {
  /** The open tokens, root first; [] = no submenu open. */
  path: () => readonly unknown[]
  /** The menu's visual variant and, for Expressive, its color style. */
  variant: () => MenuVariant
  color: () => MenuColor
  /**
   * The row holding the keyboard focus (null = none). Rows are addressed by
   * IDENTITY, not by index: a submenu's rows mount and unmount while the
   * panel stays open, so an index captured at mount would go stale.
   */
  active: () => MenuFocusRow | null
  /**
   * The group's one Tab stop: the focused row while the focus is inside,
   * else the root panel's first enabled row.
   */
  isStop: (row: MenuFocusRow) => boolean
  /** Whether a keyboard focus is inside the menu (scopes the extra keymap). */
  focusWithin: () => boolean
  setFocus: (focused: boolean) => void
  /** Latches `row` as the keyboard focus (a row's own onFocus). */
  noteFocus: (row: MenuFocusRow) => void
  /** Moves the keyboard AND accessibility focus to `row`. */
  focusRow: (row: MenuFocusRow | null) => void
  /** The rows of one panel (`null` = the root panel), in tree order. */
  rowsOf: (panel: unknown | null) => MenuFocusRow[]
  /** The row that opened the panel `token` (null for the root panel). */
  parentRowOf: (panel: unknown | null) => MenuFocusRow | null
  /** Focuses the first enabled row of `panel` as soon as it has rows. */
  focusPanel: (panel: unknown | null) => void
  /**
   * Opens `token` below `parent` (null = a root item), keeping the
   * ancestors on the path; a stale parent resets the chain to `token`.
   */
  openAt: (token: unknown, parent: unknown | null) => void
  /** Closes every submenu ([]). */
  closeAll: () => void
  /** Closes the panel `token` and every panel below it. */
  closeFrom: (token: unknown) => void
  /**
   * Registers one row with the surface, in body (= tree) order — submenu rows
   * register only while their panel is open. The surface moves the
   * accessibility focus to the first row on every open
   * (menus/accessibility.md §Focus: "When a menu opens, focus should be placed
   * on the first menu item"). Returns the row's unregister.
   */
  registerRow: (row: MenuFocusRow) => () => void
}

/**
 * A row's handle for the surface's focus model: its native view, set by the
 * ref once mounted, plus the identity the surface navigates by.
 */
interface MenuFocusRow {
  node: () => ViewRef | undefined
  /** The visible row name for type-ahead. */
  label: () => string
  /** Disabled rows are skipped by arrow/type-ahead movement. */
  disabled: () => boolean
  /** Rows in a closed submenu are present but not reachable. */
  hidden: () => boolean
  /** A cascading row's submenu can be opened by Right. */
  hasSubmenu: () => boolean
  /** Opens this row's submenu and moves the focus into it. */
  openSubmenu: () => void
  /**
   * Latches this row as the keyboard focus. The web player only emits
   * `onFocus` for `:focus-visible` or an in-flight `focus()` call; the open
   * pass also moves accessibility focus, which focuses the DOM node without
   * that event. Without this latch the roving keymap never binds.
   */
  noteFocus: () => void
  /** Enter/Space: the same action as pressing the row. */
  activate: () => void
  /** This row's own submenu token (its identity on the open path). */
  token: unknown
  /** The token of the panel this row sits in (null = the root panel). */
  panel: unknown | null
}

const MenuContext = context<MenuContextValue>({
  path: () => [],
  variant: () => 'baseline',
  color: () => 'standard',
  active: () => null,
  isStop: () => false,
  focusWithin: () => false,
  setFocus: () => {},
  noteFocus: () => {},
  focusRow: () => {},
  rowsOf: () => [],
  parentRowOf: () => null,
  focusPanel: () => {},
  openAt: () => {},
  closeAll: () => {},
  closeFrom: () => {},
  registerRow: () => () => {},
})

/**
 * The token of the submenu panel a MenuItem sits in (null at the root
 * panel) — a nested item names its parent when it opens its own submenu.
 */
const SubmenuScope = context<unknown | null>(null)

/**
 * The interaction state a row resolves its content rows for (`rest` when the
 * pointer/focus is elsewhere — the state the hub calls "enabled").
 */
export type MenuItemInteraction = 'rest' | 'hover' | 'focus' | 'pressed'

/**
 * The colors of a menu item for one state.
 *
 * The nested `md.comp.menu.list-item.*` rows are deprecated by the pinned hub
 * ("Please use standalone list component tokens instead"), so this resolver
 * reads the List family's live `comp.list.listItem.*` tree — the same tree the
 * List renderer consumes. The Menu owns only its baseline measurements (48dp
 * row height, 24dp icons) and the transparent rest fill; everything here is
 * the migrated standalone-list path.
 *
 * This is the SAME resolver the component runs and the same paths a theme's
 * `md.comp.list.*` override reads, so a caller cannot observe a different
 * value than the one painted. Exported because headless tests can only read
 * TEXT spans (spanStyle) while the row's fill, the icons and the state layers
 * draw on Views/Canvas — the fixture binds probe Texts to this same resolver.
 * `interaction` selects the hub's per-state CONTENT + state-layer rows
 * (omitted = `rest`). Pure data resolution: call it inside JSX/computed when
 * it must be reactive.
 */
export function menuItemColors(
  state: {
    selected?: boolean
    disabled?: boolean
    /** The interaction row to resolve (`rest` when omitted). */
    interaction?: MenuItemInteraction
  },
  tokens: ComponentTokenTree<ListTokenContract>,
  menuTokens?: ComponentTokenTree<MenuTokenContract>,
): {
  /** ANIMATED: the label Text's `color` (its only consumer). */
  label: AnimatedColor
  /** STATIC: the leading icon slot's Icon Canvas paint. */
  leadingIcon: StaticColor
  /**
   * STATIC: the trailing icon slot's Icon Canvas paint (also the selected
   * row's trailing check).
   */
  trailingIcon: StaticColor
  /** ANIMATED: the trailing Text's `color` (its only consumer). */
  trailingText: AnimatedColor
  /** The supporting text's color (Expressive vertical menu). */
  supporting: AnimatedColor
  /**
   * The selection fill; null = the row is transparent (the panel shows
   * through). STATIC: it is also the hover/focus `blend(...)` base.
   */
  container: string | null
  /** The interaction's state-layer color. STATIC: the ported ink reads it. */
  stateLayer: string
  /**
   * The native ripple / ported ink color: the PRESSED row's layer color at
   * its own opacity. STATIC.
   */
  ripple: string
  /** The flat hover background (the layer over the rest fill). */
  hoverBackground: string
  /** The flat focus background (the layer over the rest fill). */
  focusBackground: string
} {
  const I = tokens.listItem
  const selected = state.selected ?? false
  const interaction = state.interaction ?? 'rest'
  // The rest fill: the selected row's own container row, else transparent
  // (the standalone list's surface fill would cover the menu panel).
  const container = selected
    ? I.selected.container.color()
    : null
  const layerOf = (kind: 'hover' | 'focus' | 'pressed'): {
    color: StaticColor
    opacity: number
  } => {
    const row = selected ? I.selected[kind].stateLayer : I[kind].stateLayer
    return {
      color: row.color(),
      opacity: row.opacity(),
    }
  }
  const composite = (layer: { color: string, opacity: number }): string =>
    container === null
      ? withAlpha(layer.color, layer.opacity)
      : blend(container, layer.color, layer.opacity)
  const pressed = layerOf('pressed')
  const hoverBackground = composite(layerOf('hover'))
  const focusBackground = composite(layerOf('focus'))
  const ripple = withAlpha(pressed.color, pressed.opacity)

  if (state.disabled) {
    const dim = (pair: { color: () => StaticColor, opacity: () => number }) =>
      withAlpha(pair.color(), pair.opacity())
    const disabledRow = selected ? I.selected.disabled : I.disabled
    const label = dim(disabledRow.labelText)
    // A disabled SELECTED row keeps its selection fill, dimmed: androidx's
    // containerColor ignores `enabled` (ListItemDefaults.kt), and the
    // standalone list's selected.disabled.container row carries the 0.38
    // projection (list/index.tsx's resolver reads the same row).
    const disabledContainer = selected
      ? dim(I.selected.disabled.container)
      : null
    const over = (layer: { color: string, opacity: number }): string =>
      disabledContainer === null
        ? withAlpha(layer.color, layer.opacity)
        : blend(disabledContainer, layer.color, layer.opacity)
    return {
      label,
      leadingIcon: dim(disabledRow.leadingIcon),
      trailingIcon: dim(disabledRow.trailingIcon),
      // The baseline publishes no trailing-text row; the disabled content
      // projection is the same one the label carries.
      trailingText: label,
      supporting: label,
      container: disabledContainer,
      // Unreachable while disabled (the engine skips hover/focus/active);
      // reported for completeness.
      stateLayer: pressed.color,
      ripple,
      hoverBackground: over(layerOf('hover')),
      focusBackground: over(layerOf('focus')),
    }
  }

  const kind = interaction === 'rest'
    ? null
    : interaction
  const selectedRow = kind ? I.selected[kind] : null
  const plainRow = kind ? I[kind] : null
  const label: AnimatedColor = selected
    ? selectedRow
      ? selectedRow.labelText.color()
      : I.selected.labelText.color()
    : plainRow
      ? plainRow.labelText.color()
      : I.labelText.color()
  const leadingIcon = selected
    ? selectedRow
      ? selectedRow.leadingIcon.color()
      : I.selected.leadingIcon.color()
    : plainRow
      ? plainRow.leadingIcon.icon.color()
      : I.leadingIcon.color()
  const trailingIcon = selected
    ? selectedRow
      ? selectedRow.trailingIcon.color()
      : I.selected.trailingIcon.color()
    : plainRow
      ? plainRow.trailingIcon.icon.color()
      : I.trailingIcon.color()
  const layerRow = selectedRow
    ? selectedRow.stateLayer
    : plainRow
      ? plainRow.stateLayer
      : selected
        ? I.selected.pressed.stateLayer
        : I.pressed.stateLayer
  return {
    label,
    leadingIcon,
    trailingIcon,
    // The selected row reuses its selected content color for the trailing
    // text (the set publishes no selected trailing-text row); the plain row
    // reads the house projection's typography row's color.
    trailingText: selected
      ? I.selected.labelText.color()
      : menuTokens
        ? menuTokens.trailingText.color()
        : I.trailingSupportingText.color(),
    supporting: selected
      ? I.selected.labelText.color()
      : I.labelText.color(),
    container,
    stateLayer: layerRow.color(),
    ripple,
    hoverBackground,
    focusBackground,
  }
}

/** The Expressive vertical menu's row colors (standard/vibrant). */
export function expressiveMenuItemColors(
  color: MenuColor,
  state: {
    selected?: boolean
    disabled?: boolean
    interaction?: MenuItemInteraction
  },
  menus: ComponentTokenTree<MenusTokenContract>,
): {
  label: AnimatedColor
  leadingIcon: StaticColor
  trailingIcon: StaticColor
  trailingText: AnimatedColor
  supporting: StaticColor
  container: string | null
  stateLayer: string
  ripple: string
  hoverBackground: string
  focusBackground: string
} {
  const set = menus[color]
  const item = set.item
  const selected = state.selected ?? false
  const interaction = state.interaction ?? 'rest'
  const disabledOpacity = menus.disabledOpacity()
  const selectedContainer = selected
    ? item.selectedContainer()
    : null
  // The selected row's state layer is its own content color: the set's
  // selected.{hovered,focused,pressed}.state-layer.color rows are
  // on-tertiary-container (standard) / on-tertiary (vibrant), not the
  // unselected on-surface layer.
  const layerColor = selected
    ? item.selectedLabelText()
    : item.stateLayer()
  const opacity = interaction === 'pressed'
    ? menus.pressedOpacity()
    : interaction === 'focus'
      ? menus.focusOpacity()
      : menus.hoverOpacity()
  const composite = selectedContainer === null
    ? withAlpha(layerColor, opacity)
    : blend(selectedContainer, layerColor, opacity)
  const label = selected
    ? item.selectedLabelText()
    : item.labelText()
  const supporting = selected
    ? item.selectedLabelText()
    : item.supportingText()
  const leadingIcon = selected
    ? item.selectedLabelText()
    : item.leadingIcon()
  const trailingIcon = selected
    ? item.selectedLabelText()
    : item.trailingIcon()
  // The disabled projection: the set's disabled.* rows for an unselected row
  // and its selected.disabled.* rows for a selected one (same color roles as
  // the selected content, at the 0.38 disabled opacity).
  const disabledLabel = selected
    ? item.selectedLabelText()
    : item.disabledLabelText()
  const disabledSupporting = selected
    ? item.selectedLabelText()
    : item.disabledSupportingText()
  const base = {
    label: state.disabled
      ? withAlpha(disabledLabel, disabledOpacity)
      : label,
    leadingIcon: state.disabled
      ? withAlpha(disabledLabel, disabledOpacity)
      : leadingIcon,
    trailingIcon: state.disabled
      ? withAlpha(disabledLabel, disabledOpacity)
      : trailingIcon,
    trailingText: state.disabled
      ? withAlpha(disabledLabel, disabledOpacity)
      : label,
    supporting: state.disabled
      ? withAlpha(disabledSupporting, disabledOpacity)
      : supporting,
    // A disabled SELECTED row keeps its selection fill, dimmed (the set's
    // selected.disabled.container.color + .container.opacity rows).
    container: state.disabled
      ? (selectedContainer === null
          ? null
          : withAlpha(selectedContainer, disabledOpacity))
      : selectedContainer,
    stateLayer: layerColor,
    ripple: withAlpha(layerColor, menus.pressedOpacity()),
    hoverBackground: composite,
    focusBackground: composite,
  }
  return base
}

/**
 * The hub's `focus.indicator.*` ring as an nsh OUTLINE (the native channel
 * for a line outside the border). The pinned sys rows are null, so the ring
 * falls back to the specs.md 3dp / -3dp measurements. A theme that assigns
 * `focus.indicator.thickness` / `.outline.offset` replaces that fallback.
 *
 * It belongs in `focusVisibleStyle` only: the hub names it the KEYBOARD focus
 * indicator (foundations/interaction/states/applying-states.md §Focused), and
 * the engine shows `focus-visible` for a focus the keyboard moved, not one
 * moved after a press or a tap (`focus_shows`).
 */
export function menuFocusIndicator(
  tokens: ComponentTokenTree<MenuTokenContract>,
): ViewStyle {
  const thickness = tokens.focus.indicator.thickness() ?? FOCUS_RING_THICKNESS
  const offset = tokens.focus.indicator.outline.offset() ?? FOCUS_RING_OFFSET
  return {
    outlineWidth: thickness,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/**
 * Renders an icon slot per the icon contract (name → sized + colored Icon;
 * element → untouched).
 */
function renderIconSlot(spec: MenuIcon | undefined, size: number, color: string): JSX.Element | null {
  if (spec === undefined)
    return null
  return isIconSource(spec)
    ? <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
    : spec
}

/**
 * The panel's enter: fades in while growing from 90%, from the anchor-
 * touching edge (see MenuSurface's transform origin). A documented
 * approximation — no menu transition tokens exist in either source
 * (data motion).
 */
function panelEnter(timing: TimingPairing): import('nsh').MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [0, 1],
      scale: [0.9, 1],
    },
  }
}

/** The panel's exit: the entrance reversed. */
function panelExit(timing: TimingPairing): import('nsh').MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [1, 0],
      scale: [1, 0.9],
    },
  }
}

export function Menu(props: MenuProps) {
  // The panel mounts when opened and STAYS mounted until its surface's
  // exit animation finishes (MenuSurface reports back via `onExited`):
  // the unmount decision lives with the motions, so a close always
  // animates out.
  const mounted = signal(false)
  effect(() => {
    if (props.open)
      mounted.set(true)
  })

  // Escape closes while open — the same path as the catcher tap. Binding
  // is scoped to `open` (effect + cleanup unbind on close and on unmount).
  // ANCHORED MODE does not bind here: the panel's Overlay takes Escape and
  // the Android back button through its `onCancel` (the engine routes them
  // to the TOP overlay first, so a menu under a dialog never steals the
  // key, and back closes the menu before it navigates). The keymap stays
  // for the legacy in-place mode, which has no overlay to receive them.
  // when:"always": the DEFAULT would drop Escape while a surface under the
  // menu holds the keyboard focus — keymap.rs `edits_text` treats every
  // non-typing key as one that input may use (the dialog/drawer/menu
  // overlays all bind the same way). Stacked bindings: nsh runs only the
  // NEWEST per Escape — the topmost overlay closes first.
  effect(() => {
    if (!props.open || props.anchor != null)
      return
    const unbind = keymap.bind(
      'escape',
      () => {
        Keyboard.dismiss()
        props.onDismiss?.()
      },
      { when: 'always' },
    )
    cleanup(unbind)
  })

  return (
    <If when={mounted()}>
      <MenuSurface {...props} onExited={() => mounted.set(false)} />
    </If>
  )
}

/**
 * Props of the mounted menu surface: the menu's own plus the unmount
 * report. `{...props}` keeps every prop a getter, so the surface follows
 * `open` reactively (jsx-and-components.md §Spreading props).
 */
type MenuSurfaceProps = MenuProps & { onExited: () => void }

/**
 * The menu surface: the invisible outside-press catcher plus the panel.
 * Mounted fresh per open (Menu's `<If>` re-creates it), so the panel's
 * `enter` motion — which plays when `createMotion` runs, i.e. when this
 * body runs — animates every opening.
 */
function MenuSurface(props: MenuSurfaceProps) {
  /**
   * The Menu's own component tokens (md.comp.menu.*), bound to the nearest
   * theme. Bound in the body because a context lookup happens once; the
   * leaves are read inside JSX so theme switches re-resolve.
   */
  const tokens = useCompTokens<MenuTokenContract>(MENU_TOKEN_NAME, MENU_TOKENS)
  const menus = useCompTokens<MenusTokenContract>(MENUS_TOKEN_NAME, MENUS_TOKENS)
  const md = useMaterialTheme()
  const variant = () => props.variant ?? 'baseline'
  const color = () => props.color ?? 'standard'
  const expressive = () => variant() === 'expressive'
  // Scale about the edge that touches the anchor: a panel hanging BELOW
  // the trigger ("bottom") grows from its top edge; one hanging ABOVE
  // ("top") grows from its bottom edge. The core may flip the asked-for
  // side when it lacks room (overlay mode's `onPosition`), so the origin
  // follows the PLACED side.
  const origin = () => (props.align === 'top'
    ? 'bottom'
    : 'top')
  const panel = createMotion({
    enter: panelEnter(enterOverlayFrom(md)),
  })
  // The placement the core actually used (overlay mode only; null until the
  // first placement, when it equals the asked-for side).
  const placed = signal<'top' | 'bottom' | 'left' | 'right' | null>(null)
  // The open cascading submenu (at most one). Submenus are absolutely
  // positioned descendants of their row, so the panel drops its clipping
  // WHILE one is open — otherwise the side panel would be cut off at the
  // parent's edge. Rows keep their own overflow-hidden frames for the ink.
  const submenuPath = signal<readonly unknown[]>([])
  const rowsVersion = signal(0)
  const focusWithin = signal(false)
  /**
   * The row holding the keyboard focus. Identity, not an index: a submenu's
   * rows mount and unmount while the panel stays open, so an index captured
   * when a row's body ran would point at the wrong row afterwards.
   */
  const activeRow = signal<MenuFocusRow | null>(null)
  /**
   * A panel whose first row should take the focus as soon as it has rows — a
   * submenu's rows mount one pass after its panel opens, so the request is
   * queued and served by the effect below.
   */
  const pendingPanel = signal<{ panel: unknown | null } | null>(null)
  /**
   * The panel's rows in tree order (row bodies run in tree order; the bodies
   * of a submenu's rows run when its panel opens).
   */
  const rows: MenuFocusRow[] = []
  const rowsOf = (panel: unknown | null) => {
    rowsVersion()
    return rows.filter(row => row.panel === panel)
  }
  /** The enabled rows of one panel, in order — the arrows' search space. */
  const enabledRowsOf = (panel: unknown | null) =>
    rowsOf(panel).filter(row => !row.disabled() && !row.hidden())
  const parentRowOf = (panel: unknown | null) => {
    if (panel == null)
      return null
    rowsVersion()
    return rows.find(row => row.token === panel) ?? null
  }
  const focusRow = (row: MenuFocusRow | null) => {
    activeRow.set(row)
    const node = row?.node()
    if (!row || !node)
      return
    node.focus()
    setAccessibilityFocus(node)
    // Accessibility focus lands on the DOM node without the keyboard
    // `onFocus` the web player requires (`:focus-visible` / `_focusCall`).
    // Latch here so the keymap and the focus ring install anyway.
    row.noteFocus()
    if (platform.os === 'web') {
      // Web's `focus()` only moves a view that is already a tab stop, and the
      // stop flips on the next commit (list/index.tsx's precedent).
      setTimeout(() => row.node()?.focus(), 0)
    }
  }
  const settlePanelFocus = (panel: unknown | null) => {
    const list = rowsOf(panel)
    const row = list.find(entry => !entry.disabled() && !entry.hidden()) ?? list[0]
    if (!row)
      return false
    focusRow(row)
    return true
  }
  const menuContext: MenuContextValue = {
    path: () => submenuPath(),
    variant,
    color,
    active: () => activeRow(),
    isStop: (row) => {
      const current = focusWithin()
        ? activeRow()
        : null
      if (current)
        return current === row
      return enabledRowsOf(null)[0] === row
    },
    focusWithin: () => focusWithin(),
    setFocus: focused => focusWithin.set(focused),
    noteFocus: (row) => {
      focusWithin.set(true)
      activeRow.set(row)
    },
    focusRow,
    rowsOf,
    parentRowOf,
    focusPanel: panel => pendingPanel.set({ panel }),
    openAt: (token, parent) => {
      const current = submenuPath()
      const at = parent == null
        ? -1
        : current.indexOf(parent)
      submenuPath.set(at >= 0
        ? [
            ...current.slice(0, at + 1),
            token,
          ]
        : [token])
    },
    closeAll: () => submenuPath.set([]),
    closeFrom: (token) => {
      const current = submenuPath()
      const at = current.indexOf(token)
      submenuPath.set(at < 0
        ? current
        : current.slice(0, at))
    },
    registerRow: (row) => {
      rows.push(row)
      rowsVersion.update(n => n + 1)
      return () => {
        const at = rows.indexOf(row)
        if (at < 0)
          return
        rows.splice(at, 1)
        // A row that leaves takes the focus latch with it (a closed submenu's
        // rows leave while the panel stays open).
        if (activeRow() === row)
          activeRow.set(null)
        rowsVersion.update(n => n + 1)
      }
    },
  }

  // menus/accessibility.md §Focus: "When a menu opens, focus should be placed
  // on the first menu item." Effects run after the elements created in the
  // same pass exist (reactivity.md §effect), so the row refs are set. The
  // first ENABLED row takes it: a disabled row stays in the tree with its
  // menuitem role (the same page §Interactability: "Disabled menu items can
  // receive focus but aren't selectable"), but it is not a keyboard stop, so
  // placing the keyboard focus on it would leave the menu without one; the
  // divider never registers, so a leading divider is skipped naturally.
  // ONCE PER OPEN: later row registrations (a submenu opening, a filtered
  // list narrowing) must not yank the focus back to the first row; the
  // latch clears when the menu closes.
  let focusedForOpen = false
  effect(() => {
    if (!props.open) {
      focusedForOpen = false
      return
    }
    if (focusedForOpen || props.focusOnOpen === false)
      return
    const first = enabledRowsOf(null)[0]
    if (!first)
      return
    focusedForOpen = true
    focusRow(first)
  })

  // The queued panel focus: a submenu's rows register when its panel mounts,
  // so the request waits for them — and a request for a panel that is no
  // longer on the open path is stale.
  effect(() => {
    const pending = pendingPanel()
    if (pending == null)
      return
    if (pending.panel != null && !menuContext.path().includes(pending.panel)) {
      pendingPanel.set(null)
      return
    }
    if (!settlePanelFocus(pending.panel))
      return
    pendingPanel.set(null)
  })

  // The menu's own keyboard model (accessibility.md §Keyboard navigation).
  // The arrows move WITHIN the panel that holds the focus — up/down never
  // leave the open submenu ("focus follows the current hovered or focused
  // submenu", guidelines §Focus), so a submenu is reachable by keyboard:
  // Right opens the focused row's submenu AND moves into it, Left closes it
  // and returns to the row that opened it. Letters type ahead inside that
  // same panel; Enter/Space select and Escape closes. Bound only while a row
  // holds the menu focus. `notEditing` keeps a filtering field's keys.
  effect(() => {
    if (!props.open || !focusWithin())
      return
    const panelOf = () => activeRow()?.panel ?? null
    const move = (delta: 1 | -1) => {
      const list = enabledRowsOf(panelOf())
      if (list.length === 0)
        return
      const current = activeRow()
      const at = current
        ? list.indexOf(current)
        : -1
      const next = at < 0
        ? (delta > 0
            ? 0
            : list.length - 1)
        : (at + delta + list.length) % list.length
      focusRow(list[next])
    }
    const bindings: Record<string, () => void> = {
      up: () => move(-1),
      down: () => move(1),
      home: () => {
        const list = enabledRowsOf(panelOf())
        if (list.length > 0)
          focusRow(list[0])
      },
      end: () => {
        const list = enabledRowsOf(panelOf())
        if (list.length > 0)
          focusRow(list[list.length - 1])
      },
      left: () => {
        const panel = panelOf()
        if (panel == null) {
          // The root panel: Left closes whatever submenu is open.
          if (menuContext.path().length > 0)
            menuContext.closeAll()
          return
        }
        // Inside a submenu: close it and return to the row that opened it.
        menuContext.closeFrom(panel)
        focusRow(parentRowOf(panel))
      },
      right: () => {
        const row = activeRow()
        if (!row?.hasSubmenu())
          return
        if (menuContext.path().includes(row.token)) {
          // Already open (hover, press, or an earlier Right): move into it.
          menuContext.focusPanel(row.token)
          return
        }
        row.openSubmenu()
      },
      // Enter/Space select the focused row (accessibility.md keyboard table).
      // Bound here, not only via the platform's press-on-Enter path: a
      // menuitem that received accessibility focus never gets that press.
      enter: () => activeRow()?.activate(),
      space: () => activeRow()?.activate(),
      escape: () => {
        Keyboard.dismiss()
        props.onDismiss?.()
      },
    }
    // Type-ahead (accessibility.md keyboard table: "Letters — Focus moves to
    // the next menu item starting with letter"): within the focused panel,
    // re-pressing the same letter cycles through its matches.
    let lastLetter = ''
    for (const letter of 'abcdefghijklmnopqrstuvwxyz') {
      bindings[letter] = () => {
        const matches = enabledRowsOf(panelOf())
          .filter(row => row.label().toLowerCase().startsWith(letter))
        if (matches.length === 0)
          return
        const current = activeRow()
        const at = current
          ? matches.indexOf(current)
          : -1
        const next = letter === lastLetter && at >= 0
          ? matches[(at + 1) % matches.length]
          : matches[0]
        lastLetter = letter
        focusRow(next)
      }
    }
    const unbind = keymap.bind(bindings, { when: 'notEditing' })
    cleanup(unbind)
  })

  // Exit bookkeeping (dialog.tsx's): `exiting` marks an exit in flight (a
  // re-open then reverses from the held progress, specFromCurrent);
  // `seq` invalidates stale exits —
  // only the LATEST exit may report the unmount.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (props.open) {
      seq.n++
      if (exiting) {
        exiting = false
        void (async () => {
          panel.play(await specFromCurrent(panel, panelEnter(enterOverlayFrom(md))))
        })()
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      await panel.play(await specFromCurrent(panel, panelExit(exitOverlayFrom(md))))
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })

  // The outside-press dismissal (hub a11y: "Tapping … outside of the menu")
  // with the keyboard-first dismissal path: the panel, the field or nothing
  // may hold focus when the press or Escape lands.
  const dismiss = () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }

  // The panel: the container rows (surface-container fill, extra-small
  // corners, level-2 shadow re-tinted from container.shadowColor), 112–280
  // wide, 8dp vertical content padding (the widths are the hub's
  // measurements). A scrolling menu caps its height at
  // the androidx-derived window budget and puts the entries in a real
  // Scroll (persistent native indicator); submenu panels escape the clip
  // while open. The in-place mode alone carries the anchor offsets and the
  // sibling z-order; the overlay mode is placed by the core against the
  // anchor view.
  const panelView = (
    <MenuContext.Provider value={menuContext}>
      <View
        role={props.panelRole ?? 'menu'}
        accessibilityLabel={props.panelLabel}
        testID={props.testID}
        class={props.class}
        onLayout={props.onLayout}
        style={[
          {
            minWidth: CONTAINER_MIN_WIDTH,
            maxWidth: CONTAINER_MAX_WIDTH,
            paddingTop: CONTAINER_PADDING_V,
            paddingBottom: CONTAINER_PADDING_V,
            borderRadius: cornerRadiusFrom(
              md,
              expressive()
                ? menus.containerShape()
                : tokens.container.shape(),
              CONTAINER_MIN_WIDTH,
            ),
            backgroundColor: expressive()
              ? menus[color()].container.color()
              : tokens.container.color(),
            // md.comp.menu.container.elevation (level 2) re-tinted from
            // md.comp.menu.container.shadow-color (Expressive uses the menus set).
            boxShadow:
              expressive()
                ? shadowWithColor(
                  menus[color()].container.elevation().boxShadow,
                  menus[color()].container.shadowColor(),
                ) ?? undefined
                : shadowWithColor(
                  tokens.container.elevation().boxShadow,
                  tokens.container.shadowColor(),
                ) ?? undefined,
            flexDirection: 'column',
            alignItems: 'stretch',
            overflow: submenuPath().length > 0
              ? 'visible'
              : 'hidden',
            ...(props.scrollable
              ? { maxHeight: props.maxHeight ?? menuMaxHeight(windowSize().height) }
              : {}),
            ...(props.anchor
              ? {}
              : {
                  position: 'absolute',
                  left: 0,
                  zIndex: 20,
                  ...(props.align === 'top'
                    ? {
                        bottom: '100%',
                        marginBottom: menuAnchorGap(props.gap),
                      }
                    : {
                        top: '100%',
                        marginTop: menuAnchorGap(props.gap),
                      }),
                }),
          },
          panel.style,
          {
            transformOrigin: placed() == null
              ? origin()
              : placed() === 'top'
                ? 'bottom'
                : 'top',
          },
          props.style,
        ]}
      >
        {props.scrollable
          ? (
              <Scroll scrollbar style={{ flexShrink: 1 }}>
                {props.children}
              </Scroll>
            )
          : (
              props.children
            )}
      </View>
    </MenuContext.Provider>
  )

  // The anchored mode: the panel's native view joins the root view above
  // every sibling subtree (androidx renders the dropdown "in a separate
  // window, on top of other content"; the hub: menus appear in front of all
  // other permanent UI elements), flipped to the side with room, and an
  // outside press anywhere dismisses. Touch screens: the outside press must
  // only dismiss (nsh-base Popover's backdrop), so the anchor-exempting
  // catcher (foundation/outside-catcher) sits under the panel — a press on
  // the trigger stays the trigger's own toggle, every other outside press
  // dismisses and reaches nothing; on the desktops `onPressOutside` closes
  // it and the press goes on to what is under the pointer. Gated on `open`,
  // not the mount window: a catcher riding the panel's exit would swallow
  // the trigger's next press (a rapid toggle stuck closed until the exit
  // lands).
  if (props.anchor) {
    return (
      <>
        {!platform.desktop && props.open && (
          <OutsideCatcher
            anchor={props.anchor}
            placed={() => placed()}
            onDismiss={dismiss}
            testID={props.testID}
          />
        )}
        <Overlay
          anchor={props.anchor}
          placement={props.align === 'top'
            ? 'top'
            : 'bottom'}
          align="start"
          offset={menuAnchorGap(props.gap)}
          onPosition={e => placed.set(e.placement)}
          onPressOutside={() => {
            if (props.open)
              dismiss()
          }}
          // Escape and the Android back button, topmost overlay first: back
          // closes the menu instead of navigating under it.
          onCancel={() => {
            if (props.open)
              dismiss()
          }}
        >
          {panelView}
        </Overlay>
      </>
    )
  }

  // The legacy in-place mode: the outside-press catcher is an invisible
  // press host 64pt beyond the anchor on every side — the farthest a
  // window-wide catcher can reach from inside the anchor's relative parent
  // (notExposed.outsidePress). No ripple: a dismiss tapper, like the Dialog
  // scrim. nsh orders `zIndex` among SIBLINGS only (docs/styling.md §zIndex),
  // so this panel can outrank only its relatives' siblings: the CALLER's
  // `relative` parent needs a zIndex when the panel must float above content
  // that comes after it (menus/guidelines.md: "Menus temporarily appear in
  // front of all other permanent UI elements"); an `anchor` is the answer
  // when the content follows outside that parent.
  //
  // The catcher is gated on `open`, not the mount window: one riding the
  // panel's exit would swallow the trigger's next press (the anchored
  // branch's rule, and the reason both modes gate it).
  return (
    <>
      {props.open && (
        <View
          testID={props.testID
            ? `${props.testID}-catch`
            : undefined}
          focusable={false}
          onPress={dismiss}
          style={{
            position: 'absolute',
            left: -64,
            top: -64,
            right: -64,
            bottom: -64,
            zIndex: 10,
          }}
        />
      )}
      {panelView}
    </>
  )
}

export function MenuItem(props: MenuItemProps) {
  // The reading scope for the row's color transition.
  const md = useMaterialTheme()
  // Per-row state — the body runs once per mount; rows are static children
  // of the panel (the caller owns them), so the ripple instance and the
  // accessor closures live for the row's lifetime. Colors resolve through
  // the accessors below so selection/disability and theme switches
  // re-resolve inside the JSX.
  const ripple = createRipple()
  /**
   * The Menu's own tokens (container/focus/trailing text) and the List
   * family's standalone list-item rows the deprecated menu list-item rows
   * redirect to. Both trees are shared per scope by useCompTokens.
   */
  const tokens = useCompTokens<MenuTokenContract>(MENU_TOKEN_NAME, MENU_TOKENS)
  const menus = useCompTokens<MenusTokenContract>(MENUS_TOKEN_NAME, MENUS_TOKENS)
  const listTokens = useCompTokens<ListTokenContract>('list', LIST_TOKENS)
  const menuCtx = MenuContext()
  const expressive = () => menuCtx.variant() === 'expressive'
  const parentToken = SubmenuScope()
  // The interaction rows are per-state leaves (the hub prints hover/focus/
  // pressed content + state-layer rows); track the row's own state so those
  // rows reach the real Text/Icon consumers, the list-family precedent.
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)
  const interaction = (): MenuItemInteraction =>
    props.disabled
      ? 'rest'
      : pressed()
        ? 'pressed'
        : focused()
          ? 'focus'
          : hovered()
            ? 'hover'
            : 'rest'
  // This row's submenu identity on the menu-wide open path (one CHAIN of
  // open submenus — hub guidelines "Focus: focus follows the current
  // hovered or focused submenu").
  const token = {}
  const submenuOpen = () => menuCtx.path().includes(token)
  /**
   * This row's view, for the surface's focus model
   * (menus/accessibility.md §Focus: the first menu item takes the focus when
   * the menu opens). Registered in body order; unregistered with the row.
   */
  let rowNode: ViewRef | undefined
  // Latched in the body: `submenu` is a JSX prop, and reading it from an
  // event handler would build the submenu outside the render pass, where no
  // theme is in reach.
  const hasSubmenu = props.submenu != null
  // Filled in once `row` exists; the surface's focus pass calls them after
  // this render, so the empty defaults never run.
  const focusApi: { note: () => void, activate: () => void } = {
    note: () => {},
    activate: () => {},
  }
  const row: MenuFocusRow = {
    node: () => rowNode,
    label: () => props.label,
    disabled: () => props.disabled === true,
    hidden: () => parentToken != null && !menuCtx.path().includes(parentToken),
    hasSubmenu: () => hasSubmenu,
    openSubmenu: () => {
      if (props.disabled || !hasSubmenu)
        return
      menuCtx.openAt(token, parentToken)
      // The submenu's rows mount with its panel; the surface focuses the
      // first of them once they exist (guidelines §Focus: focus follows the
      // focused submenu).
      menuCtx.focusPanel(token)
    },
    noteFocus: () => focusApi.note(),
    activate: () => focusApi.activate(),
    token,
    panel: parentToken,
  }
  cleanup(menuCtx.registerRow(row))
  const color = () => menuCtx.color()
  const itemHeight = () => expressive()
    ? menus.itemHeight()
    : ITEM_HEIGHT
  const iconSize = () => expressive()
    ? menus.iconSize()
    : ITEM_ICON_SIZE
  const rowPadding = () => expressive()
    ? menus.leadingSpace()
    : ITEM_PADDING_H
  const rowGap = () => expressive()
    ? menus.betweenSpace()
    : ITEM_GAP
  const colors = () =>
    expressive()
      ? expressiveMenuItemColors(
          menuCtx.color(),
          {
            selected: props.selected,
            disabled: props.disabled,
            interaction: interaction(),
          },
          menus,
        )
      : menuItemColors(
          {
            selected: props.selected,
            disabled: props.disabled,
            interaction: interaction(),
          },
          listTokens,
          tokens,
        )

  focusApi.note = () => {
    menuCtx.noteFocus(row)
    if (!props.disabled)
      focused.set(true)
  }
  focusApi.activate = () => {
    if (props.disabled)
      return
    Keyboard.dismiss()
    if (hasSubmenu) {
      if (submenuOpen())
        menuCtx.closeAll()
      else row.openSubmenu()
      return
    }
    menuCtx.closeAll()
    props.onPress?.()
  }

  /** One accessible name for the row; the supporting/badge text is composed here. */
  const accessibleLabel = () => [
    props.label,
    props.supportingText,
    props.badgeLabel,
  ].filter(Boolean).join(', ')

  /**
   * Hover moves the chain's focus: a submenu row opens its panel, every other
   * row closes whatever submenu was open (desktop/web; touch has no hover and
   * opens by press). The focused state renders without opening the panel — see
   * the `submenu` prop.
   */
  const hoverRow = () => {
    if (props.disabled)
      return
    if (hasSubmenu)
      menuCtx.openAt(token, parentToken)
    else menuCtx.closeAll()
  }

  return (
    <View
      ref={(node) => {
        rowNode = node
      }}
      focusable={menuCtx.isStop(row)}
      role={props.selected === undefined
        ? 'menuitem'
        : props.selectMode === 'multiple'
          ? 'menuitemcheckbox'
          : 'menuitemradio'}
      accessibilityLabel={accessibleLabel()}
      accessibilityState={
        props.disabled || props.selected !== undefined || props.submenu != null
          ? {
              ...(props.disabled
                ? { disabled: true }
                : {}),
              // A menuitemradio/menuitemcheckbox reports `checked`; the plain
              // menuitem role takes neither checked nor selected (ARIA).
              ...(props.selected !== undefined
                ? { checked: props.selected === true }
                : {}),
              // A row with a submenu is the submenu's trigger (aria-expanded).
              ...(props.submenu != null
                ? {
                    expanded: submenuOpen(),
                  }
                : {}),
            }
          : undefined
      }
      testID={props.testID}
      disabled={props.disabled}
      onPress={props.disabled
        ? undefined
        : () => focusApi.activate()}
      onMouseEnter={() => {
        if (!props.disabled)
          hovered.set(true)
        hoverRow()
      }}
      onMouseLeave={() => {
        hovered.set(false)
      }}
      onFocus={() => {
        // The focus state only: opening the submenu here would cascade it on
        // the open pass's own focus placement (the `submenu` prop).
        focusApi.note()
      }}
      onBlur={() => {
        focused.set(false)
        menuCtx.setFocus(false)
      }}
      onTouchStart={(e) => {
        if (!props.disabled)
          ripple.touchProps.onTouchStart(e)
      }}
      onPressDown={(e) => {
        if (!props.disabled) {
          pressed.set(true)
          ripple.touchProps.onPressDown(e)
        }
      }}
      onPressUp={() => {
        pressed.set(false)
        ripple.touchProps.onPressUp()
      }}
      onLayout={({ bounds }) => {
        ripple.touchProps.onLayout({ bounds })
        props.onLayout?.({ bounds })
      }}
      android={{
        ripple: {
          // The PRESSED row's standalone-list state-layer color at its own
          // opacity (listItem.pressed.stateLayer.* or
          // listItem.selected.pressed.stateLayer.*).
          color: colors().ripple,
          foreground: true,
        },
      }}
      class={props.class}
      style={[
        {
          position: 'relative',
          // Menu (baseline) measurements: list item height 48dp. The
          // nested md.comp.menu.list-item container row is deprecated; the
          // standalone list's one-line height (56dp) would redesign the
          // baseline menu, so this stays a sourced measurement.
          minHeight: itemHeight(),
          flexDirection: 'row',
          alignItems: 'center',
          columnGap: rowGap(),
          paddingLeft: rowPadding(),
          paddingRight: rowPadding(),
          backgroundColor: colors().container ?? undefined,
          // Expressive selection shape morph: selected rows take the medium
          // corner; others the extra-small row corner. The corner rides the
          // transition too (the hub's "menu items change shape and color when
          // selected"), and a spatial change lands at once under reduced
          // motion.
          borderRadius: expressive()
            ? cornerRadiusFrom(
                md,
                props.selected
                  ? menus.selectedItemShape()
                  : menus.itemShape(),
                itemHeight(),
              )
            : undefined,
          transitionProperty: expressive()
            ? 'backgroundColor, borderRadius'
            : 'backgroundColor',
          ...springTransition(springFrom(md, 'defaultEffects'), bezierFrom(md, 'standard')),
          ...noTransitionWhenReduced(),
          // The row clips its ink; while ITS submenu is open the frame
          // must not clip the side panel (see the row's trailing panel).
          overflow: submenuOpen()
            ? 'visible'
            : 'hidden',
        },
        props.style,
      ]}
      // The hover/focus layers are the hub's per-state rows composited over
      // the row's rest fill (withAlpha on a transparent row, blend on the
      // selected fill).
      hoverStyle={{
        backgroundColor: colors().hoverBackground,
      }}
      // The focus state layer follows the keyboard focus (`focus:`); the
      // ring is its keyboard cue (`focus-visible:`), so a row the open pass
      // focuses after a press or a tap shows the layer and no ring — the
      // engine decides that from the last input (the row's own `focused`
      // signal still resolves the interaction color rows).
      focusStyle={{
        backgroundColor: colors().focusBackground,
      }}
      focusVisibleStyle={menuFocusIndicator(tokens)}
    >
      {/* The pressed ink (non-Android): clipped by this row's own frame
          (overflow:hidden above) and the panel's rounded corners; color =
          the state layer's content color. */}
      {IS_ANDROID
        ? null
        : ripple.ink(colors().stateLayer)}
      {props.leading !== undefined
        ? (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{ pointerEvents: 'none' }}
            >
              {props.leading}
            </View>
          )
        : renderIconSlot(
            props.icon,
            iconSize(),
            colors().leadingIcon,
          )}
      {/* The label + supporting text column: the row is ONE action, so the
          supporting/badge text is composed into the row's accessible name. */}
      <View style={{
        flex: 1,
        minWidth: 0,
        flexDirection: 'column',
        rowGap: 2,
      }}
      >
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'stretch',
          columnGap: rowGap(),
        }}
        >
          <Text
            style={[
              // specs.md baseline list-item label-text is label-large. The
              // standalone list row is body-large and would paint 16/400.
              expressive()
                ? menus.labelText.type()
                : typeStyleFrom(md, 'labelLarge'),
              {
                color: colors().label,
                flexGrow: 1,
                flexShrink: 1,
                numberOfLines: 1,
              },
            ]}
          >
            {props.label}
          </Text>
          {props.badge !== undefined
            ? (
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={{ pointerEvents: 'none' }}
                >
                  {props.badge}
                </View>
              )
            : null}
          {props.trailingText != null
            ? (
                <Text
                  style={[
                    tokens.trailingText.type(),
                    { color: colors().trailingText, flexShrink: 0, numberOfLines: 1 },
                  ]}
                >
                  {props.trailingText}
                </Text>
              )
            : null}
        </View>
        {props.supportingText != null
          ? (
              <Text
                style={[
                  menus.supportingText.type(),
                  { color: colors().supporting, flexShrink: 1, numberOfLines: 1 },
                ]}
              >
                {props.supportingText}
              </Text>
            )
          : null}
      </View>
      {/* The selected row's trailing check (the legacy affordance, now
          token-colored); an explicit trailingIcon renders after it. */}
      {props.selected
        ? (
            <Icon
              name="check"
              size={iconSize()}
              color={colors().trailingIcon}
            />
          )
        : null}
      {props.trailing !== undefined
        ? (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{ pointerEvents: 'none' }}
            >
              {props.trailing}
            </View>
          )
        : renderIconSlot(
            props.trailingIcon,
            iconSize(),
            colors().trailingIcon,
          )}
      {/* The submenu indicator: trailing chevron on a row whose `submenu`
          slot is set; the color is the standalone list's trailing-icon row,
          the size the Menu baseline 24dp measurement, and a disabled row
          draws it in the disabled content color. */}
      {props.submenu != null
        ? (
            <Icon
              name={SUBMENU_ICON}
              size={iconSize()}
              color={props.disabled
                ? colors().trailingIcon
                : listTokens.listItem.trailingIcon.color()}
            />
          )
        : null}
      {/* The submenu surface, at the row's side (left:100% = the row's
          trailing edge, top:0 = the row's top) — hub guidelines: "Submenus
          should open next to the parent menu item without overlapping it".
          The token offset is 0: the panel touches the parent item's edge
          instead of covering it. It paints above the parent panel (z 30)
          and follows the same surface tokens. */}
      {props.submenu != null
        ? (
            <If when={submenuOpen()}>
              <View
                role="menu"
                testID={props.submenuTestID ?? (props.testID
                  ? `${props.testID}-submenu`
                  : undefined)}
                onLayout={props.onSubmenuLayout}
                style={{
                  position: 'absolute',
                  left: '100%',
                  top: 0,
                  zIndex: 30,
                  minWidth: CONTAINER_MIN_WIDTH,
                  maxWidth: CONTAINER_MAX_WIDTH,
                  paddingTop: CONTAINER_PADDING_V,
                  paddingBottom: CONTAINER_PADDING_V,
                  // The submenu is a menu surface: the same container rows.
                  borderRadius: cornerRadiusFrom(
                    md,
                    expressive()
                      ? menus.containerShape()
                      : tokens.container.shape(),
                    CONTAINER_MIN_WIDTH,
                  ),
                  backgroundColor: expressive()
                    ? menus[color()].container.color()
                    : tokens.container.color(),
                  boxShadow:
                (expressive()
                  ? shadowWithColor(
                      menus[color()].container.elevation().boxShadow,
                      menus[color()].container.shadowColor(),
                    )
                  : shadowWithColor(
                      tokens.container.elevation().boxShadow,
                      tokens.container.shadowColor(),
                    )) ?? undefined,
                  flexDirection: 'column',
                  alignItems: 'stretch',
                  // A nested submenu (chain) must escape this panel too; with
                  // none open the panel clips its own selected-row corners.
                  overflow: menuCtx.path().length > 0
                    ? 'visible'
                    : 'hidden',
                }}
              >
                <SubmenuScope.Provider value={token}>{props.submenu?.()}</SubmenuScope.Provider>
              </View>
            </If>
          )
        : null}
    </View>
  )
}

/** The Expressive vertical menu's non-interactive section label. */
export interface MenuSectionLabelProps {
  label: string
  /** Optional supporting text under the section label. */
  supportingText?: string
  testID?: string
  class?: string
  style?: any
}

/**
 * A section label row (Expressive anatomy elements 8/9). It is not a menu
 * item: no role, press, focus or Tab stop; the Text itself is the tree.
 */
export function MenuSectionLabel(props: MenuSectionLabelProps) {
  const menus = useCompTokens<MenusTokenContract>(MENUS_TOKEN_NAME, MENUS_TOKENS)
  const menuCtx = MenuContext()
  const set = menus[menuCtx.color()]
  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          paddingLeft: menus.leadingSpace(),
          paddingRight: menus.trailingSpace(),
          paddingTop: 8,
          paddingBottom: 4,
          flexDirection: 'column',
          rowGap: 2,
        },
        props.style,
      ]}
    >
      <Text
        style={[
          menus.labelText.type(),
          {
            color: set.sectionLabelText(),
            numberOfLines: 1,
          },
        ]}
      >
        {props.label}
      </Text>
      {props.supportingText != null
        ? (
            <Text
              style={[
                menus.supportingText.type(),
                {
                  color: set.item.supportingText(),
                  numberOfLines: 1,
                },
              ]}
            >
              {props.supportingText}
            </Text>
          )
        : null}
    </View>
  )
}

/** The Expressive vertical menu's group gap (non-focusable, 2dp default). */
export interface MenuGapProps {
  testID?: string
  class?: string
  style?: any
}

export function MenuGap(props: MenuGapProps) {
  const menus = useCompTokens<MenusTokenContract>(MENUS_TOKEN_NAME, MENUS_TOKENS)
  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          height: menus.gap(),
        },
        props.style,
      ]}
    />
  )
}

export function MenuDivider(props: MenuDividerProps) {
  const md = useMaterialTheme()
  return (
    <View
      class={props.class}
      style={[
        {
          // Measurements only: thickness stays the standalone divider's.
          // Color is the baseline menu row (surface-variant), which the
          // standalone divider's outline-variant would paint darker. The
          // deprecated `md.comp.menu.divider.color` row is NOT published
          // (token-naming.spec.tsx pins it absent), so the value reads the sys
          // row — still themeable, through the sys layer.
          paddingTop: DIVIDER_PADDING_V,
          paddingBottom: DIVIDER_PADDING_V,
          paddingLeft: DIVIDER_INSET_H,
          paddingRight: DIVIDER_INSET_H,
        },
        props.style,
      ]}
    >
      <Divider
        testID={props.testID}
        onLayout={props.onLayout}
        style={{
          backgroundColor: md.sys.color.surfaceVariant(),
        }}
      />
    </View>
  )
}

/* ═══════════════════════════════════════════════════════════════════════
 * Exposed-dropdown and autocomplete fields
 * ═══════════════════════════════════════════════════════════════════════
 *
 * Three field-like triggers over the same anchored Menu:
 *
 * - ExposedDropdown: a READ-ONLY text field showing the current value and
 *   the expand-more trailing icon; pressing it (or focusing its input)
 *   opens the options menu. Hub guidelines Configurations: "A baseline
 *   menu appears when a person interacts with … Text field"; androidx
 *   ExposedDropdownMenuBox is the same field+popup pair.
 * - AutocompleteField: an editable text field whose typing NARROWS the
 *   option list ("A menu can include a text field to filter options…
 *   also known as autocomplete", hub guidelines Filtering). Selecting an
 *   option reports it and closes the menu.
 * - MultiAutocompleteField: the multi-select form ("Multi-select menus
 *   can have many selected items. They stay open until the person
 *   dismisses the menu", hub guidelines Selecting; the selected values
 *   render as input chips with the Chip component's remove affordance).
 *
 * The menu panel reuses Menu/MenuItem, so Escape, the outside-press
 * catcher, selection fills and the disabled rows are the same code path.
 * The editor reports the keyboard boundary: TextField does not forward
 * arrow/Enter keys, so the field's filtering is driven by Input.onChange
 * only; Up/Down/Enter inside the option list remain the framework's focus
 * machinery — the tests record that boundary instead of faking a key path.
 */

/**
 * The autocomplete filter: case-insensitive substring, whole list when
 * the query is blank. Pure — pinned by tests/components/menu/menu-pins.test.tsx.
 */
export function filterMenuOptions(options: readonly string[], query: string): string[] {
  const q = query.trim().toLowerCase()
  if (q === '')
    return options.slice()
  return options.filter(option => option.toLowerCase().includes(q))
}

export interface ExposedDropdownProps {
  /** The field's floating label. */
  label: string
  /** The committed value shown in the read-only field. */
  value: string
  /** The options the menu lists. */
  options: readonly string[]
  /** Called with the chosen option. */
  onChange: (value: string) => void
  disabled?: boolean
  testID?: string
  /** The menu panel's testID (default `${testID}-menu`). */
  menuTestID?: string
  class?: string
  style?: any
}

/** The exposed dropdown: a read-only field + a value menu. */
export function ExposedDropdown(props: ExposedDropdownProps) {
  const open = signal(false)
  const anchorWidth = signal(0)
  /** The wrapper view: the options menu's overlay anchor. */
  let host: ViewRef | undefined
  const options = () => props.options
  return (
    <View
      ref={node => (host = node)}
      onLayout={({ bounds }) => anchorWidth.set(bounds.size.width)}
      class={`relative self-stretch ${props.class ?? ''}`}
      style={props.style}
    >
      {/* The trigger is the text-field family's OWN read-only field: the
          framework Input's `readonly` channel (website/docs/forms-and-keyboard.md
          line 183: "The user can select and copy the text but not change it")
          keeps the input focusable and selectable while rejecting typing and
          paste, and `TextField readOnly` is that channel with the outlined
          chrome, the label notch, the disabled rows and the a11y "read-only"
          hint already wired to `comp.outlinedTextField.*`. It is NOT simulated
          with a no-op onChange — the native text buffer would keep typed
          characters when the controlled value does not change. */}
      <View
        role="combobox"
        accessibilityLabel={props.label}
        // A combobox reports whether its list is showing (ARIA requires
        // aria-expanded on the role; nsh maps accessibilityState.expanded).
        accessibilityState={{
          expanded: open(),
        }}
        disabled={props.disabled}
        onPress={() => {
          if (!props.disabled)
            open.set(true)
        }}
      >
        <TextField
          label={props.label}
          value={props.value}
          readOnly
          disabled={props.disabled}
          trailingIcon="expand-more"
          onFocusChange={(focused) => {
            if (focused && !props.disabled)
              open.set(true)
          }}
          testID={props.testID}
        />
      </View>
      <Menu
        anchor={host}
        open={open()}
        onDismiss={() => open.set(false)}
        style={fieldMenuWidth(anchorWidth()) == null
          ? undefined
          : {
              width: fieldMenuWidth(anchorWidth()),
            }}
        testID={props.menuTestID ?? (props.testID
          ? `${props.testID}-menu`
          : undefined)}
      >
        <Each of={options()} key={option => option}>
          {(option, index) => (
            <MenuItem
              label={option()}
              selected={option() === props.value}
              testID={props.testID != null
                ? `${props.testID}-opt-${index()}`
                : undefined}
              onPress={() => {
                props.onChange(option())
                open.set(false)
              }}
            />
          )}
        </Each>
      </Menu>
    </View>
  )
}

export interface AutocompleteFieldProps {
  /** The field's floating label. */
  label: string
  /** The field's text — also the filter query (controlled). */
  value: string
  /**
   * The committed choice, if the caller tracks one: that option is the menu's
   * checked radio row (menus/guidelines.md §"Single- and multi-select menus":
   * "Single-select menus can have one item selected at a time"). The field's
   * text is only the query — typing an option's exact name does not commit it
   * (an autocomplete searches; it does not select) — so the selection comes
   * from the caller. Omitted or not in `options`: every row is an unchecked
   * radio.
   */
  selected?: string
  /** Called with the next text on every edit. */
  onChange: (next: string) => void
  /** The full option list; the menu narrows it with `filterMenuOptions`. */
  options: readonly string[]
  /** Called with the chosen option (defaults to `onChange`). */
  onSelect?: (option: string) => void
  /** Placeholder while the field is empty. */
  placeholder?: string
  disabled?: boolean
  testID?: string
  /** The menu panel's testID (default `${testID}-menu`). */
  menuTestID?: string
  class?: string
  style?: any
}

/** The editable exposed dropdown: typing filters the menu (autocomplete). */
export function AutocompleteField(props: AutocompleteFieldProps) {
  const open = signal(false)
  const anchorWidth = signal(0)
  /** The wrapper view: the options menu's overlay anchor. */
  let host: ViewRef | undefined
  const filtered = () => filterMenuOptions(props.options, props.value)
  return (
    <View
      ref={node => (host = node)}
      onLayout={({ bounds }) => anchorWidth.set(bounds.size.width)}
      class={`relative self-stretch ${props.class ?? ''}`}
      style={props.style}
    >
      <View
        role="combobox"
        accessibilityLabel={props.label}
        accessibilityState={{
          expanded: open(),
        }}
        testID={props.testID}
        onPress={() => {
          if (!props.disabled)
            open.set(true)
        }}
      >
        <TextField
          label={props.label}
          placeholder={props.placeholder}
          value={props.value}
          trailingIcon="expand-more"
          disabled={props.disabled}
          onChange={({ value: next }) => {
            props.onChange(next)
            if (!props.disabled)
              open.set(true)
          }}
          onFocusChange={(focused) => {
            if (focused && !props.disabled)
              open.set(true)
          }}
          testID={props.testID != null
            ? `${props.testID}-field`
            : undefined}
        />
      </View>
      <Menu
        anchor={host}
        open={open()}
        onDismiss={() => open.set(false)}
        // The editable field keeps the focus while it filters (MenuProps
        // `focusOnOpen`): typing continues as the list narrows.
        focusOnOpen={false}
        style={fieldMenuWidth(anchorWidth()) == null
          ? undefined
          : {
              width: fieldMenuWidth(anchorWidth()),
            }}
        testID={props.menuTestID ?? (props.testID
          ? `${props.testID}-menu`
          : undefined)}
      >
        <Each of={filtered()} key={option => option}>
          {(option, index) => (
            <MenuItem
              label={option()}
              // The caller's committed value is the one checked radio of the
              // single-select menu; the query alone commits nothing.
              selected={option() === props.selected}
              testID={props.testID != null
                ? `${props.testID}-opt-${index()}`
                : undefined}
              onPress={() => {
                if (props.onSelect)
                  props.onSelect(option())
                else props.onChange(option())
                open.set(false)
              }}
            />
          )}
        </Each>
      </Menu>
    </View>
  )
}

export interface MultiAutocompleteFieldProps {
  /** The field's floating label. */
  label: string
  /** The selected values (rendered as removable input chips). */
  values: readonly string[]
  /** Called with the next selection after a toggle or a chip removal. */
  onChange: (next: string[]) => void
  /** The full option list; the menu narrows it by the typed query. */
  options: readonly string[]
  disabled?: boolean
  testID?: string
  /** The menu panel's testID (default `${testID}-menu`). */
  menuTestID?: string
  class?: string
  style?: any
}

/**
 * The multi-select autocomplete: chips for the selection, a filter field,
 * and a menu that toggles entries and stays open (hub guidelines
 * Selecting — multi-select).
 */
export function MultiAutocompleteField(props: MultiAutocompleteFieldProps) {
  const open = signal(false)
  const query = signal('')
  const anchorWidth = signal(0)
  /** The wrapper view: the options menu's overlay anchor. */
  let host: ViewRef | undefined
  const filtered = () => filterMenuOptions(props.options, query())
  const toggle = (option: string) => {
    const current = props.values
    props.onChange(
      current.includes(option)
        ? current.filter(value => value !== option)
        : [...current, option],
    )
  }
  return (
    <View
      ref={node => (host = node)}
      onLayout={({ bounds }) => anchorWidth.set(bounds.size.width)}
      class={`relative self-stretch ${props.class ?? ''}`}
      style={props.style}
    >
      {props.values.length > 0
        ? (
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                columnGap: 8,
                rowGap: 8,
                marginBottom: 8,
              }}
            >
              <Each of={props.values} key={value => value}>
                {(value, index) => (
                  <Chip
                    variant="input"
                    selected
                    label={value()}
                    onDelete={() => toggle(value())}
                    disabled={props.disabled}
                    testID={props.testID != null
                      ? `${props.testID}-chip-${index()}`
                      : undefined}
                  />
                )}
              </Each>
            </View>
          )
        : null}
      <View
        role="combobox"
        accessibilityLabel={props.label}
        accessibilityState={{
          expanded: open(),
        }}
        testID={props.testID}
        onPress={() => {
          if (!props.disabled)
            open.set(true)
        }}
      >
        <TextField
          label={props.label}
          value={query()}
          trailingIcon="expand-more"
          disabled={props.disabled}
          onChange={({ value: next }) => {
            query.set(next)
            if (!props.disabled)
              open.set(true)
          }}
          onFocusChange={(focused) => {
            if (focused && !props.disabled)
              open.set(true)
          }}
          testID={props.testID != null
            ? `${props.testID}-field`
            : undefined}
        />
      </View>
      <Menu
        anchor={host}
        open={open()}
        onDismiss={() => open.set(false)}
        // The editable field keeps the focus while it filters (MenuProps
        // `focusOnOpen`): typing continues as the list narrows.
        focusOnOpen={false}
        style={fieldMenuWidth(anchorWidth()) == null
          ? undefined
          : {
              width: fieldMenuWidth(anchorWidth()),
            }}
        testID={props.menuTestID ?? (props.testID
          ? `${props.testID}-menu`
          : undefined)}
      >
        <Each of={filtered()} key={option => option}>
          {(option, index) => (
            <MenuItem
              label={option()}
              selected={props.values.includes(option())}
              // A multi-select menu: each row is a checkbox, not a radio
              // (menus/guidelines.md §"Single- and multi-select menus").
              selectMode="multiple"
              testID={props.testID != null
                ? `${props.testID}-opt-${index()}`
                : undefined}
              onPress={() => toggle(option())}
            />
          )}
        </Each>
      </Menu>
    </View>
  )
}
