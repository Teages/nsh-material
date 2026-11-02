/**
 * MD3 Expressive navigation drawer for nsh, rebuilt on the token-data
 * architecture (L1 ./navigation-drawer/tokens.ts +
 * ./tokens.json → L2 ../../foundation/theme.ts → this renderer);
 * button.tsx is the reference layering, navigation-rail.tsx is
 * the family pattern — the drawer item IS the rail's expanded
 * item pattern: a full-content-width pill row whose content rides the
 * indicator's colors.
 *
 * ── Where every value comes from (rows in ./navigation-drawer/tokens.ts,
 *    the non-token measurements/behaviors in ./tokens.json; sources cited
 *    there) ─────────────────────────────────────────────────────────────
 * - The hub's ONLY drawer set is the baseline md.comp.navigation-drawer
 *   (67 rows; the hub's Expressive note points to the expanded nav rail
 *   for new work). Every row with a channel is a COMPONENT TOKEN under
 *   the hub's OWN name (`md.comp.navigationDrawer.*`): modal sheet
 *   surface-container-low @ level1, standard sheet surface @ level0,
 *   container 360×100% with the END corners at `large` (16 —
 *   "0,16,16,0dp"), the 56dp-high full-width pill (336 = 360 − 2×12
 *   inset, corner-full — the inset is DERIVED from the container width
 *   and the pill width rows), 24dp icons, the label-large TYPOGRAPHY row
 *   (five columns + derived `type`) with the selected label's
 *   `active.labelText.weight` on the prominent weight, and the title-small
 *   on-surface-variant headline. The rows are read through the bound tree
 *   inside the JSX expressions, so theme overrides re-resolve.
 * - The set's DEPRECATED rows (plain container.color, surface-tint,
 *   divider.color, the NV20@40 scrim pair) are transcribed, never applied
 *   (recorded in the JSON provenance) — the scrim is the androidx extension row
 *   comp.navigationDrawer.scrim.* (scrim @ 32%), the divider entry renders
 *   the standalone ../divider component (md.comp.divider.color/thickness,
 *   per the replacement annotation). The rows with no slot
 *   (the large-badge-label set, the bottom-drawer shape) are recorded in
 *   ./tokens.json notExposed.
 * - FOCUS INDICATOR: the hub's focus.indicator rows are tokens too — the
 *   `secondary` color is live and the two length rows (thickness /
 *   outline.offset) reference md.sys.state.focus-indicator.*, whose values
 *   neither snapshot publishes: they stay addressable `null`s (no ring by
 *   default) and a theme assignment is consumed through
 *   `drawerFocusIndicator` on the item's focus style.
 * - R9A RULING (JSON drawerRulings.inactivePressedLayer): the hub's
 *   inactive.pressed.state-layer row says on-secondary-container while
 *   its hover/focus siblings say on-surface (and androidx is silent).
 *   The hub table is authoritative token data — applied as written, so
 *   the PRESSED layer is on-secondary-container in BOTH selection states
 *   (matching the expressive rail/bar), hover/focus keep on-surface on
 *   inactive rows.
 * - CONTENT darkening rows: the hub's `{active,inactive}.<state>
 *   .{icon,label-text}.color` are live tokens. The item tracks its own
 *   hover/focus/press state (the RichTooltip action precedent) and reads the
 *   matching content rows with M3's pressed > focus > hover > rest
 *   precedence — a theme override re-colors the real Icon/Text.
 *
 * ── Single press-feedback strategy (engine-verified, ./ripple header) ──
 * The press host is the whole pill row (androidx makes the entire item
 * selectable, Role.Tab). Hover/focus are flat state layers on the pill;
 * the PRESSED indication is the ink — Android's native android.ripple at
 * the pressed state-layer row's own alpha
 * (`pressed.stateLayer.opacity` — on-secondary-container @10%, both
 * states, the ruling above), the ported ./ripple ink elsewhere (its own
 * PRESSED_ALPHA constant, ./ripple), clipped by the pill's own frame. The
 * hover/focus layers blend at `hover.stateLayer.opacity` /
 * `focus.stateLayer.opacity`. The legacy build's state-layer OVERLAY
 * CHILDREN (audit FIX-1b) are gone.
 *
 * ── Variants (hub: standard + modal; androidx splits standard) ──────────
 * - "modal" (default): a scrim overlay + a slide-in sheet docked to the
 *   start edge. The overlay mounts fresh per open and stays mounted
 *   through its exit (DrawerOverlay reports via onExited); Escape (a
 *   when:"always" keymap binding, modal + open only) and the scrim tap
 *   and the drag-toward-the-edge all walk the same onDismiss path after
 *   Keyboard.dismiss(). Item presses do NOT close a modal drawer — the
 *   caller owns `open` (androidx parity; the hub lists item selection as
 *   a dismissal path but its sample closes the state in the handler —
 *   JSON behavior.dismissal).
 * - "standard": permanently visible inline dock; `open` ignored
 *   (androidx PermanentNavigationDrawer styling — surface, level0).
 * - "dismissible": the same dock, shown while `open` (the hub's
 *   "dismissible standard drawers … opened and closed by tapping the
 *   navigation menu icon"; no scrim, no slide — the swipe-hidden half is
 *   notExposed). LEGACY MAPPING SHIFT: the pre-rebuild build named the
 *   always-open dock "dismissible" and ignored `open` there — that dock
 *   is now "standard"; `open` became optional (default true) so legacy
 *   callers keep a visible dock (JSON the prior-build change).
 *
 * ── Content (all variants) ──────────────────────────────────────────────
 * Optional `header` (free element slot, legacy) and `headline` (the hub
 * headline rows, title-small on-surface-variant), then the destination
 * list on its own Scroll (hub Behavior/Scrolling) accepting items,
 * divider and sectionLabel entries (the hub anatomy's organizers), then
 * the optional `footer`. Item slots follow the Button precedents: icons
 * accept a NAME (sized + colored by the item) or an ELEMENT (escape hatch), plus activeIcon (the
 * filled pair, hub a11y) and a badge element slot (androidx parity).
 *
 * Reactivity: component (and Each row) bodies run once per mount —
 * structural props bind there; every reactive read (value, colors, open)
 * lives in a JSX expression or an accessor it calls, so theme and
 * appearance switches re-resolve.
 */

import type { Bounds, JSX } from 'nsh'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/component-tokens'

import type { IconName } from '../../foundation/icon'
import type { NavigationDrawerTokenContract } from './tokens'
import { cleanup, createMotion, effect, Keyboard, keymap, platform, Scroll, signal, Text, View } from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { Icon } from '../../foundation/icon'
import { useMaterialTheme } from '../../foundation/material-theme'
import {
  createSpringFade,
  ENTER_OVERLAY,
  EXIT_OVERLAY,
  springPresetFrom,
  SWIPE_DISMISS_DISTANCE,
  SWIPE_DISMISS_VELOCITY,
} from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { blend, cornerRadius, springFrom, springTransition, withAlpha } from '../../foundation/theme'
import { Divider } from '../divider'
import {
  drawerFocusIndicator,
  NAVIGATION_DRAWER_TOKEN_NAME,
  NAVIGATION_DRAWER_TOKENS,

} from './tokens'
import drawerData from './tokens.json'

export * from './tokens'

export type NavigationDrawerVariant = 'modal' | 'standard' | 'dismissible'
/**
 * An icon slot: a name from ./icon (sized + colored by the item) or a
 * caller-built element (escape hatch, owns its size and color).
 */
export type NavigationDrawerIcon = IconName | JSX.Element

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
   * Icon shown while SELECTED (the filled variant of the pair; hub
   * a11y). Falls back to `icon`.
   */
  activeIcon?: NavigationDrawerIcon
  /**
   * Element at the row's end (androidx `badge` slot — typically a
   * standalone `<Badge …/>` from ./badge, which carries its own tokens).
   */
  badge?: JSX.Element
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
  onLayout?: (bounds: Bounds) => void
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

/**
 * Typed view over the JSON measurements (JSON values arrive widened to
 * string; the cast documents the schema, which is ours and reviewed by
 * tests). Every hub ROW (colors, state layers, elevations, typography,
 * indicator geometry, container width/height/shape) is a component token in
 * ./navigation-drawer/tokens.ts now — the JSON carries only the non-token
 * measurements and behavior notes.
 */
interface ContainerSet {
  elementSpace: number
  headlineBottomSpace: number
}
interface ItemSet {
  contentLeadingSpace: number
  contentTrailingSpace: number
  iconLabelSpace: number
  badgeGap: number
}
interface Data {
  container: ContainerSet
  item: ItemSet
}

const DATA = drawerData as unknown as Data
const CONTAINER = DATA.container
const ITEM = DATA.item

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
function renderIconSlot(spec: NavigationDrawerIcon, size: number, color: string): JSX.Element {
  return typeof spec === 'string'
    ? <Icon name={spec as IconName} size={size} color={color} />
    : spec
}

/**
 * The end-corner rounding shared by both sheets (the `container.shape` row —
 * the hub's corner.large.end applied as per-corner radii: "0,16,16,0dp" per
 * CONVENTIONS engine ruling 4; LTR assumed — RTL mirroring is a framework
 * gap). Reads the bound tree, so a shape/width override re-resolves.
 */
function endShape(tokens: ComponentTokenTree<NavigationDrawerTokenContract>): ViewStyleEnd {
  const r = cornerRadius(tokens.container.shape(), tokens.container.width())
  return { borderTopRightRadius: r, borderBottomRightRadius: r }
}
interface ViewStyleEnd { borderTopRightRadius: number, borderBottomRightRadius: number }

/**
 * The destination list + optional headline/header/footer shared by all
 * variants. Dividers render the standalone Divider component (the replacement
 * for the deprecated drawer divider row): comp.divider.color/thickness.
 */
function DrawerContent(props: NavigationDrawerProps) {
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
                paddingLeft: ITEM.contentLeadingSpace + itemInset(),
                paddingRight: ITEM.contentTrailingSpace + itemInset(),
                paddingBottom: CONTAINER.headlineBottomSpace,
              }}
            >
              <Text
                numberOfLines={1}
                style={[
                  tokens.headline.type(),
                  {
                    color: tokens.headline.color(),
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
                          paddingLeft: ITEM.contentLeadingSpace,
                          paddingRight: ITEM.contentTrailingSpace,
                          paddingTop: SECTION_LABEL_PAD,
                          paddingBottom: SECTION_LABEL_PAD,
                        }}
                      >
                        <Text
                          numberOfLines={1}
                          style={[
                            tokens.headline.type(),
                            {
                              color: tokens.headline.color(),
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
              const selected = () => props.value === it().id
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
                  role="tab"
                  accessibilityLabel={it().label}
                  accessibilityState={{
                    selected: selected(),
                  }}
                  testID={props.testID
                    ? `${props.testID}-item-${it().id}`
                    : `item-${it().id}`}
                  onPress={() => {
                    Keyboard.dismiss()
                    props.onChange?.(it().id)
                  }}
                  onTouchStart={ripple.touchProps.onTouchStart}
                  onHoverIn={() => setInteraction({ hover: true })}
                  onHoverMove={ripple.touchProps.onHoverMove}
                  onHoverOut={() => {
                    ripple.touchProps.onHoverOut()
                    setInteraction({ hover: false })
                  }}
                  onFocus={() => setInteraction({ focus: true })}
                  onBlur={() => setInteraction({ focus: false })}
                  onPressDown={() => {
                    ripple.touchProps.onPressDown()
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
                    columnGap: ITEM.iconLabelSpace,
                    paddingLeft: ITEM.contentLeadingSpace,
                    paddingRight: ITEM.contentTrailingSpace,
                    borderRadius: cornerRadius(
                      tokens.activeIndicator.shape(),
                      tokens.activeIndicator.height(),
                    ),
                    backgroundColor: selected()
                      ? colors().indicator
                      : withAlpha(colors().indicator, 0),
                    transitionProperty: 'backgroundColor',
                    ...springTransition(springFrom(md, 'defaultEffects')),
                    overflow: 'hidden',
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
                    // md.comp.navigationDrawer.focus.indicator.* — no ring by
                    // default (the pinned snapshots publish no thickness /
                    // offset); a theme assignment is consumed here.
                    ...drawerFocusIndicator(tokens),
                  }}
                >
                  {/* The pressed ink (non-Android): clipped by this
                      pill's own frame; color = the pressed state-layer
                      row (on-secondary-container in both states). */}
                  {IS_ANDROID
                    ? null
                    : ripple.ink(colors().pressed)}
                  {it().icon !== undefined
                    ? renderIconSlot(
                        selected()
                          ? (it().activeIcon ?? it().icon)
                          : it().icon,
                        tokens.icon.size(),
                        colors().icon,
                      )
                    : null}
                  {/* The label: the label-text TYPOGRAPHY row's derived
                      `type` aggregate, the selected one on the
                      active.labelText.weight row (label-large prominent);
                      single line, truncates (hub label guidelines). */}
                  <Text
                    numberOfLines={1}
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
                      },
                    ]}
                  >
                    {it().label}
                  </Text>
                  {it().badge
                    ? <View style={{ flexShrink: 0 }}>{it().badge}</View>
                    : null}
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
  const w = props.width ?? tokens.container.width()
  return (
    <View
      role="tablist"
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
          ...endShape(tokens),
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
            <DrawerContent {...props} />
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
    enter: panelEnter(w),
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
      panel.translateX.spring(0, {
        ...springPresetFrom(md, 'defaultSpatial'),
        velocity: e.velocityX,
      })
    if (e.cancelled)
      return settle()
    const dragged = (e.valueX ?? 0) < -w * SWIPE_DISMISS_DISTANCE
    if (dragged || e.velocityX < -SWIPE_DISMISS_VELOCITY) {
      Keyboard.dismiss()
      props.onDismiss?.()
      return
    }
    settle()
  }

  // Exit bookkeeping (dialog.tsx's): `exiting` marks an exit in flight (a
  // re-open then replays the entrances); `seq` invalidates stale exits —
  // only the LATEST exit may report the unmount.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (open()) {
      seq.n++
      scrim.fadeIn() // re-targets an in-flight exit smoothly (one spring)
      if (exiting) {
        exiting = false
        void panel.play(panelEnter(w))
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      // Start the exit where the channel really is: a drag-to-close may
      // have left translateX part-way, and the keyframes would otherwise
      // jump it back to rest before sliding out. A plain close reads 0.
      const from = await panel.translateX.getValue()
      await Promise.all([
        panel.play(panelExit(w, from)),
        scrim.fadeOut(),
      ])
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !open())
        props.onExited()
    })()
  })

  return (
    <>
      <View
        /* The scrim: the ANDROIDX EXTENSION rows comp.navigationDrawer
           .scrim.{color,opacity} — md.sys.color.scrim @ 0.32 (androidx
           ScrimDefaults, ScrimTokens.ContainerOpacity); the hub's own scrim
           rows are deprecated (the old rows live in git history). */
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
        role="tablist"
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
            ...endShape(tokens),
            overflow: 'hidden',
          },
          panel.style,
          props.style,
        ]}
      >
        {props.children}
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
function panelEnter(width: number): import('nsh').MotionSpec {
  return {
    duration: ENTER_OVERLAY.duration,
    easing: ENTER_OVERLAY.easing,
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
 * pairing's timing. `from` is the translateX value to start from — a
 * drag-to-close may have left the channel part-way (0 = the resting
 * panel, the plain-close case).
 */
function panelExit(width: number, from = 0): import('nsh').MotionSpec {
  return {
    duration: EXIT_OVERLAY.duration,
    easing: EXIT_OVERLAY.easing,
    keyframes: {
      translateX: [
        from,
        offscreen(width),
      ],
    },
  }
}
