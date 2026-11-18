/**
 * MD3 menu: the anchored dropdown panel (`Menu`), its row (`MenuItem`) and the
 * anatomy's divider entry (`MenuDivider`).
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Menu.kt
 * - .agents/skills/material-3/references/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/MenuTokens.kt
 *
 * NOTE: the pinned hub deprecates the nested `list-item.*`, `divider.*` and
 * `cascading-menu-indicator.*` rows in favour of the standalone components, so
 * the row colors/state layers come from the List family and the rule from
 * Divider.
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

export type MenuAlign = 'top' | 'bottom'

export type MenuVariant = 'baseline' | 'expressive'

export type MenuColor = 'standard' | 'vibrant'

/** An item icon slot: a name from ./icon (sized and coloured by the item) or a caller element. */
export type MenuIcon = IconSource | JSX.Element

export interface MenuProps {
  open: boolean
  /** `"baseline"` (default) or the Expressive vertical menu. */
  variant?: MenuVariant
  /** The Expressive vertical menu's color style (default standard). */
  color?: MenuColor
  /**
   * Called when the area around the menu is tapped or Escape is pressed. Where focus
   * goes afterwards is the caller's decision; the surface never moves it back.
   */
  onDismiss?: () => void
  /** The trigger's edge the panel hangs from (default `"bottom"` = below). */
  align?: MenuAlign
  /** The gap between the trigger's edge and the panel, in points (default 8). */
  gap?: number
  /** The panel container's role: `"menu"` (default) or `"group"` for a custom panel. */
  panelRole?: 'menu' | 'group'
  /** The panel's accessible name (the `role="menu"` container's label). */
  panelLabel?: string
  /**
   * The trigger view the panel hangs from. Given, the panel shows through the native
   * `<Overlay>`; omitted, it stays absolutely positioned against the caller's `relative`
   * parent.
   */
  anchor?: ViewRef
  /** The `MenuItem`s (and optional `MenuDivider`s). */
  children?: JSX.Element
  testID?: string
  /** Extra classes for the panel, merged after the component's own. */
  class?: string
  /** Style passthrough for the panel. */
  style?: any
  /** Scrolls the entries once they no longer fit (cap: `maxHeight` or `menuMaxHeight`). */
  scrollable?: boolean
  /** Overrides the scrollable height cap, in points (default `menuMaxHeight(windowHeight)`). */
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
  /** Optional leading icon (24dp): a name (coloured per state) or an element. */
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

/** The measurements no hub token row publishes (androidx's width pair, padding, row/icon sizes, gaps). */
const CONTAINER_MIN_WIDTH = 112
const CONTAINER_MAX_WIDTH = 280
/**
 * specs.md Menu focus indicator: 3dp, secondary, inner offset -3dp. The pinned
 * `md.sys.state.focusIndicator` rows are null, so the ring falls back to these.
 */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = -3

/** A field-anchored menu takes the field's width, clamped to 112–280dp; `0` = content-sized. */
function fieldMenuWidth(anchorWidth: number): number | undefined {
  if (!(anchorWidth > 0))
    return undefined
  return Math.min(CONTAINER_MAX_WIDTH, Math.max(CONTAINER_MIN_WIDTH, anchorWidth))
}
/** androidx `DropdownMenuVerticalPadding`. */
const CONTAINER_PADDING_V = 8
/** The default trigger-to-panel gap (8dp). */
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
const ITEM_GAP = 12
/** The divider's measurement padding and its inset to the item content edges. */
const DIVIDER_PADDING_V = 8
const DIVIDER_INSET_H = 12
/** The submenu glyph: the house 24-grid directional arrow. */
const SUBMENU_ICON: IconName = 'arrow-forward'
/** androidx `MenuVerticalMargin` (the scroll cap's per-edge inset). */
const MENU_VERTICAL_MARGIN = 48

const IS_ANDROID = platform.os === 'android'

/**
 * The androidx-derived scroll cap: the window minus two `MenuVerticalMargin`s. nsh has
 * no window-bounds API, so the whole window is the safe upper bound.
 */
export function menuMaxHeight(windowHeight: number): number {
  return Math.max(0, windowHeight - 2 * MENU_VERTICAL_MARGIN)
}

/** The submenu context: the open CHAIN from the root item to the deepest submenu. */
interface MenuContextValue {
  /** The open tokens, root first; [] = no submenu open. */
  path: () => readonly unknown[]
  variant: () => MenuVariant
  color: () => MenuColor
  /** The row holding the keyboard focus (null = none), addressed by identity. */
  active: () => MenuFocusRow | null
  /** The group's one Tab stop: the focused row, else the root panel's first enabled row. */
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
  /** Opens `token` below `parent` (null = a root item), keeping the ancestors on the path. */
  openAt: (token: unknown, parent: unknown | null) => void
  /** Closes every submenu ([]). */
  closeAll: () => void
  /** Closes the panel `token` and every panel below it. */
  closeFrom: (token: unknown) => void
  /** Registers one row in body (= tree) order; returns the row's unregister. */
  registerRow: (row: MenuFocusRow) => () => void
}

/** A row's handle for the surface's focus model: its native view plus its identity. */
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
   * Latches this row as the keyboard focus: the web player only emits `onFocus` for
   * `:focus-visible` or an in-flight `focus()`, and the open pass moves a11y focus.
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
 * The token of the submenu panel a MenuItem sits in (null at the root panel).
 */
const SubmenuScope = context<unknown | null>(null)

/** The interaction state a row resolves its content rows for. */
export type MenuItemInteraction = 'rest' | 'hover' | 'focus' | 'pressed'

/**
 * The colors of a menu item for one state, read from the List family's live
 * `comp.list.listItem.*` tree (the hub deprecates the nested menu rows).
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
  /** The selection fill; null = transparent. STATIC: also the hover/focus blend base. */
  container: string | null
  /** The interaction's state-layer color. STATIC: the ported ink reads it. */
  stateLayer: string
  /** The native ripple / ported ink color: the PRESSED row's layer at its own opacity. */
  ripple: string
  /** The flat hover background (the layer over the rest fill). */
  hoverBackground: string
  /** The flat focus background (the layer over the rest fill). */
  focusBackground: string
} {
  const I = tokens.listItem
  const selected = state.selected ?? false
  const interaction = state.interaction ?? 'rest'
  // The rest fill: the selected row's own container row, else transparent (the
  // standalone list's surface fill would cover the menu panel).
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
    // A disabled SELECTED row keeps its selection fill, dimmed: androidx's containerColor
    // ignores `enabled` (ListItemDefaults.kt), and the list's selected.disabled row
    // carries the 0.38 projection.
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
    // The selected row reuses its selected content color for the trailing text (the set
    // publishes no selected trailing-text row).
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
  // The selected row's state layer is its own content color: the set's selected
  // state-layer rows are on-tertiary-container (standard) / on-tertiary (vibrant).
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
  // The disabled projection: the set's disabled.* rows, at the 0.38 disabled opacity.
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
 * The hub's `focus.indicator.*` ring as an nsh OUTLINE; the pinned sys rows are null, so it
 * falls back to specs.md's 3dp / -3dp. `focusVisibleStyle` only: the hub names it the
 * KEYBOARD focus indicator, and the engine shows `focus-visible` for a keyboard-moved focus.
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

/** Renders an icon slot: a name becomes a sized, coloured Icon; an element passes through. */
function renderIconSlot(spec: MenuIcon | undefined, size: number, color: string): JSX.Element | null {
  if (spec === undefined)
    return null
  return isIconSource(spec)
    ? <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
    : spec
}

/** The panel's enter: fades in while growing from 90% about the anchor-touching edge. */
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
  // The panel mounts when opened and stays mounted until its exit animation finishes.
  const mounted = signal(false)
  effect(() => {
    if (props.open)
      mounted.set(true)
  })

  // Escape closes while open. The anchored mode does not bind here: the panel's Overlay
  // takes Escape and the Android back button through `onCancel`, routed to the TOP
  // overlay first. `when: "always"` because the default would drop Escape while a
  // surface under the menu holds the focus.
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

/** The menu's own props plus the unmount report; `{...props}` keeps every prop a getter. */
type MenuSurfaceProps = MenuProps & { onExited: () => void }

/** The menu surface: the outside-press catcher plus the panel, mounted fresh per open. */
function MenuSurface(props: MenuSurfaceProps) {
  const tokens = useCompTokens<MenuTokenContract>(MENU_TOKEN_NAME, MENU_TOKENS)
  const menus = useCompTokens<MenusTokenContract>(MENUS_TOKEN_NAME, MENUS_TOKENS)
  const md = useMaterialTheme()
  const variant = () => props.variant ?? 'baseline'
  const color = () => props.color ?? 'standard'
  const expressive = () => variant() === 'expressive'
  // Scale about the edge that touches the anchor; the core may flip the asked-for side,
  // so the origin follows the PLACED side.
  const origin = () => (props.align === 'top'
    ? 'bottom'
    : 'top')
  const panel = createMotion({
    enter: panelEnter(enterOverlayFrom(md)),
  })
  // The placement the core actually used (overlay mode only; null until the
  // first placement).
  const placed = signal<'top' | 'bottom' | 'left' | 'right' | null>(null)
  // The open cascading submenu (at most one). The panel drops its clipping while one is
  // open, or the side panel would be cut off at the parent's edge.
  const submenuPath = signal<readonly unknown[]>([])
  const rowsVersion = signal(0)
  const focusWithin = signal(false)
  /** The row holding the keyboard focus, by identity. */
  const activeRow = signal<MenuFocusRow | null>(null)
  /** A panel whose first row should take the focus as soon as it has rows. */
  const pendingPanel = signal<{ panel: unknown | null } | null>(null)
  /** The panel's rows in tree order (row bodies run in tree order). */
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
    // Accessibility focus lands on the DOM node without the keyboard `onFocus` the web
    // player requires (`:focus-visible` / `_focusCall`); latch so the keymap installs.
    row.noteFocus()
    if (platform.os === 'web') {
      // Web's `focus()` only moves a view that is already a tab stop, and the stop
      // flips on the next commit.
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
        // A row that leaves takes the focus latch with it.
        if (activeRow() === row)
          activeRow.set(null)
        rowsVersion.update(n => n + 1)
      }
    },
  }

  // The first ENABLED row takes the focus on open: a disabled row keeps its menuitem
  // role but is not a keyboard stop. Once per open — later registrations must not yank
  // the focus back.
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

  // The queued panel focus: a submenu's rows register when its panel mounts, so the
  // request waits for them; a request for a panel no longer on the open path is stale.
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

  // The menu's keyboard model: the arrows move WITHIN the focused panel, Right opens
  // the focused row's submenu and moves into it, Left closes it back. Bound only while
  // a row holds the menu focus; `notEditing` keeps a filtering field's keys.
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
      // Enter/Space select the focused row. Bound here, not only via the platform's
      // press-on-Enter path: a menuitem that received accessibility focus never gets it.
      enter: () => activeRow()?.activate(),
      space: () => activeRow()?.activate(),
      escape: () => {
        Keyboard.dismiss()
        props.onDismiss?.()
      },
    }
    // Type-ahead: within the focused panel, re-pressing a letter cycles its matches.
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

  // Exit bookkeeping: `exiting` marks an exit in flight (a re-open reverses from the
  // held progress); `seq` invalidates stale exits — only the LATEST may report the unmount.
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

  // The outside-press dismissal, keyboard first: the panel, the field or nothing may
  // hold focus when the press or Escape lands.
  const dismiss = () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }

  // The panel: the container rows, 112–280 wide, 8dp vertical content padding. A
  // scrolling menu caps its height and puts the entries in a real Scroll.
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
            // container.elevation (level 2) re-tinted from container.shadow-color.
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

  // The anchored mode: the panel joins the root view above every sibling subtree,
  // flipped to the side with room. Touch screens get the anchor-exempting outside
  // catcher; desktops use `onPressOutside`. Gated on `open`, not the mount window: a
  // catcher riding the exit would swallow the trigger's next press.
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
          // Escape and the Android back button, topmost overlay first.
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

  // The in-place mode: the outside-press catcher is an invisible press host 64pt beyond
  // the anchor. nsh orders `zIndex` among SIBLINGS only, so the caller's `relative`
  // parent needs a zIndex when the panel must float above later content.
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
  const md = useMaterialTheme()
  const ripple = createRipple()
  const tokens = useCompTokens<MenuTokenContract>(MENU_TOKEN_NAME, MENU_TOKENS)
  const menus = useCompTokens<MenusTokenContract>(MENUS_TOKEN_NAME, MENUS_TOKENS)
  const listTokens = useCompTokens<ListTokenContract>('list', LIST_TOKENS)
  const menuCtx = MenuContext()
  const expressive = () => menuCtx.variant() === 'expressive'
  const parentToken = SubmenuScope()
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
  // This row's submenu identity on the menu-wide open path (one CHAIN of submenus).
  const token = {}
  const submenuOpen = () => menuCtx.path().includes(token)
  /** This row's view, for the surface's focus model; unregistered with the row. */
  let rowNode: ViewRef | undefined
  // Latched in the body: reading `submenu` from an event handler would build it
  // outside the render pass, where no theme is in reach.
  const hasSubmenu = props.submenu != null
  // Filled in once `row` exists; the focus pass calls them after this render.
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
      // The submenu's rows mount with its panel; the surface focuses the first of them.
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

  /** Hover moves the chain's focus: a submenu row opens its panel, every other row closes it. */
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
        // The focus state only: opening the submenu here would cascade it on the open
        // pass's own focus placement.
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
          // The PRESSED row's state-layer color at its own opacity.
          color: colors().ripple,
          foreground: true,
        },
      }}
      class={props.class}
      style={[
        {
          position: 'relative',
          // The nested menu list-item row is deprecated, and the standalone list's
          // 56dp one-line height would redesign the baseline menu.
          minHeight: itemHeight(),
          flexDirection: 'row',
          alignItems: 'center',
          columnGap: rowGap(),
          paddingLeft: rowPadding(),
          paddingRight: rowPadding(),
          backgroundColor: colors().container ?? undefined,
          // Expressive selection shape morph: selected rows take the medium corner.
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
          // The row clips its ink; while ITS submenu is open it must not clip the panel.
          overflow: submenuOpen()
            ? 'visible'
            : 'hidden',
        },
        props.style,
      ]}
      // The hover/focus layers are the hub's per-state rows composited over the rest fill.
      hoverStyle={{
        backgroundColor: colors().hoverBackground,
      }}
      // The focus state layer follows the keyboard focus (`focus:`); the ring is its
      // keyboard cue (`focus-visible:`), so a row the open pass focuses after a press
      // or a tap shows the layer and no ring.
      focusStyle={{
        backgroundColor: colors().focusBackground,
      }}
      focusVisibleStyle={menuFocusIndicator(tokens)}
    >
      {/* The pressed ink (non-Android), clipped by this row's frame; color =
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
              // specs.md baseline list-item label-text is label-large; the standalone
              // list row is body-large and would paint 16/400.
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
      {/* The selected row's trailing check; an explicit `trailingIcon` renders
          after it. */}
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
      {/* The submenu indicator: a trailing chevron on a row whose `submenu`
          slot is set; a disabled row draws it in the disabled content color. */}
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
      {/* The submenu surface, at the row's trailing edge, so it opens next to
          the parent item without overlapping it. It paints above the parent
          panel (z 30) and follows the same surface tokens. */}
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
                  // A nested submenu (chain) must escape this panel too.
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

/** A section label row (Expressive anatomy elements 8/9): no role, press, focus or Tab stop. */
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
          // Measurements only: thickness stays the standalone divider's. Color is the
          // baseline menu row (surface-variant), which the standalone divider's
          // outline-variant would paint darker; the deprecated row is not published.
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

/* ── Exposed-dropdown and autocomplete fields ─────────────────────────── */

/** The autocomplete filter: case-insensitive substring, whole list when the query is blank. */
export function filterMenuOptions(options: readonly string[], query: string): string[] {
  const q = query.trim().toLowerCase()
  if (q === '')
    return options.slice()
  return options.filter(option => option.toLowerCase().includes(q))
}

export interface ExposedDropdownProps {
  label: string
  /** The committed value shown in the read-only field. */
  value: string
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
      {/* The trigger is the text-field family's own read-only field: the framework
      Input's `readonly` channel keeps it focusable and selectable while rejecting
      typing and paste. It is NOT simulated with a no-op onChange — the native text
      buffer would keep typed characters when the controlled value does not change. */}
      <View
        role="combobox"
        accessibilityLabel={props.label}
        // A combobox reports whether its list is showing (ARIA requires aria-expanded).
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
   * The committed choice, if the caller tracks one: that option is the menu's checked
   * radio row. The field's text is only the query.
   */
  selected?: string
  /** Called with the next text on every edit. */
  onChange: (next: string) => void
  /** The full option list; the menu narrows it with `filterMenuOptions`. */
  options: readonly string[]
  /** Called with the chosen option (defaults to `onChange`). */
  onSelect?: (option: string) => void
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
        // The editable field keeps the focus while it filters (`focusOnOpen`).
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
              // The caller's committed value is the one checked radio; the query commits nothing.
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

/** The multi-select autocomplete: chips for the selection, a filter field, and a menu. */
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
        // The editable field keeps the focus while it filters (`focusOnOpen`).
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
              // A multi-select menu: each row is a checkbox, not a radio.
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
