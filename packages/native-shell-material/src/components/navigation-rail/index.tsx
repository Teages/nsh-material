/**
 * MD3 Expressive navigation rail: the collapsed/expanded (and wide) destination
 * rail, vertical or horizontal items, with an optional dismissible modal.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-rail/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {NavigationRail.kt,WideNavigationRail.kt}
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {NavigationRailCollapsed,NavigationRailExpanded,NavigationRailVerticalItem,NavigationRailHorizontalItem}Tokens.kt
 *
 * Destination badges, the disabled state, arrow-key roving, the built-in menu
 * affordance (with a caller-supplied expanded glyph), the initial focus on the
 * menu, the caller's header or the first destination, and the modal layer are
 * implemented here. The narrowed remainder:
 *
 * UNIMPLEMENTED(behavior), narrowed (framework): predictive-back PROGRESS for
 * the modal rail — .../navigation-rail/guidelines.md "Predictive back only
 * applies to the modal expanded navigation rail". The modal now rides nsh's
 * Dialog: ModalHost.java:118-119 registers the plain OnBackInvokedCallback
 * (press only, no progress); only the nav stack's StackBox.java:285-290
 * receives predictive progress, and the TS BackHandler exposes press only.
 * The header FAB's collapsed→expanded extended-FAB transition
 * (.../navigation-rail/guidelines.md "the FAB should transition into an
 * extended FAB") runs through the caller's render callback: `header` accepts
 * `(state: { expanded }) => JSX.Element`, so the caller sizes its own FAB from
 * the rail's effective expansion. The rail's own width morphs on that same
 * surface (one LayoutAnimation; the inline collapsed and expanded presentations
 * are not two trees). The header stays caller-owned as in androidx
 * (`WideNavigationRail.kt:163-188/288-303` `header: (() -> Unit)?`);
 * a FAB slot is intentionally not the rail's.
 */

import type { Bounds, JSX, ViewRef } from 'nsh'
import type { IconSource } from '../../foundation/icon'
import type { TimingPairing } from '../../foundation/motion'
import type { AnimatedColor, ComponentTokenTree, StaticColor } from '../../foundation/token/component-tokens'

import type { BaseTheme } from '../../foundation/token/material-theme'
import type { NavigationRailTokenContract } from './tokens'
import {
  createMotion,
  effect,
  Keyboard,
  LayoutAnimation,
  platform,
  Scroll,
  setAccessibilityFocus,
  signal,
  Text,
  View,
  windowSize,
} from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { ModalSurface } from '../../foundation/modal-surface'
import { createSpringFade, enterOverlayFrom, exitOverlayFrom, layoutAnimationAllowed, noTransitionWhenReduced } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { rovingFocus } from '../../foundation/roving-focus'
import { springLayout, springTransition, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { BadgeSlot } from '../badge'
import {
  NAVIGATION_RAIL_TOKEN_NAME,
  NAVIGATION_RAIL_TOKENS,

} from './tokens'

export * from './tokens'

export type NavigationRailVariant = 'collapsed' | 'expanded'
export type NavigationRailWidth = 'narrow' | 'wide'
export type NavigationRailAlignment = 'top' | 'center' | 'bottom'
/**
 * ITEM orientation: "vertical" stacks the icon over the label (the
 * collapsed rail); "horizontal" places them side-by-side (the expanded
 * rail's md.comp.nav-rail.item.horizontal set). The RAIL itself always
 * runs vertically along the side of the layout (hub guidelines: "The
 * navigation rail should always run vertically … Don't make it
 * horizontal"; the token set's "horizontal" names the item, not the
 * rail — specs.md item-horizontal: "where elements are side-by-side").
 */
export type NavigationRailOrientation = 'vertical' | 'horizontal'
/**
 * An icon slot: a name from ./icon (sized + colored by the item) or a
 * caller-built element (escape hatch, owns its size and color).
 */
export type NavigationRailIcon = IconSource | JSX.Element

export interface NavigationRailItem {
  id: string
  label: string
  /**
   * Spoken destination name; defaults to the visible `label`. Use it when the
   * visible text is ambiguous (navigation-rail/accessibility.md: "When the
   * visible UI text is ambiguous, accessibility labels need to be more
   * descriptive").
   */
  accessibilityLabel?: string
  /** The destination icon: a name (recommended) or an element. */
  icon: NavigationRailIcon
  /**
   * Icon shown while SELECTED (the filled variant of the pair; hub
   * guidelines/a11y). Falls back to `icon`.
   */
  activeIcon?: NavigationRailIcon
  /**
   * Destination badge — navigation-rail/guidelines.md "In compact nav rails,
   * the badge is placed in the upper right corner of the icon. In expanded nav
   * rails, the badge should be placed next to the label text." Typically a
   * `<Badge pin …/>` (the element is built in the caller's items array, before
   * the host's BadgeSlot provider exists); the rail places it at the icon's
   * top-trailing corner when collapsed and beside the label when expanded. The
   * item is ONE element, so its spoken text is `badgeLabel`.
   */
  badge?: JSX.Element
  /**
   * The badge's SPOKEN text, composed into this item's ONE accessibility label
   * AFTER the destination name (badges/accessibility.md §Labeling elements:
   * "The accessibility label for a badge item will be read after its
   * navigation destination. Any numerical badges will have their number read,
   * while non-counting badges will simply announce New notification."). Feed
   * it `badgeAnnouncement({ count, dot, showZero, accessibilityLabel })` from
   * ../badge — "7", "999+", "New notification", or '' when the badge draws
   * nothing. Omitted or '' ⇒ the badge is decoration to screen readers.
   */
  badgeLabel?: string
  /**
   * The androidx `enabled: Boolean = true` channel (NavigationRail.kt:161-180):
   * "When `false`, this component will not respond to user input, and it will
   * appear visually disabled and disabled to accessibility services." The
   * token sets publish no disabled row; the content dims by androidx's
   * DisabledAlpha 0.38 (ColorScheme.kt:1544).
   */
  disabled?: boolean
}

export interface NavigationRailProps {
  /** The destinations, in order (3–7 per the hub guidelines). */
  items: NavigationRailItem[]
  /** The selected destination's id. */
  value: string
  /** Called with the pressed destination's id. */
  onChange?: (id: string) => void
  /**
   * Slot above the destinations — menu icon, FAB or logo (top-aligned
   * always, per the hub guidelines).
   *
   * A FUNCTION receives the rail's effective expansion
   * (`{ expanded: variant === 'expanded' }`; the responsive/modal overlays
   * never change `variant`) so the caller can run its own collapsed↔extended
   * FAB transition — guidelines.md: "the FAB should transition into an
   * extended FAB". The rail never owns the FAB: the header is caller-owned in
   * androidx too (WideNavigationRail.kt:163-188/288-303
   * `header: (() -> Unit)?`), so a FAB slot is intentionally not this API. The
   * callback is resolved PER RENDER (the returned JSX is created inside the
   * rail's render), so the caller's own signals track the variant; a plain
   * element is used as before. Placement and the `headerRef` focus order are
   * unchanged.
   */
  header?: JSX.Element | ((state: { expanded: boolean }) => JSX.Element)
  /**
   * The built-in header menu affordance (navigation-rail/guidelines.md "Use
   * the menu icon to transition between collapsed and expanded navigation
   * rails" / "The menu button can transition between the collapsed and expanded
   * navigation rails"). Renders above any caller `header` and reports the
   * toggle through `onClick`; the rail's `variant` stays caller-controlled
   * (the rail never silently takes over the header). Default label "Menu".
   *
   * `icon` defaults to 'menu'. `expandedIcon` is drawn instead when
   * `variant === 'expanded'` and it is supplied: the hub asks the expanded
   * rail's menu icon to "change to represent that it can be collapsed"
   * (.../navigation-rail/guidelines.md), but the repo icon set has no
   * collapse-specific glyph (no 'menu-open'), so the default is not changed
   * and a caller that wants the swap supplies its own icon (name, SVG data —
   * `IconSource`). The button also exposes `accessibilityState.expanded` from
   * the variant.
   */
  menu?: {
    label?: string
    icon?: IconSource
    expandedIcon?: IconSource
    onClick?: () => void
  }
  /**
   * The caller's own header element (FAB, menu or logo) for the initial focus
   * order: built-in menu → `headerRef` → first enabled destination
   * (.../navigation-rail/accessibility.md "Initial focus lands directly on the
   * first interactive item, whether it's the menu, the FAB, or the first
   * navigation item."). The caller creates the ref on the element it places in
   * `header`; the rail never invents a header and never takes the caller's
   * element over. Focused on the overlay's open only.
   *
   * Accepts a plain `ViewRef` or a getter for it: the caller's header element
   * mounts as part of the rail's render, so its node usually does not exist yet
   * when the caller builds the props — pass `() => headerNode` from the
   * element's `ref` callback (the same pattern as the dialog's
   * `initialFocus`).
   */
  headerRef?: ViewRef | (() => ViewRef | undefined)
  /**
   * "collapsed" (default — the recommended always-visible rail) or
   * "expanded" (220–360dp, side-by-side items; host `modal` in an
   * overlay yourself).
   */
  variant?: NavigationRailVariant
  /**
   * Collapsed width: "narrow" 80dp (default, the pre-rebuild geometry)
   * or "wide" 96dp.
   */
  width?: NavigationRailWidth
  /**
   * Expanded styling variant: standard (surface, level 0, corner none)
   * or modal (surface-container, level 2, corner large).
   */
  modal?: boolean
  /**
   * Group alignment of the destinations: "top" (default), "center"
   * ("On tablets, use center alignment" — hub guidelines) or "bottom"
   * (androidx WideNavigationRail's Arrangement.Vertical; the hub lists
   * only top/center, so bottom is recorded as an androidx extension).
   * The menu/FAB header stays top-aligned in every case (hub guidelines
   * "The menu icon and FAB should always be top-aligned").
   */
  alignment?: NavigationRailAlignment
  /**
   * ITEM orientation (default: "horizontal" when variant="expanded",
   * else "vertical" — the pre-wave mapping, kept backward compatible).
   * This is not the rail axis: the rail is always vertical (hub
   * guidelines); the horizontal set lays each item's icon and label
   * side-by-side inside that vertical rail.
   */
  orientation?: NavigationRailOrientation
  /**
   * Dismissible modal expanded rail: the rail renders as an overlay
   * above a scrim (md.comp.nav-rail.expanded.modal container rows).
   * `open` gates it; scrim taps and the native modal's Escape/back/swipe
   * attempts walk `onDismiss`; presses inside the rail select a destination
   * and never dismiss.
   */
  dismissible?: boolean
  /**
   * Dismissible modal / responsive compact: whether the overlay rail
   * shows. Dismissible defaults true (an open modal); responsive
   * defaults false (the compact class hides the rail until the caller's
   * menu trigger opens it).
   */
  open?: boolean
  /**
   * Dismissible modal / responsive compact: called on a scrim tap or the
   * native modal's Escape/back/swipe attempt (ModalSurface's onCancel), after
   * Keyboard.dismiss() — the dialog/drawer precedent.
   */
  onDismiss?: () => void
  /**
   * Responsive presentation from the M3 window size classes (read
   * reactively from windowSize().width, foundations/layout/breakpoints:
   * compact <600dp, medium 600–839dp, expanded ≥840dp): compact hides
   * the rail (the hub: compact windows use a navigation bar; a menu
   * trigger opens the modal overlay via `open`), medium shows the
   * collapsed rail, expanded shows the expanded rail.
   */
  responsive?: boolean
  /**
   * Always show item labels (default). When false, unselected labels
   * fade out (androidx NavigationRailItem's alwaysShowLabel).
   */
  alwaysShowLabel?: boolean
  /**
   * Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles).
   */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  /** Test id of the rail; each item gets `<testID>-<id>`. */
  testID?: string
  /**
   * Reports the rail surface's frame after each layout that changes it
   * (the standard measurement hook; the headless suite's only geometry
   * observable — used by the responsive/orientation tests).
   */
  onLayout?: (e: { bounds: Bounds }) => void
}

/**
 * Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ported ink.
 */
const IS_ANDROID = platform.os === 'android'

/**
 * The hub defines no rail bottom space; androidx pads the rail by its
 * NavigationRailVerticalPadding (4dp) — the recorded androidx addition.
 */
const RAIL_BOTTOM_PAD = 4

/**
 * Collapsed↔expanded width (guidelines.md Presentation: the rail's contents
 * expand to fill the space). Width is a layout frame, so it rides one
 * LayoutAnimation on the fast-spatial spring; labels that appear or leave
 * fade on fast-effects. The same config the FAB uses for its extended form,
 * kept local so this family does not import that one.
 */
function railWidthLayout(md: BaseTheme): import('nsh').LayoutAnimationConfig {
  const size = springLayout(springFrom(md, 'fastSpatial'))
  const fade = springLayout(springFrom(md, 'fastEffects'))
  return {
    duration: size.duration,
    update: { type: 'spring', springDamping: size.springDamping },
    create: {
      type: 'spring',
      springDamping: fade.springDamping,
      duration: fade.duration,
      property: 'opacity',
    },
    delete: {
      type: 'spring',
      springDamping: fade.springDamping,
      duration: fade.duration,
      property: 'opacity',
    },
  }
}
/** androidx ColorScheme.kt:1544 DisabledAlpha — the disabled content dim. */
const DISABLED_OPACITY = 0.38

/**
 * The colors of a rail item for a selection state + orientation, read from
 * the component token tree (md.comp.navRail.*). Exported because the
 * headless tests can only read TEXT spans (spanStyle) while icons and
 * indicators draw on Canvas/Views — the fixture binds probe Texts to this
 * same resolver; the CDP probe is the visual cross-check. Pure data resolution: call it inside JSX/computed when
 * it must be reactive. `tokens` is required — the component passes the tree it
 * bound in its body, the fixture binds its own (a context read belongs in a
 * component body, not a parameter default).
 *
 * The interaction rows are read PER SELECTION STATE for their color (the hub
 * prints them per state) while the OPACITY row is printed once, under the
 * active selection (`item.active.<state>.state-layer.opacity`) — it is an
 * interaction-state row and both selections read it.
 */
export function navigationRailItemColors(
  options: {
    selected: boolean
    orientation?: NavigationRailOrientation
  },
  tokens: ComponentTokenTree<NavigationRailTokenContract>,
): {
  /** The item icon's color (the static `Icon` paint). */
  icon: StaticColor
  /**
   * The label's Text color (animatable). The horizontal (expanded) item's
   * active label composes `item.active.icon.color` — androidx
   * `selectedTextColorStartIconPosition = ItemActiveIcon`; the hub publishes
   * no separate horizontal label row (recorded as the androidx addition).
   */
  label: AnimatedColor
  /**
   * The pill fill — STATIC: composited through `withAlpha(…, 0)` while
   * unselected.
   */
  indicator: StaticColor
  /**
   * The state-layer/ink base color (static): the selection state's PRESSED
   * row color, the same on-secondary-container in both states.
   */
  stateLayer: StaticColor
  /**
   * The pre-composited hover background (the hovered row's color at its
   * own opacity row).
   */
  hoverBackground: string
  /**
   * The pre-composited focus background (the focused row's color at its
   * own opacity row).
   */
  focusBackground: string
  /**
   * The native-ripple / ported-ink color: the pressed row's color at the
   * pressed opacity row.
   */
  ripple: string
} {
  const horizontal = options.orientation === 'horizontal'
  const active = tokens.item.active
  const inactive = tokens.item.inactive
  const row = options.selected ? active : inactive
  // The opacity rows live under the active selection; both states read them.
  const hovered = row.hovered.stateLayer.color()
  const focused = row.focused.stateLayer.color()
  const pressed = row.pressed.stateLayer.color()
  return {
    icon: options.selected
      ? active.icon.color()
      : inactive.icon.color(),
    label: options.selected
      ? horizontal
        ? active.icon.color()
        : active.labelText.color()
      : inactive.labelText.color(),
    // The pill's own color, drawn at alpha 0 while unselected (the alpha
    // fade carries the selection, like androidx's graphicsLayer).
    indicator: active.indicator.color(),
    stateLayer: pressed,
    hoverBackground: withAlpha(hovered, active.hovered.stateLayer.opacity()),
    focusBackground: withAlpha(focused, active.focused.stateLayer.opacity()),
    ripple: withAlpha(pressed, active.pressed.stateLayer.opacity()),
  }
}

/**
 * Renders an icon slot per the icon contract (name → sized + colored Icon;
 * element → untouched).
 */
function renderIconSlot(spec: NavigationRailIcon, size: number, color: string): JSX.Element {
  return isIconSource(spec)
    ? <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
    : spec
}

/**
 * The side destination rail of medium+ windows: collapsed (the
 * recommended always-visible rail) or expanded (standard / modal).
 *
 * Reactivity + press feedback: identical to Button (see its notes) —
 * colors resolve inside JSX, hover/focus are flat state layers on the
 * item cell, and the PRESSED indication is the ink (Android native
 * ripple, ported ink elsewhere).
 */
/**
 * Destination-group justification for an alignment (exported so the
 * headless tests can pin the bottom row — the engine exposes no child
 * bounds reads; the fixture's frame captions cover the widths). The
 * header stays OUTSIDE this group in every alignment.
 */
export function navigationRailJustifyContent(
  alignment: NavigationRailAlignment = 'top',
): 'flex-start' | 'center' | 'flex-end' {
  return alignment === 'bottom'
    ? 'flex-end'
    : alignment === 'center'
      ? 'center'
      : 'flex-start'
}

/**
 * The built-in header menu affordance (guidelines: "Use the menu icon to
 * transition between collapsed and expanded navigation rails"). It reports
 * the toggle through `menu.onClick`; the rail's `variant` stays
 * caller-controlled, so the button never silently takes over a caller header.
 * The 48dp icon button uses the rail's inactive item icon/state rows (the
 * token sets publish no header-icon row).
 */
function RailMenuButton(props: {
  menu: {
    label?: string
    icon?: IconSource
    expandedIcon?: IconSource
    onClick?: () => void
  }
  expanded: boolean
  tokens: ComponentTokenTree<NavigationRailTokenContract>
  testID?: string
  ref?: (node: ViewRef) => void
}) {
  const ripple = createRipple()
  const colors = () => navigationRailItemColors({ selected: false }, props.tokens)
  return (
    <View
      // Always a function: the compiler writes anything a ref is not (a
      // signal or a function) back into `props`, which is read-only.
      ref={node => props.ref?.(node)}
      role="button"
      accessibilityLabel={props.menu.label ?? 'Menu'}
      accessibilityState={{ expanded: props.expanded }}
      onPress={() => props.menu.onClick?.()}
      testID={props.testID}
      {...ripple.touchProps}
      android={{
        ripple: { color: colors().ripple, foreground: true },
      }}
      style={{
        width: 48,
        height: 48,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 24,
        overflow: 'hidden',
      }}
      hoverStyle={{ backgroundColor: colors().hoverBackground }}
      focusStyle={{ backgroundColor: colors().focusBackground }}
    >
      {IS_ANDROID
        ? null
        : ripple.ink(colors().stateLayer)}
      {renderIconSlot(
        props.expanded && props.menu.expandedIcon !== undefined
          ? props.menu.expandedIcon
          : (props.menu.icon ?? 'menu'),
        24,
        colors().icon,
      )}
    </View>
  )
}

/**
 * The rail: picks the presentation (inline vs dismissible/responsive
 * overlay) reactively, then mounts the matching surface. The inline
 * collapsed and expanded presentations are ONE surface so a variant change
 * morphs the width instead of swapping trees. The overlay mounts on its own
 * `<If>` and stays through its exit.
 */
export function NavigationRail(props: NavigationRailProps) {
  const responsive = props.responsive ?? false
  const dismissible = props.dismissible ?? false
  // Dismissible defaults open (a modal the caller just opened);
  // responsive defaults closed (compact is hidden until a menu trigger
  // sets `open`).
  const open = () => props.open ?? dismissible

  // M3 window size classes (foundations/layout/breakpoints): compact
  // <600dp, medium 600–839dp, expanded ≥840dp. Read ONLY inside JSX
  // accessors — the component body runs once at mount.
  const windowClass = (): 'compact' | 'medium' | 'expanded' => {
    const width = windowSize().width
    return width < 600
      ? 'compact'
      : width < 840
        ? 'medium'
        : 'expanded'
  }

  // The overlay presentation: an explicit dismissible modal, or the
  // responsive compact class (hidden until the caller's menu trigger
  // sets open). The inline presentation: the non-responsive rail, or
  // the responsive medium/expanded rail.
  const overlayEnabled = () => dismissible || (responsive && windowClass() === 'compact')
  const overlay = () => overlayEnabled() && open()
  const inline = () => !overlayEnabled() && (!responsive || windowClass() !== 'compact')
  // The overlay stays mounted through its exit (see the `<If>` below).
  const overlayMounted = signal(false)
  effect(() => {
    if (overlay())
      overlayMounted.set(true)
  })
  // One dismissal path for the family's scrim press AND the native modal's
  // Escape/back/swipe attempts (ModalSurface's onCancel). The overlay's own
  // scrim is a sibling inside the native popup, so a press inside the rail
  // never reaches it and needs no pressable container.
  const dismiss = () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }
  const expandedInline = () =>
    responsive
      ? windowClass() === 'expanded'
      : (props.variant ?? 'collapsed') === 'expanded'
  // Item orientation changes with the presentation only through its
  // variant default (expanded → horizontal items); an explicit
  // `orientation` prop wins in the surface.
  const inlineOrientation = (): NavigationRailOrientation | undefined => props.orientation

  return (
    <>
      {/* The modal overlay mounts when its presentation appears and stays
          mounted until its exit finishes (the overlay reports via
          `onExited`) — the unmount decision lives with the motions, so a
          dismiss always animates out (navigation-drawer's modal
          bookkeeping). */}
      <If when={overlayMounted()}>
        <ModalSurface
          open={overlayMounted()}
          onDismissAttempt={dismiss}
          placement="side-start"
        >
          <NavigationRailOverlay
            {...props}
            shown={overlay()}
            onExited={() => overlayMounted.set(false)}
          />
        </ModalSurface>
      </If>
      <If when={inline()}>
        <NavigationRailSurface
          rail={props}
          variant={expandedInline()
            ? 'expanded'
            : 'collapsed'}
          orientation={inlineOrientation()}
        />
      </If>
    </>
  )
}

interface SurfaceProps {
  rail: NavigationRailProps
  variant: NavigationRailVariant
  orientation?: NavigationRailOrientation
  /** Overlay rails ride the modal surface rows regardless of `modal`. */
  modalSurface?: boolean
  /** The overlay presentation (absolute dock above the scrim). */
  overlay?: boolean
  /** The slide motion's animated style (the overlay's panel enter/exit). */
  panelStyle?: any
}

/**
 * The rail surface: collapsed (vertical items) or expanded
 * (horizontal items by default), standard or modal. `variant` is read
 * inside accessors so one mounted surface can morph when it changes.
 */
function NavigationRailSurface(props: SurfaceProps) {
  /**
   * The rail's own component tokens (md.comp.navRail.*), bound to the
   * nearest theme. Bound here, in the body, because a context lookup happens
   * once; an UNREGISTERED rail still renders (the defaults live in the
   * definition). Every geometry/color/motion read below happens inside a JSX
   * expression, so a theme change re-resolves it.
   */
  const tokens = useCompTokens<NavigationRailTokenContract>(
    NAVIGATION_RAIL_TOKEN_NAME,
    NAVIGATION_RAIL_TOKENS,
  )
  // The reading scope for the item indicator transitions and the width spring.
  const md = useMaterialTheme()
  const rail = props.rail
  // Read on every access: the inline surface stays mounted across a
  // collapsed↔expanded change so the width can morph.
  const variant = () => props.variant
  const orientation = (): NavigationRailOrientation =>
    props.orientation ?? (variant() === 'expanded'
      ? 'horizontal'
      : 'vertical')
  const horizontalItems = () => orientation() === 'horizontal'
  // The horizontal item set needs the expanded container's 220–360dp
  // box; orientation="horizontal" therefore selects it even when
  // variant="collapsed" (the token set is the item set of the expanded
  // rail, specs.md item-horizontal).
  const expandedContainer = () => variant() === 'expanded' || horizontalItems()
  const width = rail.width ?? 'narrow'
  const modal = () => props.modalSurface === true || (expandedContainer() && (rail.modal ?? false))
  const alignment = rail.alignment ?? 'top'
  const alwaysShowLabel = rail.alwaysShowLabel ?? true
  /**
   * The caller's header, resolved when the surface renders: a render callback
   * gets the rail's EFFECTIVE expansion (`variant === 'expanded'`) so the
   * caller can transition its own FAB (guidelines.md: "the FAB should
   * transition into an extended FAB"). The returned element is created inside
   * this render, so the caller's signals (its extended-FAB state) track
   * normally. Contents are caller-owned — androidx also leaves the header to
   * the caller (WideNavigationRail.kt:163-188/288-303
   * `header: (() -> Unit)?`), so the rail has no FAB state of its own.
   */
  const headerNode = () =>
    typeof rail.header === 'function'
      ? rail.header({ expanded: variant() === 'expanded' })
      : rail.header
  // Announce the width change BEFORE the commit lands (the FAB's expanded
  // pattern): a layout-animation command leads the batch it lands in.
  let prevVariant = props.variant
  effect(() => {
    const next = props.variant
    if (next === prevVariant)
      return
    prevVariant = next
    if (layoutAnimationAllowed())
      LayoutAnimation.configureNext(railWidthLayout(md))
  })
  /**
   * Initial focus (navigation-rail/accessibility.md §Initial focus): the
   * overlay focuses the built-in menu when present, else the caller's own
   * header element (`headerRef` — the FAB/menu the caller placed in `header`),
   * else the first enabled destination: "Initial focus lands directly on the
   * first interactive item, whether it's the menu, the FAB, or the first
   * navigation item. From the FAB or menu, Tab brings the person to the
   * navigation items."
   */
  // The destinations are ONE Tab stop (foundation/roving-focus): the arrows
  // move the keyboard focus between them (hub accessibility "Tab / Arrows |
  // Navigate between interactive elements"), Enter/Space press the focused
  // row (the focus-only contract — the selection stays the caller's value),
  // and a disabled destination is skipped. The group's stop is the first
  // enabled destination — the hub's "first navigation item" entry.
  // The arrow's destination. While the focus is outside the group the shared
  // helper follows `initial`; pinning it to the item the arrow just chose
  // keeps a dropped focus() from snapping the stop back to the first item.
  const keyboardStop = signal(-1)
  const roving = rovingFocus({
    count: () => rail.items.length,
    orientation: 'vertical',
    disabled: index => rail.items[index]?.disabled === true,
    initial: () => keyboardStop(),
  })
  /** Item nodes by index, so a dropped focus() can be retried once the stop exists. */
  const itemNodes: (ViewRef | undefined)[] = []
  const firstEnabledId = () => {
    const index = roving.active()
    return index >= 0
      ? rail.items[index]?.id
      : undefined
  }
  // Initial focus (accessibility.md §Initial focus: "Initial focus lands
  // directly on the first interactive item, whether it's the menu, the FAB,
  // or the first navigation item"): the family-owned menu when present, else
  // the caller's `headerRef` (the header element the caller built), else the
  // first enabled destination. Both channels: the screen-reader focus and the
  // keyboard focus (the native layer does not auto-focus).
  let menuNode: ViewRef | undefined
  let firstItem: ViewRef | undefined
  let focusedInitial = false
  const headerRefNode = () =>
    typeof rail.headerRef === 'function'
      ? rail.headerRef()
      : rail.headerRef
  effect(() => {
    if (!props.overlay || focusedInitial)
      return
    const node = menuNode ?? headerRefNode() ?? firstItem
    if (node === undefined)
      return
    focusedInitial = true
    setAccessibilityFocus(node)
    node.focus()
  })
  // The container rows of the selected presentation (both geometry and the
  // modal-only fill/elevation/shape).
  const containerColor = () =>
    expandedContainer() && modal()
      ? tokens.expanded.modal.container.color()
      : expandedContainer()
        ? tokens.expanded.container.color()
        : tokens.collapsed.container.color()
  const containerElevation = () =>
    expandedContainer() && modal()
      ? tokens.expanded.modal.container.elevation().boxShadow
      : expandedContainer()
        ? tokens.expanded.container.elevation().boxShadow
        : tokens.collapsed.container.elevation().boxShadow
  const containerRadius = () => {
    if (expandedContainer() && modal()) {
      return cornerRadiusFrom(
        md,
        tokens.expanded.modal.container.shape(),
        tokens.expanded.container.width.minimum(),
      )
    }
    if (expandedContainer()) {
      return cornerRadiusFrom(
        md,
        tokens.expanded.container.shape(),
        tokens.expanded.container.width.minimum(),
      )
    }
    return cornerRadiusFrom(
      md,
      tokens.collapsed.container.shape(),
      width === 'wide'
        ? tokens.collapsed.container.width()
        : tokens.collapsed.narrow.container.width(),
    )
  }
  /**
   * Modal overlay docks on the start edge. The large corner applies to the
   * edge facing the content; the leading corners stay square so the scrim
   * does not show through the window corner (specs.md modal container shape).
   * LTR assumed — RTL mirroring is a framework gap, same as the drawer.
   */
  const containerShape = () => {
    const radius = containerRadius()
    if (!props.overlay)
      return { borderRadius: radius }
    return {
      borderTopLeftRadius: 0,
      borderBottomLeftRadius: 0,
      borderTopRightRadius: radius,
      borderBottomRightRadius: radius,
    }
  }

  return (
    <View
      role="tablist"
      testID={rail.testID}
      onLayout={rail.onLayout}
      class={rail.class}
      // No pressable container on the overlay: a pressable role="tablist"
      // root is ONE accessibility element on iOS and would hide the
      // destinations. The scrim is a SIBLING, so a press inside the rail
      // never reaches it anyway.
      style={[
        {
          ...(expandedContainer()
            ? {
                // `null` clears a collapsed `width` (undefined leaves the
                // previous value). The 220–360 range is the min/max pair.
                width: null,
                minWidth: tokens.expanded.container.width.minimum(),
                maxWidth: tokens.expanded.container.width.maximum(),
              }
            : {
                width:
                  width === 'wide'
                    ? tokens.collapsed.container.width()
                    : tokens.collapsed.narrow.container.width(),
                minWidth: null,
                maxWidth: null,
              }),
          ...(props.overlay
            ? {
                position: 'absolute',
                left: 0,
                top: 0,
                bottom: 0,
                zIndex: 50,
              }
            : {}),
          ...props.panelStyle,
          alignSelf: 'stretch',
          paddingTop: expandedContainer()
            ? tokens.expanded.topSpace()
            : tokens.collapsed.topSpace(),
          paddingBottom: RAIL_BOTTOM_PAD,
          // The expanded MODAL surface swaps the container fill to the
          // modal.container.color token (surface-container); the standard
          // fills are surface.
          backgroundColor: containerColor(),
          // The published elevation ROW (level0 standard / level2 modal) and
          // shape row, both consumed through their nsh channels.
          ...(containerElevation()
            ? { boxShadow: containerElevation() ?? undefined }
            : {}),
          ...containerShape(),
          alignItems: 'center',
          overflow: 'hidden',
        },
        rail.style,
      ]}
    >
      {/* Header (menu / FAB / logo) — always top-aligned (hub guidelines);
           the header-space-minimum row gaps it from the destinations. The
           family-owned menu sits above the caller's header; the caller keeps
           full control of its own header. A nested FAB sets alignSelf
           flex-start, which would pin it to the rail's leading edge; the
           inner row centers it on the icon column while collapsed. */}
      {(() => {
        const header = headerNode()
        if (rail.menu == null && header == null)
          return null
        const expanded = variant() === 'expanded'
        return (
          <View
            style={{
              alignSelf: 'stretch',
              alignItems: expanded
                ? 'flex-start'
                : 'center',
              paddingLeft: expanded
                ? tokens.item.horizontal.fullWidth.leadingSpace()
                : 0,
              rowGap: tokens.item.headerSpaceMinimum(),
              marginBottom: tokens.item.headerSpaceMinimum(),
            }}
          >
            {rail.menu != null
              ? (
                  <RailMenuButton
                    ref={node => (menuNode = node)}
                    menu={rail.menu}
                    expanded={expanded}
                    tokens={tokens}
                    testID={rail.testID
                      ? `${rail.testID}-menu`
                      : undefined}
                  />
                )
              : null}
            {header != null
              ? (
                  <View
                    style={{
                      alignSelf: expanded
                        ? 'flex-start'
                        : 'stretch',
                      flexDirection: 'row',
                      justifyContent: expanded
                        ? 'flex-start'
                        : 'center',
                    }}
                  >
                    {header}
                  </View>
                )
              : null}
          </View>
        )
      })()}
      {/* Destinations scroll when a header (FAB) pushes the last item past
          the rail. The page's scrolling rule keeps destinations fixed while
          the BODY scrolls; overflow inside the rail itself must stay
          reachable (guidelines.md Behavior). minHeight 0 lets the flex child
          shrink on the web, where the default minimum is the content size. */}
      <Scroll
        scrollbar={false}
        style={{
          alignSelf: 'stretch',
          flex: 1,
          minHeight: 0,
        }}
        contentStyle={{
          flexGrow: 1,
          alignItems: 'stretch',
          justifyContent: navigationRailJustifyContent(alignment),
          rowGap: expandedContainer()
            ? tokens.expanded.betweenItemSpace()
            : tokens.collapsed.item.verticalSpace(),
        }}
      >
        <Each of={rail.items} key={item => item.id}>
          {(item, index) => {
            // Per-row state — runs once per row; rows persist across
            // selection changes, so the ripple instance and the accessor
            // closures live for the row's lifetime (segmented-button
            // precedent).
            const ripple = createRipple()
            const selected = () => rail.value === item().id
            const disabled = () => item().disabled === true
            const rovingItem = roving.itemProps(index())
            const colors = () =>
              navigationRailItemColors(
                {
                  selected: selected(),
                  orientation: horizontalItems()
                    ? 'horizontal'
                    : 'vertical',
                },
                tokens,
              )
            /**
             * The item is ONE element (role tab): a badge's spoken text joins
             * its name AFTER the destination — badges/accessibility.md
             * §Labeling elements: "The accessibility label for a badge item
             * will be read after its navigation destination."
             */
            const accessibilityName = () => {
              const name = item().accessibilityLabel ?? item().label
              const badge = item().badge !== undefined
                ? (item().badgeLabel ?? '')
                : ''
              return badge === ''
                ? name
                : `${name}, ${badge}`
            }
            /**
             * The collapsed badge anchor: the icon's top-trailing corner
             * (guidelines "In compact nav rails, the badge is placed in the
             * upper right corner of the icon").
             */
            const iconWithBadge = (source: NavigationRailIcon, size: number, color: string) => {
              const icon = renderIconSlot(source, size, color)
              if (item().badge === undefined)
                return icon
              return (
                <View
                  style={{
                    position: 'relative',
                    width: size,
                    height: size,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {icon}
                  <View
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                  >
                    <BadgeSlot>{item().badge}</BadgeSlot>
                  </View>
                </View>
              )
            }

            return (
              <View
                ref={(node: ViewRef) => {
                  rovingItem.ref(node)
                  itemNodes[index()] = node
                  if (item().id === firstEnabledId())
                    firstItem = node
                }}
                role="tab"
                accessibilityLabel={accessibilityName()}
                accessibilityState={{
                  selected: selected(),
                  disabled: disabled(),
                }}
                disabled={disabled()}
                focusable={roving.isStop(index())}
                testID={rail.testID
                  ? `${rail.testID}-${item().id}`
                  : item().id}
                onPress={() => {
                  if (!disabled())
                    rail.onChange?.(item().id)
                }}
                onFocus={rovingItem.onFocus}
                onBlur={() => {
                  const from = index()
                  const target = roving.active()
                  // Pin the stop before the shared helper treats the blur as
                  // "focus left the group" and walks back to the first item.
                  if (target !== from)
                    keyboardStop.set(target)
                  rovingItem.onBlur()
                  if (target === from)
                    return
                  // Web applies `focusable` in the commit after this turn.
                  // The helper's focus() in the same turn hits a node that is
                  // not a Tab stop yet, and the keyboard focus falls to the
                  // body (Enter then activates nothing). Retry once the stop
                  // exists.
                  setTimeout(() => {
                    itemNodes[target]?.focus()
                  }, 0)
                }}
                onTouchStart={(e) => {
                  if (!disabled())
                    ripple.touchProps.onTouchStart(e)
                }}
                onPressDown={(e) => {
                  if (!disabled())
                    ripple.touchProps.onPressDown(e)
                }}
                onPressUp={() => {
                  if (!disabled())
                    ripple.touchProps.onPressUp()
                }}
                onLayout={ripple.touchProps.onLayout}
                android={{
                  ripple: {
                    // The pressed row's color at its OWN opacity row.
                    color: colors().ripple,
                    foreground: true,
                  },
                }}
                style={[
                  horizontalItems()
                    ? {
                        // The full-width row (target-area rule); the
                        // 56dp indicator pill hugs the content inside. The
                        // row height is item.short.container.height (the
                        // horizontal set publishes no separate height).
                        width: '100%',
                        minHeight: tokens.item.short.container.height(),
                        paddingLeft: tokens.item.horizontal.fullWidth.leadingSpace(),
                        paddingRight: tokens.item.horizontal.fullWidth.trailingSpace(),
                        alignItems: 'center',
                        borderRadius: cornerRadiusFrom(
                          md,
                          tokens.item.container.shape(),
                          tokens.item.short.container.height(),
                        ),
                        overflow: 'hidden',
                      }
                    : {
                        width: '100%',
                        minHeight: tokens.item.container.height(),
                        paddingTop: tokens.item.container.verticalSpace(),
                        paddingBottom: tokens.item.container.verticalSpace(),
                        alignItems: 'center',
                        justifyContent: 'center',
                        rowGap: tokens.item.vertical.iconLabelSpace(),
                        borderRadius: cornerRadiusFrom(
                          md,
                          tokens.item.container.shape(),
                          tokens.item.container.height(),
                        ),
                        overflow: 'hidden',
                      },
                  // androidx DisabledAlpha 0.38 (ColorScheme.kt:1544): the
                  // token sets publish no disabled row, so the content dims.
                  disabled()
                    ? { opacity: DISABLED_OPACITY }
                    : null,
                ]}
                hoverStyle={{
                  backgroundColor: colors().hoverBackground,
                }}
                focusStyle={{
                  backgroundColor: colors().focusBackground,
                }}
              >
                {/* The pressed ink (non-Android): clipped by this cell's
                    own frame; color = the item's state-layer color,
                    selection-aware (on-secondary-container in both
                    states, per the expressive rows). */}
                {IS_ANDROID
                  ? null
                  : ripple.ink(colors().stateLayer)}
                {horizontalItems()
                  ? (
                /* Expanded item: the indicator hugs icon + label
                     (hub guidelines) and fades on the alpha spring;
                     content colors switch per selection. */
                      <View
                        style={{
                          alignSelf: 'flex-start',
                          height: tokens.item.horizontal.activeIndicator.height(),
                          maxWidth: '100%',
                          flexDirection: 'row',
                          alignItems: 'center',
                          columnGap: tokens.item.horizontal.iconLabelSpace(),
                          paddingLeft: tokens.item.activeIndicator.leadingSpace(),
                          paddingRight: tokens.item.activeIndicator.trailingSpace(),
                          borderRadius: cornerRadiusFrom(
                            md,
                            tokens.item.activeIndicator.shape(),
                            tokens.item.horizontal.activeIndicator.height(),
                          ),
                          backgroundColor: selected()
                            ? colors().indicator
                            : withAlpha(colors().indicator, 0),
                          transitionProperty: 'backgroundColor',
                          ...springTransition(springFrom(md, 'defaultEffects'), bezierFrom(md, 'standard')),
                        }}
                      >
                        {renderIconSlot(
                          selected()
                            ? (item().activeIcon ?? item().icon)
                            : item().icon,
                          tokens.item.icon.size(),
                          colors().icon,
                        )}
                        <Text
                          style={[
                            tokens.item.horizontal.labelText.type(),
                            { color: colors().label },
                          ]}
                        >
                          {item().label}
                        </Text>
                        {/* Expanded badge: beside the label text (guidelines
                            "In expanded nav rails, the badge should be placed
                            next to the label text"). The shared BadgeSlot
                            pins the caller's pre-built badge to this anchor's
                            corner; its own subtree is hidden because the
                            item's name already carries `badgeLabel`. */}
                        {item().badge !== undefined
                          ? (
                              <View style={{ position: 'relative', width: 24, height: 24 }}>
                                <View
                                  accessibilityElementsHidden
                                  importantForAccessibility="no-hide-descendants"
                                >
                                  <BadgeSlot>{item().badge}</BadgeSlot>
                                </View>
                              </View>
                            )
                          : null}
                      </View>
                    )
                  : (
                /* Collapsed item: the 56×32 pill area with the icon
                      centered on it. The pill scales from the icon's
                      width to the full pill about its center (the hub's
                      "expands from the center of the icon") while the
                      fill fades on the alpha spring — see the header's
                      engine note (no native width transition). */
                      <View
                        style={{
                          width: tokens.item.vertical.activeIndicator.width(),
                          height: tokens.item.vertical.activeIndicator.height(),
                          // md.comp.nav-rail.item.vertical.{leading,trailing}-space
                          // = the pill's internal icon spaces (24 + 16 + 16 = the
                          // 56dp published width).
                          paddingLeft: tokens.item.vertical.leadingSpace(),
                          paddingRight: tokens.item.vertical.trailingSpace(),
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <View
                          accessibilityElementsHidden
                          style={{
                            pointerEvents: 'none',
                            position: 'absolute',
                            left: 0,
                            top: 0,
                            right: 0,
                            bottom: 0,
                            borderRadius: cornerRadiusFrom(
                              md,
                              tokens.item.activeIndicator.shape(),
                              tokens.item.vertical.activeIndicator.height(),
                            ),
                            transform: [
                              {
                                scaleX: selected()
                                  ? 1
                                  : tokens.item.icon.size()
                                    / tokens.item.vertical.activeIndicator.width(),
                              },
                            ],
                            transitionProperty: 'transform',
                            ...springTransition(springFrom(md, 'fastSpatial'), bezierFrom(md, 'standard')),
                            // The indicator's width morph is spatial.
                            ...noTransitionWhenReduced(),
                          }}
                        >
                          <View
                            style={{
                              position: 'absolute',
                              left: 0,
                              top: 0,
                              right: 0,
                              bottom: 0,
                              borderRadius: cornerRadiusFrom(
                                md,
                                tokens.item.activeIndicator.shape(),
                                tokens.item.vertical.activeIndicator.height(),
                              ),
                              backgroundColor: selected()
                                ? colors().indicator
                                : withAlpha(colors().indicator, 0),
                              transitionProperty: 'backgroundColor',
                              ...springTransition(springFrom(md, 'defaultEffects'), bezierFrom(md, 'standard')),
                            }}
                          />
                        </View>
                        {iconWithBadge(
                          selected()
                            ? (item().activeIcon ?? item().icon)
                            : item().icon,
                          tokens.item.icon.size(),
                          colors().icon,
                        )}
                      </View>
                    )}
                {horizontalItems()
                  ? null
                  : (
                /* Label — label-medium under the pill; alwaysShowLabel
                      false fades unselected labels (positions stay put,
                      a recorded deviation from androidx's re-centering). */
                      <View
                        style={{
                          opacity: alwaysShowLabel || selected()
                            ? 1
                            : 0,
                          transitionProperty: 'opacity',
                          ...springTransition(springFrom(md, 'defaultEffects'), bezierFrom(md, 'standard')),
                        }}
                      >
                        <Text
                          style={[
                            tokens.item.vertical.labelText.type(),
                            { color: colors().label },
                          ]}
                        >
                          {item().label}
                        </Text>
                      </View>
                    )}
              </View>
            )
          }}
        </Each>
      </Scroll>
    </View>
  )
}

/**
 * The dismissible modal overlay: scrim + the expanded modal rail. Mounted
 * when the presentation appears and kept through the exit (the presenter's
 * `overlayMounted`; the overlay reports via `onExited`), so the Escape
 * binding lives exactly as long as the modal does and a dismiss always
 * animates out. The motions mirror navigation-drawer's modal: the scrim
 * fades on one default-effects spring (androidx's ScrimDefaults, scrim @
 * 32%; the hub nav-rail sets define no scrim row) and the surface slides
 * in from the start edge on the enter/exit screen pairings — a re-show
 * during an exit re-targets the scrim spring and replays the slide's
 * keyframes from rest (the drawer's approximation).
 */
function NavigationRailOverlay(props: NavigationRailProps & {
  /** The presentation phase (the presenter's `overlay()`); drives both motions. */
  shown: boolean
  /** Reports the finished exit (the presenter unmounts then). */
  onExited: () => void
}) {
  /**
   * The rail's own component tokens (md.comp.navRail.*) — the scrim color is
   * the androidx-extension leaf (scrim @ 0.32).
   */
  const tokens = useCompTokens<NavigationRailTokenContract>(
    NAVIGATION_RAIL_TOKEN_NAME,
    NAVIGATION_RAIL_TOKENS,
  )
  // The reading scope for the scrim and slide pairings.
  const md = useMaterialTheme()
  // The scrim: one opacity spring on the default-effects token (see
  // createSpringFade; NOT the enter/exit screen pairings, which snap an
  // opacity) — fadeIn/fadeOut re-target an in-flight fade smoothly.
  const scrim = createSpringFade('defaultEffects', md)
  // The surface's slide: the modal dock stretches between the expanded
  // container's width rows, so the widest one parks it fully off the
  // start edge (the drawer's frozen-width approximation).
  const w = tokens.expanded.container.width.maximum()
  const panel = createMotion({
    enter: railPanelEnter(enterOverlayFrom(md), w),
  })

  // Exit bookkeeping (dialog.tsx's): `exiting` marks an exit in flight (a
  // re-show replays the slide); `seq` invalidates stale exits — only the
  // LATEST exit may report the unmount. The scrim's fadeIn re-targets an
  // in-flight fade-out on one spring.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (props.shown) {
      seq.n++
      scrim.fadeIn()
      if (exiting) {
        exiting = false
        void panel.play(railPanelEnter(enterOverlayFrom(md), w))
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      // Start the slide where the channel really is (0 for a plain close).
      const from = await panel.translateX.getValue()
      await Promise.all([
        panel.play(railPanelExit(exitOverlayFrom(md), w, from)),
        scrim.fadeOut(),
      ])
      // Only the latest exit unmounts, and only while still dismissed.
      if (s === seq.n && !props.shown)
        props.onExited()
    })()
  })
  // Escape/back/swipe are the native modal layer's attempts (ModalSurface's
  // onCancel → the family's one dismiss); the overlay itself owns only the
  // scrim press, so there is no hand-rolled global listener here.

  return (
    <>
      <View
        testID={props.testID
          ? `${props.testID}-scrim`
          : undefined}
        role={props.onDismiss
          ? 'button'
          : undefined}
        accessibilityLabel={props.onDismiss
          ? 'Dismiss navigation rail'
          : undefined}
        focusable={false}
        accessibilityElementsHidden={props.onDismiss
          ? undefined
          : true}
        importantForAccessibility={props.onDismiss
          ? undefined
          : 'no-hide-descendants'}
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
            zIndex: 49,
            backgroundColor: tokens.scrim.color(),
          },
          scrim.style,
        ]}
        onPress={() => {
          Keyboard.dismiss()
          props.onDismiss?.()
        }}
      />
      <NavigationRailSurface
        rail={props}
        variant="expanded"
        modalSurface
        overlay
        panelStyle={panel.style}
      />
    </>
  )
}

/**
 * The overlay surface's slide-in: from off the start edge to rest, at the
 * enter screen pairing's timing (navigation-drawer's modal slide; the rail
 * docks at `left: 0`, so the park is the negative width).
 */
function railPanelEnter(timing: TimingPairing, width: number): import('nsh').MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      translateX: [
        -width,
        0,
      ],
    },
  }
}

/**
 * The overlay surface's slide-out: back past the start edge, starting from
 * `from` — a re-show may have left the channel part-way (0 = the resting
 * dock, the plain-dismiss case).
 */
function railPanelExit(timing: TimingPairing, width: number, from = 0): import('nsh').MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      translateX: [
        from,
        -width,
      ],
    },
  }
}
