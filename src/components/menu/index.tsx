/**
 * MD3 menu for nsh, rebuilt on the token-data architecture (L1 component
 * tokens ./tokens.ts + ./tokens.json → L2 ../../foundation/theme.ts → this
 * renderer; ../button/index.tsx is the reference layering, ../navigation-drawer/index.tsx
 * is the overlay/motion reference). `Menu` is the anchored dropdown
 * panel, `MenuItem` its row and `MenuDivider` the anatomy's divider entry.
 * Sources: the hub docs/components/menus/* — the BASELINE set md.comp.menu
 * applied (surface-container container @ level 2, extra-small corners, 48dp
 * full-bleed rows — verified against androidx MenuTokens v0_210, which
 * agrees on every current applied core row) + the Expressive vertical-menu
 * sets (md.comp.menus standard/vibrant, 213 rows) transcribed-not-applied in
 * the JSON. The baseline set's nested list-item.*, divider.* and
 * cascading-menu-indicator.* rows are deprecated by the pinned hub and are
 * DELETED here: the row content/state/icon colors come from the standalone
 * List family (`comp.list.listItem.*`), and MenuDivider renders the standalone
 * Divider component (`comp.divider.*`). ./tokens.ts still owns the current
 * baseline container/focus rows and the house trailing-text projection;
 * ./tokens.json keeps the provenance, androidx deltas, the Menu-owned
 * measurements (48dp row height, 24dp icons, widths, paddings, anchors,
 * motion) and the transcribed-not-applied rows.
 *
 * ── Anatomy (hub baseline specs + measurements) ────────────────────────
 * A panel (`container.*` — surface-container, extra-small 4dp corners, level-2
 * elevation shadow re-tinted from `container.shadowColor`, 112dp min / 280dp
 * max width and 8dp vertical content padding — the widths/padding are
 * measurements, ./tokens.json) holding 48dp item rows (the baseline
 * measurement): the label and both icon slots read the standalone list's
 * `comp.list.listItem.*` rows (body-large label after the redirect), the
 * optional leading icon is sized at the Menu's 24dp measurement, the trailing
 * slots use the same 24dp measurement + the house `comp.menu.trailingText.*`
 * projection, and the selected row draws the trailing check over the list's
 * secondary-container selected fill. A MenuDivider (standalone Divider,
 * comp.divider.color/thickness; 8dp vertical padding and 12dp inset are
 * measurements) groups entries.
 *
 * ── Interaction rows (standalone list rows) ────────────────────────────
 * A row tracks hover/focus/pressed and resolves THAT state's standalone list
 * content + state-layer rows (`listItem.<state>.*` and
 * `listItem.selected.<state>.*`), so an override of one state reaches the
 * exact Text/Icon/layer it paints. The disabled row dims per CHANNEL
 * (label/leading icon/trailing icon each own a color+opacity pair), never the
 * whole frame.
 *
 * ── Expressive family + field forms ────────────────────────────────────
 * The Expressive `md.comp.menus` family is a different component shape and is
 * transcribed-not-applied (./tokens.json §menus). The exposed-dropdown /
 * autocomplete fields this family renders are TEXT FIELDS: they read the
 * text-field family's own `comp.outlinedTextField.*` rows (no menu
 * field rows exist, so none are invented).
 *
 * ── Anchoring (legacy API kept; engine limits recorded) ────────────────
 * The caller anchors the panel by wrapping its trigger in a relative view:
 *
 *   <View class="relative">
 *     <Button label="Options" onPress={() => open.set(true)} />
 *     <Menu open={open()} onDismiss={() => open.set(false)}>
 *       <MenuItem label="Edit" icon="edit" onPress={…} />
 *       <MenuItem label="Delete" icon="delete" onPress={…} />
 *     </Menu>
 *   </View>
 *
 * `align` names the anchor edge the panel hangs from: "bottom" (default)
 * hangs BELOW the trigger, "top" ABOVE it, each at the 8dp anchorGap.
 * Androidx positions through a platform popup window (edge-aware,
 * clamps into the window); nsh has no anchor-measurement layer —
 * ./tokens.json notExposed.repositioning records the limit honestly. The
 * panel mounts while `open` and stays mounted through its exit motion
 * (the same exit bookkeeping as navigation-drawer.tsx), so every close animates and a re-open
 * interrupts the exit and replays the entrance.
 *
 * ── Dismissal (hub a11y: "Tapping Escape or outside of the menu") ──────
 * While open, an invisible catcher (64pt beyond the anchor on every side)
 * swallows the taps that miss the menu and calls `onDismiss`; the panel
 * is a later sibling, so it draws — and takes presses — above the catcher
 * (taps further out reach the page: notExposed.outsidePress — absolute
 * positioning cannot reach a window-wide catcher). Escape dismisses
 * through a `when:"always"` keymap binding scoped to `open` (the default
 * drops Escape while a focused input holds the keyboard; nsh runs only
 * the newest binding, so stacked overlays close topmost first). Every
 * dismissal path — catcher, Escape, item press — runs Keyboard.dismiss()
 * first, so the software keyboard never lingers over a closed menu. Item
 * presses call the item's handler; the caller owns `open` (the legacy
 * contract). There is NO scrim: none exists in any hub set and androidx
 * draws none.
 *
 * ── Single press-feedback strategy (engine-verified, ./ripple header) ──
 * EACH ITEM is its own press host: Android draws the native
 * `android.ripple` (the pressed state row's color at its own opacity), every
 * other platform renders the ported ./ripple ink, clipped by the row's
 * own frame and the panel's rounded overflow-hidden corners. Hover/focus
 * are flat state layers on the row itself — state-layer OVERLAY CHILDREN
 * are banned (CONVENTIONS L3); the legacy build's overlay child
 * (audit FIX-1b) is gone. The panel and the catcher draw no ripple
 * (dismiss tappers, the Dialog scrim pattern).
 *
 * ── Focus indicator (md.comp.menu.focus.indicator.*) ───────────────────
 * `menuFocusIndicator(...)` wires the hub's focus-indicator rows into the
 * row's `focusStyle` through nsh's native outline channel. Both numeric rows
 * (`thickness`, `outline.offset`) are addressable `null`s in the pinned
 * snapshots, so the default draws NO ring (the focus state layer is the cue —
 * the switch/segmented-button ruling); a theme that assigns them gets a real
 * ring, which is what the override fixture proves.
 *
 * ── A11y (hub menus/accessibility.md) ──────────────────────────────────
 * The panel carries role "menu"; items role "menuitem" with
 * accessibilityLabel = label ("the accessibility label should be the same
 * as the menu item text") and accessibilityState {disabled, selected}.
 * Disabled rows keep focusable but take no presses ("Disabled menu items
 * can receive focus but aren't selectable"). Icons are decorative (the
 * Icon draws; no label). Initial focus / arrow-key navigation are the
 * framework's focus machinery (dialog precedent, JSON notExposed).
 *
 * ── Motion ─────────────────────────────────────────────────────────────
 * Neither source tokenizes the baseline menu's transition: the enter
 * fades in while growing from 90% out of the anchor-touching edge
 * (transformOrigin: top for a below-dropdown, bottom for an above one)
 * on ENTER_OVERLAY (emphasized decelerate, 400ms); the exit is the
 * reverse on EXIT_OVERLAY (emphasized accelerate, 200ms) and only then
 * unmounts. The surface lives in MenuSurface, mounted fresh per open, so
 * the entrance replays every time (createMotion plays `enter` at
 * creation). Documented approximations, JSON motion.
 *
 * Compatibility: the public API is a backward-compatible superset of the
 * pre-rebuild one (Menu open/onDismiss/align/children/testID/class/style;
 * MenuItem label/icon/onPress/disabled/selected/testID/class/style) —
 * split-button.tsx and playground/fixtures/library.tsx keep
 * compiling; testIDs unchanged. Additions: MenuDivider,
 * MenuItem.trailingIcon/trailingText, icon slots widened to name|element,
 * and the menuItemColors() state resolver (the panel/divider leaves are read
 * directly at their consumers). menuItemColors() itself now takes an
 * `interaction` and splits the icon answer into leadingIcon/trailingIcon (the
 * hub's two icon-slot row groups) — the fixture and tests are the only
 * callers.
 * Reactivity: component bodies run once per mount — every reactive read
 * (component token leaves, signals, props on the mounted surface) lives
 * inside a JSX expression or the accessor it calls.
 */

import type { Bounds, JSX, ViewStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentTokenTree,
  StaticColor,
} from '../../foundation/component-tokens'
import type { IconName } from '../../foundation/icon'

import type { ListTokenContract } from '../list/tokens'
import type { OutlinedTextFieldTokenContract } from '../text-field'
import type { MenuTokenContract } from './tokens'
import {
  cleanup,
  context,
  createMotion,
  effect,
  Keyboard,
  keymap,
  platform,
  Scroll,
  signal,
  Text,
  View,
  windowSize,
} from 'nsh'
import { Input } from 'nsh/base'
import { useCompTokens } from '../../foundation/component-tokens'
import { Icon } from '../../foundation/icon'
import { useMaterialTheme } from '../../foundation/material-theme'
import { ENTER_OVERLAY, EXIT_OVERLAY } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import {
  blend,
  cornerRadius,
  shadowWithColor,
  springFrom,
  springTransition,
  typeStyleFrom,
  withAlpha,
} from '../../foundation/theme'
import { Chip } from '../chip'
import { Divider } from '../divider'
import { LIST_TOKENS } from '../list/tokens'
import {
  OUTLINED_TEXT_FIELD_TOKEN_NAME,
  OUTLINED_TEXT_FIELD_TOKENS,

  TextField,
} from '../text-field'
import { MENU_TOKEN_NAME, MENU_TOKENS } from './tokens'
import menuData from './tokens.json'

export * from './tokens'

/** Which edge of the trigger the panel hangs from. */
export type MenuAlign = 'top' | 'bottom'

/**
 * An item icon slot: a name from ./icon (sized + colored by the item —
 * the spec-true path) or a caller-built element (escape hatch, owns its
 * size and color).
 */
export type MenuIcon = IconName | JSX.Element

export interface MenuProps {
  /** Whether the menu shows. */
  open: boolean
  /** Called when the area around the menu is tapped or Escape pressed. */
  onDismiss?: () => void
  /** The trigger's edge the panel hangs from (default `"bottom"` = below). */
  align?: MenuAlign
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
  /** Reports the panel's real frame (headless geometry evidence). */
  onLayout?: (bounds: Bounds) => void
}

export interface MenuItemProps {
  /** The row's label. */
  label: string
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
   * trailing check.
   */
  selected?: boolean
  /**
   * A cascading submenu (a list of `MenuItem`s) that opens at this row's
   * side when the row is pressed, hovered or focused. The row draws the
   * 24dp submenu indicator (Menu baseline measurement) in its trailing slot;
   * the paint is the standalone list's trailing-icon color. Selection inside
   * the submenu reports through the submenu items' own handlers — the same
   * contract as the parent menu.
   */
  submenu?: JSX.Element
  /** testID for the submenu panel (default `${testID}-submenu`). */
  submenuTestID?: string
  /** Reports this row's real frame (headless geometry evidence). */
  onLayout?: (bounds: Bounds) => void
  /** Reports the submenu panel's real frame relative to this row. */
  onSubmenuLayout?: (bounds: Bounds) => void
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
  onLayout?: (bounds: Bounds) => void
  /** Extra classes, merged after the component's own. */
  class?: string
  /** Style passthrough (applied to the spacing wrapper). */
  style?: any
}

/**
 * Typed view over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests). Every
 * `md.comp.menu.*` ROW is a component token now (./tokens.ts) — the JSON
 * carries only the measurements that are NOT rows (widths, paddings, anchors),
 * the submenu's glyph name, the androidx height cap and the scroll flag.
 */
interface MenuData {
  container: {
    minWidth: number
    maxWidth: number
    verticalPadding: number
    anchorGap: number
  }
  item: {
    height: number
    horizontalPadding: number
    betweenSpace: number
    iconSize: number
  }
  divider: { verticalPadding: number, horizontalInset: number }
  submenu: {
    indicator: { icon: IconName }
    side: 'right'
    offset: number
  }
  containerMaxHeight: { verticalMargin: number }
  scrollable: { scrollbar: boolean }
}

const D = menuData as unknown as MenuData

/**
 * Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ported ink.
 */
const IS_ANDROID = platform.os === 'android'

/**
 * The androidx-derived scroll cap: the visible window minus the
 * MenuVerticalMargin (48dp) on both sides. androidx's
 * ExposedDropdownMenu.calculateMaxHeight computes the same value from the
 * visible window bounds; nsh has no anchor-bounds/window-bounds API, so
 * the whole window minus the two margins is the safe upper bound. The hub
 * publishes no menu max-height row (only the 112–280dp WIDTH row), so
 * this is recorded as an androidx-sourced engineering constant in
 * Nonetokens.json container.maxHeight.
 */
export function menuMaxHeight(windowHeight: number): number {
  return Math.max(0, windowHeight - 2 * D.containerMaxHeight.verticalMargin)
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
  /**
   * Opens `token` below `parent` (null = a root item), keeping the
   * ancestors on the path; a stale parent resets the chain to `token`.
   */
  openAt: (token: unknown, parent: unknown | null) => void
  /** Closes every submenu ([]). */
  closeAll: () => void
}

const MenuContext = context<MenuContextValue>({
  path: () => [],
  openAt: () => {},
  closeAll: () => {},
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
    return {
      label,
      leadingIcon: dim(disabledRow.leadingIcon),
      trailingIcon: dim(disabledRow.trailingIcon),
      // The baseline publishes no trailing-text row; the disabled content
      // projection is the same one the label carries.
      trailingText: label,
      container: null,
      // Unreachable while disabled (the engine skips hover/focus/active);
      // reported for completeness.
      stateLayer: pressed.color,
      ripple,
      hoverBackground,
      focusBackground,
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
    container,
    stateLayer: layerRow.color(),
    ripple,
    hoverBackground,
    focusBackground,
  }
}

/**
 * The hub's `focus.indicator.*` ring as an nsh OUTLINE (the native channel
 * for a line outside the border). The thickness/offset VALUES are absent from
 * both pinned snapshots (sys.json `focusIndicator` note), so the defaults read
 * `null` and no ring is drawn — the focus state layer remains the cue. A theme
 * that assigns `focus.indicator.thickness` / `.outline.offset` gets a real
 * ring here: the channel is wired, not an inert null (the switch precedent).
 */
export function menuFocusIndicator(
  tokens: ComponentTokenTree<MenuTokenContract>,
): ViewStyle {
  const thickness = tokens.focus.indicator.thickness()
  const offset = tokens.focus.indicator.outline.offset()
  if (thickness === null || offset === null)
    return {}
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
  return typeof spec === 'string'
    ? <Icon name={spec as IconName} size={size} color={color} />
    : spec
}

/**
 * The panel's enter: fades in while growing from 90%, from the anchor-
 * touching edge (see MenuSurface's transform origin). A documented
 * approximation — no menu transition tokens exist in either source
 * (JSON motion).
 */
const PANEL_ENTER: import('nsh').MotionSpec = {
  duration: ENTER_OVERLAY.duration,
  easing: ENTER_OVERLAY.easing,
  keyframes: {
    opacity: [0, 1],
    scale: [0.9, 1],
  },
}

/** The panel's exit: the entrance reversed. */
const PANEL_EXIT: import('nsh').MotionSpec = {
  duration: EXIT_OVERLAY.duration,
  easing: EXIT_OVERLAY.easing,
  keyframes: {
    opacity: [1, 0],
    scale: [1, 0.9],
  },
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
  // when:"always": the DEFAULT would drop Escape while a surface under the
  // menu holds the keyboard focus — keymap.rs `edits_text` treats every
  // non-typing key as one that input may use (the dialog/drawer/menu
  // overlays all bind the same way). Stacked bindings: nsh runs only the
  // NEWEST per Escape — the topmost overlay closes first.
  effect(() => {
    if (!props.open)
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
  // Scale about the edge that touches the anchor: a panel hanging BELOW
  // the trigger ("bottom") grows from its top edge; one hanging ABOVE
  // ("top") grows from its bottom edge.
  const origin = () => (props.align === 'top'
    ? 'bottom'
    : 'top')
  const panel = createMotion({ enter: PANEL_ENTER })
  // The open cascading submenu (at most one). Submenus are absolutely
  // positioned descendants of their row, so the panel drops its clipping
  // WHILE one is open — otherwise the side panel would be cut off at the
  // parent's edge. Rows keep their own overflow-hidden frames for the ink.
  const submenuPath = signal<readonly unknown[]>([])
  const menuContext: MenuContextValue = {
    path: () => submenuPath(),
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
  }

  // Exit bookkeeping (dialog.tsx's): `exiting` marks an exit in flight (a
  // re-open then replays the entrance); `seq` invalidates stale exits —
  // only the LATEST exit may report the unmount.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (props.open) {
      seq.n++
      if (exiting) {
        exiting = false
        void panel.play(PANEL_ENTER)
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      await panel.play(PANEL_EXIT)
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })

  return (
    <>
      {/* The outside-press catcher (hub a11y dismissal: "Tapping … outside
          of the menu"): an invisible press host 64pt beyond the anchor on
          every side — the farthest a window-wide catcher can reach from
          inside the anchor's relative parent (notExposed.outsidePress).
          No ripple: a dismiss tapper, like the Dialog scrim. */}
      <View
        testID={props.testID
          ? `${props.testID}-catch`
          : undefined}
        focusable={false}
        onPress={() => {
          Keyboard.dismiss()
          props.onDismiss?.()
        }}
        style={{
          position: 'absolute',
          left: -64,
          top: -64,
          right: -64,
          bottom: -64,
          zIndex: 10,
        }}
      />
      {/* The panel: the container rows (surface-container fill, extra-small
          corners, level-2 shadow re-tinted from container.shadowColor),
          112–280 wide, 8dp vertical content padding (the widths are the hub's
          measurements, ./tokens.json). A scrolling menu caps its height at
          the androidx-derived window budget and puts the entries in a real
          Scroll (persistent native indicator); submenu panels escape the clip
          while open. */}
      <MenuContext.Provider value={menuContext}>
        <View
          role="menu"
          testID={props.testID}
          class={props.class}
          onLayout={props.onLayout}
          style={[
            {
              position: 'absolute',
              left: 0,
              zIndex: 20,
              minWidth: D.container.minWidth,
              maxWidth: D.container.maxWidth,
              paddingTop: D.container.verticalPadding,
              paddingBottom: D.container.verticalPadding,
              borderRadius: cornerRadius(tokens.container.shape(), D.container.minWidth),
              backgroundColor: tokens.container.color(),
              // md.comp.menu.container.elevation (level 2) re-tinted from
              // md.comp.menu.container.shadow-color.
              boxShadow:
                shadowWithColor(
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
              ...(props.align === 'top'
                ? { bottom: '100%', marginBottom: D.container.anchorGap }
                : { top: '100%', marginTop: D.container.anchorGap }),
            },
            panel.style,
            {
              transformOrigin: origin(),
            },
            props.style,
          ]}
        >
          {props.scrollable
            ? (
                <Scroll scrollbar={D.scrollable.scrollbar} style={{ flexShrink: 1 }}>
                  {props.children}
                </Scroll>
              )
            : (
                props.children
              )}
        </View>
      </MenuContext.Provider>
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
  const listTokens = useCompTokens<ListTokenContract>('list', LIST_TOKENS)
  const menuCtx = MenuContext()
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
  const colors = () =>
    menuItemColors(
      {
        selected: props.selected,
        disabled: props.disabled,
        interaction: interaction(),
      },
      listTokens,
      tokens,
    )

  /**
   * Hover/focus moves the chain's focus: a submenu row opens its panel,
   * every other row closes whatever submenu was open (desktop/web; touch
   * has no hover and opens by press).
   */
  const focusRow = () => {
    if (props.disabled)
      return
    if (props.submenu != null)
      menuCtx.openAt(token, parentToken)
    else menuCtx.closeAll()
  }

  return (
    <View
      role="menuitem"
      accessibilityLabel={props.label}
      accessibilityState={
        props.disabled || props.selected
          ? {
              ...(props.disabled
                ? { disabled: true }
                : {}),
              ...(props.selected
                ? { selected: true }
                : {}),
            }
          : undefined
      }
      testID={props.testID}
      disabled={props.disabled}
      onPress={
        props.disabled
          ? undefined
          : () => {
              Keyboard.dismiss()
              if (props.submenu != null) {
                // A cascading row opens/ closes its submenu instead of
                // activating an action (the indicator's contract).
                if (submenuOpen())
                  menuCtx.closeAll()
                else menuCtx.openAt(token, parentToken)
                return
              }
              // Any press outside an open submenu closes the chain.
              menuCtx.closeAll()
              props.onPress?.()
            }
      }
      onHoverIn={() => {
        if (!props.disabled)
          hovered.set(true)
        focusRow()
      }}
      onHoverOut={() => {
        hovered.set(false)
        ripple.touchProps.onHoverOut()
      }}
      onFocus={() => {
        if (!props.disabled)
          focused.set(true)
        focusRow()
      }}
      onBlur={() => focused.set(false)}
      onTouchStart={(e) => {
        if (!props.disabled)
          ripple.touchProps.onTouchStart(e)
      }}
      onHoverMove={ripple.touchProps.onHoverMove}
      onPressDown={() => {
        if (!props.disabled) {
          pressed.set(true)
          ripple.touchProps.onPressDown()
        }
      }}
      onPressUp={() => {
        pressed.set(false)
        ripple.touchProps.onPressUp()
      }}
      onLayout={(bounds) => {
        ripple.touchProps.onLayout(bounds)
        props.onLayout?.(bounds)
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
          minHeight: D.item.height,
          flexDirection: 'row',
          alignItems: 'center',
          columnGap: D.item.betweenSpace,
          paddingLeft: D.item.horizontalPadding,
          paddingRight: D.item.horizontalPadding,
          backgroundColor: colors().container ?? undefined,
          transitionProperty: 'backgroundColor',
          ...springTransition(springFrom(md, 'defaultEffects')),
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
      focusStyle={{
        backgroundColor: colors().focusBackground,
        // md.comp.menu.focus.indicator.* — wired, null by default.
        ...menuFocusIndicator(tokens),
      }}
    >
      {/* The pressed ink (non-Android): clipped by this row's own frame
          (overflow:hidden above) and the panel's rounded corners; color =
          the state layer's content color. */}
      {IS_ANDROID
        ? null
        : ripple.ink(colors().stateLayer)}
      {renderIconSlot(
        props.icon,
        D.item.iconSize,
        colors().leadingIcon,
      )}
      {/* The label: the standalone List family's `listItem.labelText.*`
          (body-large after the pinned redirect), on-surface
          (on-secondary-container selected, 38% disabled); single line,
          truncates. */}
      <Text
        numberOfLines={1}
        style={[
          listTokens.listItem.labelText.type(),
          { color: colors().label, flexShrink: 1 },
        ]}
      >
        {props.label}
      </Text>
      {props.trailingText != null
        ? (
            <Text
              numberOfLines={1}
              style={[
                tokens.trailingText.type(),
                { color: colors().trailingText, flexShrink: 0 },
              ]}
            >
              {props.trailingText}
            </Text>
          )
        : null}
      {/* The selected row's trailing check (the legacy affordance, now
          token-colored); an explicit trailingIcon renders after it. */}
      {props.selected
        ? (
            <Icon
              name="check"
              size={D.item.iconSize}
              color={colors().trailingIcon}
            />
          )
        : null}
      {renderIconSlot(
        props.trailingIcon,
        D.item.iconSize,
        colors().trailingIcon,
      )}
      {/* The submenu indicator: trailing chevron on a row whose `submenu`
          slot is set; the color is the standalone list's trailing-icon row,
          the size the Menu baseline 24dp measurement, and a disabled row
          draws it in the disabled content color. */}
      {props.submenu != null
        ? (
            <Icon
              name={D.submenu.indicator.icon}
              size={D.item.iconSize}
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
                  marginLeft: D.submenu.offset,
                  zIndex: 30,
                  minWidth: D.container.minWidth,
                  maxWidth: D.container.maxWidth,
                  paddingTop: D.container.verticalPadding,
                  paddingBottom: D.container.verticalPadding,
                  // The submenu is a menu surface: the same container rows.
                  borderRadius: cornerRadius(tokens.container.shape(), D.container.minWidth),
                  backgroundColor: tokens.container.color(),
                  boxShadow:
                shadowWithColor(
                  tokens.container.elevation().boxShadow,
                  tokens.container.shadowColor(),
                ) ?? undefined,
                  flexDirection: 'column',
                  alignItems: 'stretch',
                  // A nested submenu (chain) must escape this panel too; with
                  // none open the panel clips its own selected-row corners.
                  overflow: menuCtx.path().length > 0
                    ? 'visible'
                    : 'hidden',
                }}
              >
                <SubmenuScope.Provider value={token}>{props.submenu}</SubmenuScope.Provider>
              </View>
            </If>
          )
        : null}
    </View>
  )
}

export function MenuDivider(props: MenuDividerProps) {
  return (
    <View
      class={props.class}
      style={[
        {
          // Measurements only: the rule consumes the standalone
          // md.comp.divider.color/thickness through ../divider.
          paddingTop: D.divider.verticalPadding,
          paddingBottom: D.divider.verticalPadding,
          paddingLeft: D.divider.horizontalInset,
          paddingRight: D.divider.horizontalInset,
        },
        props.style,
      ]}
    >
      <Divider testID={props.testID} onLayout={props.onLayout} />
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
 * machinery (Nonetokens.json notExposed.keyboardNavigation) — the tests
 * record that boundary instead of faking a key path.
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
  /**
   * The trigger is a text field: its colors are the TEXT FIELD family's own
   * token rows (`comp.outlinedTextField.*`). The menu set publishes
   * no field rows, so none are invented here (./tokens.ts header).
   */
  const field = useCompTokens<OutlinedTextFieldTokenContract>(
    OUTLINED_TEXT_FIELD_TOKEN_NAME,
    OUTLINED_TEXT_FIELD_TOKENS,
  )
  const md = useMaterialTheme()
  /**
   * The outlined text field's container row is TRANSPARENT (the real
   * TextField cuts a notch through its Canvas outline for the floating label).
   * This hand-rolled trigger paints a View border instead, so the floating
   * label needs an opaque mask: it fills with the page surface the field sits
   * on — the documented rendering decision (./tokens.json provenance.fields).
   * The outlined set publishes no container color row, so the mask always
   * uses the page surface (a themed fill would need its own slot).
   */
  const fill = () => md.sys.color.surface()
  const options = () => props.options
  return (
    <View class={`relative self-stretch ${props.class ?? ''}`} style={props.style}>
      {/* A genuinely read-only field trigger: the framework Input's
          `readonly` channel (website/docs/forms-and-keyboard.md line 183:
          "The user can select and copy the text but not change it") keeps
          the input focusable and selectable while rejecting typing and
          paste. It is NOT simulated with a no-op onChange — the native
          text buffer would keep typed characters when the controlled
          value does not change. The outlined chrome mirrors the
          text-field rows (56dp, 1dp outline, extra-small 4dp corners,
          16dp horizontal padding, bodyLarge input). */}
      <View
        role="combobox"
        accessibilityLabel={props.label}
        testID={props.testID}
        disabled={props.disabled}
        onPress={() => {
          if (!props.disabled)
            open.set(true)
        }}
        style={{
          position: 'relative',
          minHeight: 56,
          flexDirection: 'row',
          alignItems: 'center',
          columnGap: 12,
          paddingHorizontal: 16,
          borderWidth: 1,
          borderColor: field.outline.color(),
          borderRadius: cornerRadius('extraSmall', 56),
          backgroundColor: fill(),
        }}
      >
        <Text
          style={[
            typeStyleFrom(md, 'bodySmall'),
            {
              position: 'absolute',
              top: -8,
              left: 12,
              paddingHorizontal: 4,
              backgroundColor: fill(),
              color: field.labelText.color(),
            },
          ]}
        >
          {props.label}
        </Text>
        <Input
          testID={props.testID != null
            ? `${props.testID}-input`
            : undefined}
          value={props.value}
          readonly
          disabled={props.disabled}
          accessibilityLabel={props.label}
          onFocus={() => {
            if (!props.disabled)
              open.set(true)
          }}
          style={[
            typeStyleFrom(md, 'bodyLarge'),
            {
              flex: 1,
              color: field.inputText.color(),
              selectionColor: field.caret.color(),
            },
          ]}
        />
        <Icon name="expand-more" size={24} color={field.trailingIcon.color()} />
      </View>
      <Menu
        open={open()}
        onDismiss={() => open.set(false)}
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
  const filtered = () => filterMenuOptions(props.options, props.value)
  return (
    <View class={`relative self-stretch ${props.class ?? ''}`} style={props.style}>
      <View
        role="combobox"
        accessibilityLabel={props.label}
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
          onChange={(next) => {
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
        open={open()}
        onDismiss={() => open.set(false)}
        testID={props.menuTestID ?? (props.testID
          ? `${props.testID}-menu`
          : undefined)}
      >
        <Each of={filtered()} key={option => option}>
          {(option, index) => (
            <MenuItem
              label={option()}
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
    <View class={`relative self-stretch ${props.class ?? ''}`} style={props.style}>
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
          onChange={(next) => {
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
        open={open()}
        onDismiss={() => open.set(false)}
        testID={props.menuTestID ?? (props.testID
          ? `${props.testID}-menu`
          : undefined)}
      >
        <Each of={filtered()} key={option => option}>
          {(option, index) => (
            <MenuItem
              label={option()}
              selected={props.values.includes(option())}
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
