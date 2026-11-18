/**
 * MD3 Expressive navigation drawer: the modal / standard / dismissible sheet of
 * destinations, with headline, sections, an active-indicator pill and badges.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

import type { Bounds, JSX, ViewRef, ViewStyle } from 'nsh'
import type { IconSource } from '../../foundation/icon'

import type { TimingPairing } from '../../foundation/motion'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { NavigationDrawerTokenContract } from './tokens'
import { cleanup, createMotion, effect, Keyboard, keymap, platform, Scroll, setAccessibilityFocus, signal, Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import {
  createSpringFade,
  enterOverlayFrom,
  exitOverlayFrom,
  specFromCurrent,
  springPresetFrom,
  springTo,
  SWIPE_DISMISS_DISTANCE,
  SWIPE_DISMISS_VELOCITY,
} from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { rovingFocus } from '../../foundation/roving-focus'
import { blend, springTransition, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { Divider } from '../divider'
import {
  drawerFocusIndicator,
  NAVIGATION_DRAWER_TOKEN_NAME,
  NAVIGATION_DRAWER_TOKENS,

} from './tokens'

export * from './tokens'

export type NavigationDrawerVariant = 'modal' | 'standard' | 'dismissible'
/**
 * An icon slot: a name from ./icon (sized + colored by the item) or a
 * caller-built element (escape hatch, owns its size and color).
 */
export type NavigationDrawerIcon = IconSource | JSX.Element

/**
 * A destination row (the hub item anatomy; icons optional per the hub,
 * labels required and single-line).
 */
export interface NavigationDrawerItem {
  id: string
  label: string
  /** The destination icon: a name (recommended) or an element. */
  icon?: NavigationDrawerIcon
  /**
   * What screen readers read for the destination. Defaults to `label`; pass a
   * more descriptive one when the visible text is ambiguous (hub
   * accessibility §Labeling elements: a destination visibly labelled
   * "Recents" announced as "Recent images").
   */
  accessibilityLabel?: string
  /**
   * Icon shown while SELECTED (the filled variant of the pair; hub
   * a11y). Falls back to `icon`.
   */
  activeIcon?: NavigationDrawerIcon
  /**
   * Element at the row's end (androidx `badge` slot — typically a
   * standalone `<Badge …/>` from ./badge, which carries its own tokens).
   * The element is the caller's; its subtree is hidden from assistive tech
   * and its spoken text is `badgeLabel` (the row is ONE element).
   */
  badge?: JSX.Element
  /**
   * The badge's SPOKEN text, composed into the row's ONE accessible name
   * AFTER the destination name (badges/accessibility.md §Labeling elements:
   * "The accessibility label for a badge item will be read after its
   * navigation destination."). Feed it
   * `badgeAnnouncement({ count, dot, showZero, accessibilityLabel })` from
   * ../badge — "7", "99+", "New notification", or '' when the badge draws
   * nothing. Omitted or '' ⇒ the badge is decoration to screen readers.
   */
  badgeLabel?: string
  /**
   * Rejects presses, exposes the disabled state and drops out of the
   * arrow-key roving (the shared navigation disabled channel; the bar/rail
   * precedent). The drawer token sets publish no disabled row, so the row's
   * CONTENT dims at the androidx DisabledAlpha 0.38 (ColorScheme.kt:1544);
   * the selected indicator stays undimmed, like the rail.
   */
  disabled?: boolean
}
/**
 * A full-width group divider (hub guidelines: separate GROUPS of
 * destinations, never individual items).
 */
export interface NavigationDrawerDivider {
  kind: 'divider'
  /** Optional test id for the actual standalone Divider rule. */
  testID?: string
  /** Reports the actual rule's frame (geometry evidence). */
  onLayout?: (e: { bounds: Bounds }) => void
}
/**
 * A subhead grouping label (hub anatomy "Section label (optional)";
 * title-small styling — the androidx sample convention, no token rows).
 */
export interface NavigationDrawerSectionLabel {
  kind: 'sectionLabel'
  label: string
}
export type NavigationDrawerEntry = NavigationDrawerItem | NavigationDrawerDivider | NavigationDrawerSectionLabel

export interface NavigationDrawerProps {
  /**
   * Modal: whether the drawer shows (the caller owns it — item presses
   * do not close; dismiss in `onChange` if wanted). Dismissible: whether
   * the dock shows. Standard: ignored (permanently visible). Default
   * true.
   */
  open?: boolean
  /**
   * "modal" (default): scrim overlay + slide-in sheet. "standard":
   * permanent inline dock. "dismissible": inline dock gated by `open`.
   */
  variant?: NavigationDrawerVariant
  /**
   * The destinations, optionally interleaved with divider and
   * sectionLabel entries (hub anatomy), in order.
   */
  items: NavigationDrawerEntry[]
  /** The selected destination's id. */
  value: string
  /** Called with the pressed destination's id. */
  onChange?: (id: string) => void
  /** Free slot above the destinations (logo/account area, legacy). */
  header?: JSX.Element
  /** The hub headline row: title-small text in on-surface-variant. */
  headline?: string
  /** Slot at the bottom of the drawer (legacy). */
  footer?: JSX.Element
  /** Modal only: called on the scrim tap, Escape, or a dismissing drag. */
  onDismiss?: () => void
  /**
   * The drawer's own name — announced when its container is entered (the
   * androidx `paneTitle = navigationMenu`, default "Navigation menu"). The
   * sheet is a `navigation` region, NOT a `tablist`: nsh's iOS layer turns any
   * labeled NON-container view into ONE element (hiding the destinations),
   * and `navigation` is one of its container roles, so the drawer can carry a
   * name and keep its items.
   */
  label?: string
  /**
   * What screen readers read for the modal scrim's dismiss control (default
   * "Dismiss navigation drawer"). nsh has no androidx `dismiss` semantics
   * channel and no `escape` action delivery on iOS, so the scrim IS the
   * accessible dismissal control — the side-sheet precedent ("Dismiss side
   * sheet", src/components/side-sheet/index.tsx:469).
   */
  dismissLabel?: string
  /** Drawer width in points (default 360 — the token row). */
  width?: number
  /**
   * Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles).
   */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  /** Test id; the scrim gets `<testID>-scrim`, items `<testID>-item-<id>`. */
  testID?: string
}

const HEADLINE_BOTTOM_SPACE = 8
/** 28dp hub padding − the 12dp indicator inset (androidx Row spacers agree). */
const ITEM_CONTENT_LEADING = 16
const ITEM_CONTENT_TRAILING = 16
const ITEM_ICON_LABEL_SPACE = 12

/**
 * Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ported ink.
 */
const IS_ANDROID = platform.os === 'android'

/**
 * Section-label rows carry no token row (androidx sample convention:
 * title-small text); this vertical padding is an engineering constant.
 */
const SECTION_LABEL_PAD = 12

/** androidx DisabledAlpha 0.38 (ColorScheme.kt:1544); no drawer disabled row. */
const DISABLED_OPACITY = 0.38

/**
 * accessibility.md Visual indicators: a selected destination's icon must not
 * stay the unselected outline. The built-in set is stroke-only, so a selected
 * name without `activeIcon` takes one heavier stroke (the navigation bar's
 * semibold stand-in). A caller-supplied `activeIcon` (the filled pair) is
 * drawn as given.
 */
const SELECTED_ICON_STROKE_WIDTH = 2.5

/**
 * specs.md Focused › Focus indicator: 3dp, `secondary`, inner offset −3dp.
 * The pinned `md.sys.state.focusIndicator` rows are null, so
 * `drawerFocusIndicator` stays empty until a theme assigns them; the row
 * still paints this ring.
 */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = -3

/**
 * The ring a focused destination paints. A theme that assigns the indicator
 * rows wins; otherwise the specs.md 3dp / −3dp ring is drawn. Call inside JSX.
 */
function focusCue(tokens: ComponentTokenTree<NavigationDrawerTokenContract>): ViewStyle {
  const published = drawerFocusIndicator(tokens)
  if (published.outlineWidth != null)
    return published
  return {
    outlineWidth: FOCUS_RING_THICKNESS,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: FOCUS_RING_OFFSET,
    outlineStyle: 'solid',
  }
}

/** Clears the ring when the destination is not the keyboard focus. */
function focusCueOff(): ViewStyle {
  return {
    outlineWidth: 0,
    outlineStyle: 'none',
    outlineColor: 'transparent',
  }
}

/**
 * The colors of a drawer item for a selection state, read from the component
 * token tree (comp.navigationDrawer.*). Exported because the headless
 * tests can only read TEXT spans (spanStyle) while icons and pills draw on
 * Canvas/Views — the fixture binds probe Texts to this same resolver; the CDP
 * probe is the visual cross-check. Pure
 * data resolution: call it inside JSX/computed when it must be reactive.
 * `tokens` is required — the component passes the tree it bound in its body,
 * the fixture binds its own (a context read belongs in a component body, not a
 * parameter default).
 */
export function navigationDrawerItemColors(
  options: { selected: boolean, state?: 'hover' | 'focus' | 'pressed' },
  tokens: ComponentTokenTree<NavigationDrawerTokenContract>,
): {
  icon: string
  label: AnimatedColor
  indicator: string
  hover: string
  focus: string
  pressed: string
} {
  const selected = options.selected
  const row = selected ? tokens.active : tokens.inactive
  // The hub's per-state CONTENT rows, chosen with M3 precedence by the
  // caller (pressed > focus > hover); absent state = the rest rows.
  const stateRow = options.state === undefined
    ? null
    : row[options.state]
  return {
    icon: stateRow === null
      ? row.icon.color()
      : stateRow.icon.color(),
    label: stateRow === null
      ? row.labelText.color()
      : stateRow.labelText.color(),
    indicator: tokens.activeIndicator.color(),
    // The state-layer COLORS are per-selection rows; their shared opacities
    // sit at the hub's set-root rows (tokens.<hover|focus|pressed>
    // .stateLayer.opacity).
    hover: row.hover.stateLayer.color(),
    focus: row.focus.stateLayer.color(),
    pressed: row.pressed.stateLayer.color(),
  }
}

/**
 * Renders an icon slot per the icon contract (name → sized + colored Icon;
 * element → untouched).
 */
function renderIconSlot(
  spec: NavigationDrawerIcon,
  size: number,
  color: string,
  strokeWidth?: number,
): JSX.Element {
  return isIconSource(spec)
    ? (
        <Icon
          name={iconName(spec)}
          icon={iconData(spec)}
          size={size}
          color={color}
          {...(strokeWidth === undefined
            ? {}
            : { strokeWidth })}
        />
      )
    : spec
}

/**
 * The end-corner rounding shared by both sheets (the `container.shape` row —
 * the hub's corner.large.end applied as per-corner radii: "0,16,16,0dp" per
 * CONVENTIONS engine ruling 4; LTR assumed — RTL mirroring is a framework
 * gap). Reads the bound tree, so a shape/width override re-resolves.
 */
function endShape(md: BaseTheme, tokens: ComponentTokenTree<NavigationDrawerTokenContract>): ViewStyleEnd {
  const r = cornerRadiusFrom(md, tokens.container.shape(), tokens.container.width())
  return { borderTopRightRadius: r, borderBottomRightRadius: r }
}
interface ViewStyleEnd { borderTopRightRadius: number, borderBottomRightRadius: number }

/**
 * The destination list + optional headline/header/footer shared by all
 * variants. Dividers render the standalone Divider component (the replacement
 * for the deprecated drawer divider row): comp.divider.color/thickness.
 */
function DrawerContent(props: NavigationDrawerProps & {
  /** Modal overlay only: move the screen reader to the first item on mount. */
  focusFirstOnMount?: boolean
}) {
  /**
   * The drawer's own component tokens (md.comp.navigationDrawer.*), bound
   * to the nearest theme — the headline/divider colors and every item row
   * are leaves. The divider entry renders the divider component's own token
   * (md.comp.divider.color → outline-variant), per the hub's replacement
   * annotation, so its tree is bound here too.
   */
  const tokens = useCompTokens<NavigationDrawerTokenContract>(
    NAVIGATION_DRAWER_TOKEN_NAME,
    NAVIGATION_DRAWER_TOKENS,
  )
  // The reading scope for the indicator transition (sys.motion overrides).
  const md = useMaterialTheme()
  /**
   * The measurements table's "Active indicator padding 12dp" = the 360dp
   * container minus the 336dp pill, over two — DERIVED from the two token
   * rows, so an override of either stays live.
   */
  const itemInset = () => (tokens.container.width() - tokens.activeIndicator.width()) / 2
  /**
   * accessibility.md §Initial focus: "Initial focus lands directly on the
   * first navigation item, since that is the first interactive element of the
   * component." The modal overlay mounts fresh per open (its `<If>`), so this
   * pass IS the open edge; the effect runs after the pass's elements exist
   * (dialog.tsx's pattern), so the ref is set by then. `focusedFirst` keeps a
   * re-render from stealing the focus back.
   */
  const isItemEntry = (entry: NavigationDrawerEntry): entry is NavigationDrawerItem =>
    !('kind' in entry)
  /** The destination entries in order (dividers/section labels excluded). */
  const itemEntries = () => props.items.filter(isItemEntry)
  /**
   * The hub's keyboard table (navigation-drawer/accessibility.md §Keyboard
   * navigation): "Arrow — Navigate between destinations within the
   * navigation drawer"; the §Initial focus figure steps Inbox → Outbox with
   * Down, so the axis is VERTICAL (the drawer is a vertical list). The shared
   * foundation/roving-focus gives the destination group ONE Tab stop, moves
   * the keyboard focus with Up/Down, skips disabled items, and (its own
   * shared contract, as adopted by the rail/list — the drawer table publishes
   * no Home/End row) also answers Home/End. Wrap is OFF: the drawer table has
   * no wrap clause and the pinned drawer is a plain selectable list (the
   * standard focus traversal does not wrap).
   */
  const roving = rovingFocus({
    count: () => itemEntries().length,
    orientation: 'vertical',
    wrap: false,
    disabled: index => itemEntries()[index]?.disabled === true,
  })
  /** The item nodes by item index (the roving's Tab stop and the open focus). */
  const itemNodes: (ViewRef | undefined)[] = []
  let focusedFirst = false
  /**
   * accessibility.md §Initial focus: "Initial focus lands directly on the
   * first navigation item, since that is the first interactive element of the
   * component." With the roving group the coherent target is the group's
   * active item — the first ENABLED destination (a disabled first item cannot
   * receive focus). The modal overlay mounts fresh per open (its `<If>`), so
   * this pass IS the open edge; the effect runs after the pass's elements
   * exist, so the node is set.
   */
  effect(() => {
    if (!props.focusFirstOnMount || focusedFirst)
      return
    const node = itemNodes[roving.active()]
    if (node === undefined)
      return
    focusedFirst = true
    setAccessibilityFocus(node)
  })
  return (
    <>
      {props.header
        ? (
            <View
              style={{
                paddingLeft: 16,
                paddingRight: 16,
                paddingTop: 16,
                paddingBottom: 8,
              }}
            >
              {props.header}
            </View>
          )
        : null}
      {props.headline
        ? (
            <View
              style={{
                paddingLeft: ITEM_CONTENT_LEADING + itemInset(),
                paddingRight: ITEM_CONTENT_TRAILING + itemInset(),
                paddingBottom: HEADLINE_BOTTOM_SPACE,
              }}
            >
              <Text
                style={[
                  tokens.headline.type(),
                  {
                    color: tokens.headline.color(),
                    numberOfLines: 1,
                  },
                ]}
              >
                {props.headline}
              </Text>
            </View>
          )
        : null}
      {/* The destination list scrolls independently (hub Behavior). */}
      <Scroll style={{ flex: 1 }}>
        <View
          style={{
            alignSelf: 'stretch',
            flexDirection: 'column',
            alignItems: 'stretch',
            paddingLeft: itemInset(),
            paddingRight: itemInset(),
          }}
        >
          <Each
            of={props.items}
            key={(entry, i) => ('id' in entry
              ? entry.id
              : `${entry.kind}-${i}`)}
          >
            {(entry) => {
              const e = entry()
              if ('kind' in e) {
                // Divider/sectionLabel rows: static anatomy rows keyed by
                // kind+index — a key change rebuilds the row, so the
                // body-time branch is sound.
                return e.kind === 'divider'
                  ? (
                      <Divider testID={e.testID} onLayout={e.onLayout} />
                    )
                  : (
                      <View
                        style={{
                          alignSelf: 'stretch',
                          paddingLeft: ITEM_CONTENT_LEADING,
                          paddingRight: ITEM_CONTENT_TRAILING,
                          paddingTop: SECTION_LABEL_PAD,
                          paddingBottom: SECTION_LABEL_PAD,
                        }}
                      >
                        <Text
                          style={[
                            tokens.headline.type(),
                            {
                              color: tokens.headline.color(),
                              numberOfLines: 1,
                            },
                          ]}
                        >
                          {e.label}
                        </Text>
                      </View>
                    )
              }
              // Per-row state — runs once per row; rows are keyed by id
              // (rail precedent), so the ripple instance and the accessor
              // closures live for the row's lifetime. Fields read through
              // the accessor so an in-place item edit re-resolves (rows
              // are kept by key); the cast documents that a row keyed as
              // an item can never hold a kind entry.
              const ripple = createRipple()
              const it = () => entry() as NavigationDrawerItem
              /** This destination's index among the item entries (the roving group). */
              const itemIndex = () => itemEntries().findIndex(item => item.id === it().id)
              const rovingItem = roving.itemProps(itemIndex())
              const selected = () => props.value === it().id
              const disabled = () => it().disabled === true
              /**
               * The row is ONE element (role="tab"), so the badge's spoken
               * text joins its name AFTER the destination — the rail's
               * composition (badges/accessibility.md §Labeling elements).
               */
              const accessibilityName = () => {
                const name = it().accessibilityLabel ?? it().label
                const badge = it().badge !== undefined
                  ? (it().badgeLabel ?? '')
                  : ''
                return badge === ''
                  ? name
                  : `${name}, ${badge}`
              }
              // The item's own interaction state (pressed > focus > hover),
              // so the hub's per-state CONTENT rows reach the child Icon and
              // Text (the RichTooltip action's edge tracking).
              const interaction = signal({ hover: false, focus: false, pressed: false })
              const setInteraction = (patch: Partial<{ hover: boolean, focus: boolean, pressed: boolean }>) =>
                interaction.update(s => ({
                  ...s,
                  ...patch,
                }))
              const state = (): 'hover' | 'focus' | 'pressed' | undefined => {
                const s = interaction()
                return s.pressed
                  ? 'pressed'
                  : s.focus
                    ? 'focus'
                    : s.hover ? 'hover' : undefined
              }
              const colors = () =>
                navigationDrawerItemColors({
                  selected: selected(),
                  state: state(),
                }, tokens)
              return (
                <View
                  ref={(node) => {
                    rovingItem.ref(node)
                    itemNodes[itemIndex()] = node
                  }}
                  role="tab"
                  disabled={disabled()}
                  // ONE Tab stop for the destination group (the roving's
                  // active item = the first enabled); the others stay
                  // pointer-pressable but leave the Tab order.
                  focusable={roving.isStop(itemIndex())}
                  accessibilityLabel={accessibilityName()}
                  accessibilityState={disabled()
                    ? {
                        selected: selected(),
                        disabled: true,
                      }
                    : {
                        selected: selected(),
                      }}
                  testID={props.testID
                    ? `${props.testID}-item-${it().id}`
                    : `item-${it().id}`}
                  onPress={disabled()
                    ? undefined
                    : () => {
                        Keyboard.dismiss()
                        props.onChange?.(it().id)
                      }}
                  onTouchStart={(e) => {
                    if (!disabled())
                      ripple.touchProps.onTouchStart(e)
                  }}
                  onMouseEnter={() => {
                    if (!disabled())
                      setInteraction({ hover: true })
                  }}
                  onMouseLeave={() => {
                    setInteraction({ hover: false })
                  }}
                  onFocus={() => {
                    setInteraction({ focus: true })
                    rovingItem.onFocus()
                  }}
                  onBlur={() => {
                    setInteraction({ focus: false })
                    rovingItem.onBlur()
                  }}
                  onPressDown={(e) => {
                    if (disabled())
                      return
                    ripple.touchProps.onPressDown(e)
                    setInteraction({ pressed: true })
                  }}
                  onPressUp={() => {
                    ripple.touchProps.onPressUp()
                    setInteraction({ pressed: false })
                  }}
                  onLayout={ripple.touchProps.onLayout}
                  android={{
                    ripple: {
                      // The pressed layer at ITS OWN opacity row, in both
                      // selection states (the hub's inactive.pressed row —
                      // drawerRulings.inactivePressedLayer).
                      color: withAlpha(colors().pressed, tokens.pressed.stateLayer.opacity()),
                      foreground: true,
                    },
                  }}
                  style={{
                    width: '100%',
                    // md.comp.navigationDrawer.activeIndicator.{height,shape} —
                    // the item row IS the pill, so the height row is the
                    // row's minHeight and its shape is corner-full of it.
                    minHeight: tokens.activeIndicator.height(),
                    flexDirection: 'row',
                    alignItems: 'center',
                    columnGap: ITEM_ICON_LABEL_SPACE,
                    paddingLeft: ITEM_CONTENT_LEADING,
                    paddingRight: ITEM_CONTENT_TRAILING,
                    borderRadius: cornerRadiusFrom(
                      md,
                      tokens.activeIndicator.shape(),
                      tokens.activeIndicator.height(),
                    ),
                    backgroundColor: selected()
                      ? colors().indicator
                      : withAlpha(colors().indicator, 0),
                    transitionProperty: 'backgroundColor',
                    ...springTransition(springFrom(md, 'defaultEffects'), bezierFrom(md, 'standard')),
                    overflow: 'hidden',
                    // The ring is also in the resting style: the web player
                    // skips `focusStyle` when focus lands without :focus-visible
                    // (the list/menu precedent). specs.md 3dp secondary, −3dp.
                    ...(interaction().focus && !disabled()
                      ? focusCue(tokens)
                      : focusCueOff()),
                  }}
                  hoverStyle={{
                    // Each selection state keeps its OWN layer color; the
                    // hub's set-root opacity row is shared by both.
                    backgroundColor: selected()
                      ? blend(
                          colors().indicator,
                          colors().hover,
                          tokens.hover.stateLayer.opacity(),
                        )
                      : withAlpha(colors().hover, tokens.hover.stateLayer.opacity()),
                  }}
                  focusStyle={{
                    backgroundColor: selected()
                      ? blend(
                          colors().indicator,
                          colors().focus,
                          tokens.focus.stateLayer.opacity(),
                        )
                      : withAlpha(colors().focus, tokens.focus.stateLayer.opacity()),
                    ...focusCue(tokens),
                  }}
                >
                  {/* The pressed ink (non-Android): clipped by this
                      pill's own frame; color = the pressed state-layer
                      row (on-secondary-container in both states). */}
                  {IS_ANDROID
                    ? null
                    : ripple.ink(colors().pressed)}
                  {/* The content dims on a disabled row (androidx
                      DisabledAlpha 0.38; no drawer disabled row exists); the
                      selected indicator behind it stays undimmed. */}
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      columnGap: ITEM_ICON_LABEL_SPACE,
                      flexShrink: 1,
                      opacity: disabled()
                        ? DISABLED_OPACITY
                        : 1,
                    }}
                  >
                    {it().icon !== undefined
                      ? renderIconSlot(
                          selected()
                            ? (it().activeIcon ?? it().icon)
                            : it().icon,
                          tokens.icon.size(),
                          colors().icon,
                          selected()
                          && it().activeIcon === undefined
                          && iconName(it().icon) !== undefined
                            ? SELECTED_ICON_STROKE_WIDTH
                            : undefined,
                        )
                      : null}
                    {/* The label: the label-text TYPOGRAPHY row's derived
                        `type` aggregate, the selected one on the
                        active.labelText.weight row (label-large prominent);
                        single line, truncates (hub label guidelines). */}
                    <Text
                      style={[
                        tokens.labelText.type(),
                        {
                          ...(selected()
                            ? {
                                fontWeight: tokens.active.labelText.weight(),
                              }
                            : {}),
                          color: colors().label,
                          flexShrink: 1,
                          numberOfLines: 1,
                        },
                      ]}
                    >
                      {it().label}
                    </Text>
                    {/* The badge element is the caller's; the row's ONE name
                        already carries `badgeLabel`, so its subtree is hidden
                        from assistive tech (the rail's BadgeSlot rule). */}
                    {it().badge
                      ? (
                          <View
                            accessibilityElementsHidden
                            importantForAccessibility="no-hide-descendants"
                            style={{ flexShrink: 0 }}
                          >
                            {it().badge}
                          </View>
                        )
                      : null}
                  </View>
                </View>
              )
            }}
          </Each>
        </View>
      </Scroll>
      {props.footer
        ? (
            <View style={{
              paddingLeft: 16,
              paddingRight: 16,
              paddingTop: 8,
              paddingBottom: 16,
            }}
            >
              {props.footer}
            </View>
          )
        : null}
    </>
  )
}

/**
 * The inline dock (standard / dismissible — identical styling per the
 * hub's standard rows; androidx gives both sheets the same defaults).
 */
function DrawerDock(props: NavigationDrawerProps & { children?: JSX.Element }) {
  /**
   * The drawer's own component tokens (comp.navigationDrawer.*) — the
   * standard dock's fill/elevation are token leaves.
   */
  const tokens = useCompTokens<NavigationDrawerTokenContract>(
    NAVIGATION_DRAWER_TOKEN_NAME,
    NAVIGATION_DRAWER_TOKENS,
  )
  const md = useMaterialTheme()
  const w = props.width ?? tokens.container.width()
  return (
    <View
      // The drawer's name + container role (androidx `paneTitle =
      // navigationMenu` has no nsh channel; a labeled CONTAINER role is the
      // one that both names the drawer and keeps its items — see the `label`
      // prop doc). NOT `tablist`: the items' role is Tab (hub label table +
      // androidx `NavigationDrawerItem`'s `role = Role.Tab`), but the drawer
      // owns no tab panels, so a tab list would promise a tab/tabpanel model
      // it does not have; the destinations are app navigation.
      role="navigation"
      accessibilityLabel={props.label ?? 'Navigation menu'}
      testID={props.testID}
      class={props.class}
      style={[
        {
          width: w,
          // md.comp.navigationDrawer.container.height = 100 percent.
          height: tokens.container.height(),
          alignSelf: 'stretch',
          flexDirection: 'column',
          // md.comp.navigationDrawer.standard.container.{color,elevation}
          backgroundColor: tokens.standard.container.color(),
          boxShadow: tokens.standard.container.elevation().boxShadow ?? undefined,
          ...endShape(md, tokens),
          overflow: 'hidden',
        },
        props.style,
      ]}
    >
      {props.children}
    </View>
  )
}

/**
 * The drawer: modal (scrim overlay + slide-in sheet, default), standard
 * (permanent inline dock) or dismissible (inline dock while open).
 *
 * Reactivity + press feedback: identical to Button (see its notes) —
 * colors resolve inside JSX, hover/focus are flat state layers on the
 * pill, and the PRESSED indication is the ink.
 */
export function NavigationDrawer(props: NavigationDrawerProps) {
  // Structural props bind at mount (Button precedent); open/variant stay
  // reactive through the accessors below.
  const variant = () => props.variant ?? 'modal'
  const open = () => props.open ?? true
  const modal = () => variant() === 'modal'
  const docked = () => !modal() && (variant() === 'standard' || open())

  // The modal overlay mounts when opened and STAYS mounted until its
  // exit animation finishes (DrawerOverlay reports back via `onExited`).
  const mounted = signal(false)
  effect(() => {
    if (modal() && open())
      mounted.set(true)
  })

  // Escape closes a MODAL drawer while open — the same path as the scrim
  // tap. The binding is scoped to `modal() && open()` (effect + cleanup),
  // so the static variants (no overlay to dismiss) and a closed drawer
  // never bind; see the header note for why it cannot double-fire with
  // the framework's own Escape behavior. when:"always" (see the header):
  // the default would drop Escape while a focused input holds the
  // keyboard focus — keymap.rs `edits_text` treats every non-typing key,
  // Escape included, as one it may use.
  effect(() => {
    if (!modal() || !open())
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
    <>
      <If when={docked()}>
        <DrawerDock {...props}>
          <DrawerContent {...props} />
        </DrawerDock>
      </If>
      <If when={modal()}>
        <If when={mounted()}>
          <DrawerOverlay {...props} onExited={() => mounted.set(false)}>
            <DrawerContent {...props} focusFirstOnMount />
          </DrawerOverlay>
        </If>
      </If>
    </>
  )
}

/**
 * Props of the mounted modal overlay: the drawer's own (its content
 * arrives as `children`) plus the unmount report. `{...props}` keeps
 * every prop a getter.
 */
type DrawerOverlayProps = NavigationDrawerProps & {
  children?: JSX.Element
  onExited: () => void
}

/**
 * The modal drawer overlay: scrim + docked sheet. Mounted fresh per open
 * (the drawer's `<If>` re-creates it), so the enter motions — which play
 * when `createMotion` runs, i.e. when this body runs — animate every
 * opening. The slide distance freezes at the width mounted with (see the
 * header's legacy approximation note; width is a layout constant in
 * practice).
 */
function DrawerOverlay(props: DrawerOverlayProps) {
  /**
   * The drawer's own component tokens (md.comp.navigationDrawer.*) — the
   * modal sheet's fill/elevation and the scrim rows are token leaves.
   */
  const tokens = useCompTokens<NavigationDrawerTokenContract>(
    NAVIGATION_DRAWER_TOKEN_NAME,
    NAVIGATION_DRAWER_TOKENS,
  )
  const open = () => props.open ?? true
  const w = props.width ?? tokens.container.width()
  // The reading scope for the scrim and settle springs.
  const md = useMaterialTheme()
  // The scrim: one opacity spring on the default-effects token (see
  // createSpringFade; NOT the enter/exit screen pairings, which snap an
  // opacity).
  const scrim = createSpringFade('defaultEffects', md)
  const panel = createMotion({
    enter: panelEnter(enterOverlayFrom(md), w),
  })

  // Release of a drag-to-close: thresholds are engineering approximations
  // (./motion — the spec sets no numbers). The drawer opens from the
  // start edge, so only the CLOSING direction (leftward, negative) can
  // dismiss: a leftward fling past SWIPE_DISMISS_VELOCITY (points/second)
  // or a drag past SWIPE_DISMISS_DISTANCE of the panel width walks the
  // scrim-tap path (Keyboard.dismiss() + onDismiss); the open=false exit
  // below starts its keyframes from the channel's current value, so the
  // gesture starts no second animation here. Anything less — a rightward
  // drag, a short drag, a system-cancelled gesture — springs back to rest
  // on the default spatial spring with the release velocity.
  const panEnd = (e: import('nsh').PanEvent) => {
    const settle = () =>
      springTo(panel.translateX, 0, {
        ...springPresetFrom(md, 'defaultSpatial'),
        velocity: e.velocity.x,
      })
    if (e.cancelled)
      return settle()
    const dragged = (e.value?.x ?? 0) < -w * SWIPE_DISMISS_DISTANCE
    if (dragged || e.velocity.x < -SWIPE_DISMISS_VELOCITY) {
      Keyboard.dismiss()
      props.onDismiss?.()
      return
    }
    settle()
  }

  // Exit bookkeeping (dialog.tsx's): `exiting` marks an exit in flight (a
  // re-open then reverses from the held progress, specFromCurrent);
  // `seq` invalidates stale exits —
  // only the LATEST exit may report the unmount.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (open()) {
      seq.n++
      scrim.fadeIn() // re-targets an in-flight exit smoothly (one spring)
      if (exiting) {
        exiting = false
        void (async () => {
          panel.play(await specFromCurrent(panel, panelEnter(enterOverlayFrom(md), w)))
        })()
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      // The exit starts where the channels really are: a drag-to-close may
      // have left translateX part-way, and a close during the enter holds
      // partial progress — specFromCurrent reverses it instead of jumping.
      await Promise.all([
        panel.play(await specFromCurrent(panel, panelExit(exitOverlayFrom(md), w))),
        scrim.fadeOut(),
      ])
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !open())
        props.onExited()
    })()
  })

  // androidx NavigationDrawer.kt's horizontalScaleUp/Down — the drawer's
  // counterpart of the bottom sheet's vertical pair: the settle spring
  // overshoots PAST the open position, and a plain translate would shift
  // the whole panel inward, leaving a strip of scrim at the screen's
  // leading edge. Stretch the panel inward from its TRAILING edge (the one
  // still on screen) by the overflow ((w + x) / w), and counter-scale the
  // content by the reciprocal (w / (w + x)) so the rows keep their width.
  // The drawer is LTR-only (endShape's note), so the trailing edge is the
  // right one; RTL mirroring would flip the origin and the clamp to `-x`.
  // Negative `x` (the closing direction) is clamped to no stretch.
  const drawerScales = () => {
    if (w <= 0)
      return { panel: 1, content: 1 }
    const overflow = panel.translateX.interpolate({
      inputRange: [0, w],
      outputRange: [0, w],
    })
    return {
      panel: overflow.div(w).add(1),
      // x / (w + x), then 1 minus it = w / (w + x), the EXACT reciprocal
      // (a linear interpolation of it over the scale would leave a
      // fraction of the content stretch in).
      content: overflow.div(overflow.add(w)).mul(-1).add(1),
    }
  }

  return (
    <>
      <View
        /* The scrim: the ANDROIDX EXTENSION rows comp.navigationDrawer
           .scrim.{color,opacity} — md.sys.color.scrim @ 0.32 (androidx
           ScrimDefaults, ScrimTokens.ContainerOpacity); the hub's own scrim
           rows are deprecated (the old rows live in git history). */
        // The scrim is the drawer's DISMISSAL control for assistive tech as
        // well as for touch (hub §Closing: "dismissed by selecting the
        // scrim"). androidx expresses this as a `dismiss` semantics action on
        // the sheet; nsh has neither that action nor a working `escape`
        // action on iOS (no `accessibilityPerformEscape`; `escape` is filtered
        // out of custom actions in native_view.rs), so the pressable scrim
        // carries the name instead. The drawer has no inline close control;
        // the side sheet, whose docs require an always-present close, keeps a
        // hidden backdrop instead. It stays out of the TAB order
        // (`focusable={false}`): the hub's keyboard table starts on the first
        // destination, and the scrim is not a destination.
        role={props.onDismiss ? 'button' : undefined}
        accessibilityLabel={props.onDismiss
          ? (props.dismissLabel ?? 'Dismiss navigation drawer')
          : undefined}
        accessibilityElementsHidden={!props.onDismiss || undefined}
        importantForAccessibility={props.onDismiss ? undefined : 'no-hide-descendants'}
        focusable={false}
        testID={props.testID
          ? `${props.testID}-scrim`
          : undefined}
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
            zIndex: 50,
            backgroundColor: withAlpha(tokens.scrim.color(), tokens.scrim.opacity()),
          },
          scrim.style,
        ]}
        onPress={() => {
          Keyboard.dismiss()
          props.onDismiss?.()
        }}
      />
      <View
        // The sheet's name + container role (see DrawerDock's note); the
        // modal sheet is the drawer itself, so it carries the name here.
        role="navigation"
        accessibilityLabel={props.label ?? 'Navigation menu'}
        testID={props.testID}
        // Drag-to-close (header): pan bound to the motion's own
        // translateX channel — the value the enter/exit slide drives — so
        // a grab mid-slide takes over from where the slide is. Item
        // presses inside coexist with the pan natively (a tap never
        // activates the drag).
        pan={{ x: panel.translateX }}
        onPanEnd={panEnd}
        class={props.class}
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            zIndex: 50,
            width: w,
            // md.comp.navigationDrawer.container.height = 100 percent.
            height: tokens.container.height(),
            flexDirection: 'column',
            // md.comp.navigationDrawer.modal.container.{color,elevation}
            backgroundColor: tokens.modal.container.color(),
            boxShadow: tokens.modal.container.elevation().boxShadow ?? undefined,
            ...endShape(md, tokens),
            overflow: 'hidden',
          },
          // The motion's own channels with the overshoot stretch appended:
          // spread the transform rather than the whole motion style, so the
          // panel's scaleX joins the seven motion steps.
          {
            opacity: panel.style.opacity,
            transformOrigin: 'right',
            transform: [
              ...panel.style.transform,
              { scaleX: drawerScales().panel },
            ],
          },
          props.style,
        ]}
      >
        {/* The panel's content, counter-scaled to the stretch above so the
            rows keep their width while the surface fills the gap
            (androidx's Surface > Column: the Column takes
            horizontalScaleDown). */}
        <View
          style={{
            flexDirection: 'column',
            flexGrow: 1,
            flexShrink: 1,
            transformOrigin: 'right',
            transform: [
              { scaleX: drawerScales().content },
            ],
          }}
        >
          {props.children}
        </View>
      </View>
    </>
  )
}

/** The sheet's resting off-screen offset for a given width. */
const offscreen = (width: number) => -width

/**
 * The panel's enter (at mount): slides from its full width to the left
 * of the leading edge, at the enter pairing's timing.
 */
function panelEnter(timing: TimingPairing, width: number): import('nsh').MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      translateX: [
        offscreen(width),
        0,
      ],
    },
  }
}

/**
 * The panel's exit: back out to the off-screen park, at the exit
 * pairing's timing. The start frame rides `specFromCurrent` (a
 * drag-to-close may leave translateX part-way; the resting panel reads 0).
 */
function panelExit(timing: TimingPairing, width: number): import('nsh').MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      translateX: [
        0,
        offscreen(width),
      ],
    },
  }
}
