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
 * UNIMPLEMENTED(component): the destination badge slot —
 * .agents/skills/material-design/references/components/badges/guidelines.md
 * "Badges are most commonly used within other components, such as navigation
 * bar, navigation rail, app bars, and tabs" / navigation-rail/guidelines.md
 * "In compact nav rails, the badge is placed in the upper right corner of the
 * icon. In expanded nav rails, the badge should be placed next to the label
 * text." (deferred to the post-scan backfill: add `BadgeSlot` on the icon for
 * collapsed and next to the label for expanded, and compose
 * `badgeAnnouncement(...)` into this item's ONE accessibility label after the
 * destination label with the shared `badgeLabel` item prop).
 * UNIMPLEMENTED(component): the disabled destination state channel —
 * .agents/skills/material-3/references/androidx-material3/NavigationRail.kt
 * `enabled: Boolean = true` / "When `false`, this component will not respond to
 * user input, and it will appear visually disabled and disabled to
 * accessibility services." (the rail page and its token sets document no
 * disabled row; androidx applies `unselected color @ DisabledAlpha = 0.38` from
 * ColorScheme.kt. Deferred to the post-scan backfill: prop +
 * accessibilityState.disabled + press gating + the 38% content treatment
 * together).
 * UNIMPLEMENTED(behavior): initial focus on a header menu/FAB when present —
 * .../navigation-rail/accessibility.md "Initial focus lands directly on the
 * first interactive item, whether it's the menu, the FAB, or the first
 * navigation item" (the overlay focuses the first destination; the header is
 * an arbitrary caller slot with no ref channel).
 * UNIMPLEMENTED(behavior): arrow-key focus movement between destinations —
 * .../navigation-rail/accessibility.md "Tab / Arrows | Navigate between
 * interactive elements" (items are separate Tab stops; no roving focus).
 * UNIMPLEMENTED(component): the menu button that toggles collapsed ↔ expanded —
 * .../navigation-rail/guidelines.md "Use the menu icon to transition between
 * collapsed and expanded navigation rails" (the header is a caller slot; the
 * rail does not own the expanded state).
 * UNIMPLEMENTED(behavior): modal rail background inert/focus trap —
 * .../navigation-rail/guidelines.md "The modal configuration overlaps the body
 * content" (the overlay is a z-50 View instead of nsh's `Dialog`; the page
 * behind stays in the accessibility tree and Tab order).
 * UNIMPLEMENTED(behavior): predictive-back progress for the modal expanded rail —
 * .../navigation-rail/guidelines.md "Predictive back only applies to the modal
 * expanded navigation rail" (the custom surface listens through `BackHandler`
 * only; nsh's predictive-back integration belongs to its native `Dialog`/
 * NavStack, not a z-50 View; platform limitation for this surface).
 * UNIMPLEMENTED(behavior): the header FAB's collapsed→expanded extended-FAB
 * transition — .../navigation-rail/guidelines.md "the FAB should transition
 * into an extended FAB" (the header element is caller-owned; no FAB mode channel).
 */

import type { Bounds, JSX, ViewRef } from 'nsh'
import type { IconSource } from '../../foundation/icon'
import type { TimingPairing } from '../../foundation/motion'

import type { AnimatedColor, ComponentTokenTree, StaticColor } from '../../foundation/token/component-tokens'
import type { NavigationRailTokenContract } from './tokens'
import {
  cleanup,
  createMotion,
  effect,
  Keyboard,
  keymap,
  platform,
  setAccessibilityFocus,
  signal,
  Text,
  View,
  windowSize,
} from 'nsh'
import { BackHandler } from 'nsh/mobile'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { createSpringFade, enterOverlayFrom, exitOverlayFrom, noTransitionWhenReduced } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { springTransition, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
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
   */
  header?: JSX.Element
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
   * `open` gates it; scrim taps and Escape walk `onDismiss`; presses
   * inside the rail select a destination and never dismiss.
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
   * Dismissible modal / responsive compact: called on a scrim tap or
   * Escape, after Keyboard.dismiss() — the dialog/drawer precedent.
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
 * The rail: picks the presentation (inline vs dismissible/responsive
 * overlay) reactively, then mounts the matching surface. The surface's
 * body runs only when its `<If>` mounts it, so every structural read
 * (variant, container set, orientation) happens at the right time and
 * follows responsive width-class changes by remounting.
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
        <NavigationRailOverlay
          {...props}
          shown={overlay()}
          onExited={() => overlayMounted.set(false)}
        />
      </If>
      <If when={inline() && !expandedInline()}>
        <NavigationRailSurface
          rail={props}
          variant="collapsed"
          orientation={inlineOrientation()}
        />
      </If>
      <If when={inline() && expandedInline()}>
        <NavigationRailSurface
          rail={props}
          variant="expanded"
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
 * (horizontal items by default), standard or modal. Structural props
 * bind here, when the presenting `<If>` mounts it.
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
  // The reading scope for the item indicator transitions.
  const md = useMaterialTheme()
  const rail = props.rail
  const variant = props.variant
  const orientation = props.orientation ?? (variant === 'expanded'
    ? 'horizontal'
    : 'vertical')
  const horizontalItems = orientation === 'horizontal'
  // The horizontal item set needs the expanded container's 220–360dp
  // box; orientation="horizontal" therefore selects it even when
  // variant="collapsed" (the token set is the item set of the expanded
  // rail, specs.md item-horizontal).
  const expandedContainer = variant === 'expanded' || horizontalItems
  const width = rail.width ?? 'narrow'
  const modal = props.modalSurface === true || (expandedContainer && (rail.modal ?? false))
  const alignment = rail.alignment ?? 'top'
  const alwaysShowLabel = rail.alwaysShowLabel ?? true
  const header = rail.header
  /**
   * Initial focus (navigation-rail/accessibility.md §Initial focus): the overlay
   * focuses the first interactive destination. The header menu/FAB cannot be
   * reached from this API when it is present (see the placeholder at the top);
   * the first destination is always a valid stop.
   */
  const firstItemId = () => rail.items[0]?.id
  let firstItem: ViewRef | undefined
  let focusedFirst = false
  effect(() => {
    if (!props.overlay || focusedFirst || firstItem === undefined)
      return
    focusedFirst = true
    setAccessibilityFocus(firstItem)
  })
  // The container rows of the selected presentation (both geometry and the
  // modal-only fill/elevation/shape).
  const containerColor = () =>
    expandedContainer && modal
      ? tokens.expanded.modal.container.color()
      : expandedContainer
        ? tokens.expanded.container.color()
        : tokens.collapsed.container.color()
  const containerElevation = () =>
    expandedContainer && modal
      ? tokens.expanded.modal.container.elevation().boxShadow
      : expandedContainer
        ? tokens.expanded.container.elevation().boxShadow
        : tokens.collapsed.container.elevation().boxShadow
  const containerRadius = () => {
    if (expandedContainer && modal) {
      return cornerRadiusFrom(
        md,
        tokens.expanded.modal.container.shape(),
        tokens.expanded.container.width.minimum(),
      )
    }
    if (expandedContainer) {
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

  return (
    <View
      role="tablist"
      testID={rail.testID}
      onLayout={rail.onLayout}
      class={rail.class}
      // The overlay rail swallows presses so a tap inside it never
      // reaches the scrim underneath (dialog.tsx's card precedent); a
      // destination press still walks its own onPress.
      onPress={props.overlay
        ? () => {}
        : undefined}
      style={[
        {
          ...(expandedContainer
            ? {
                minWidth: tokens.expanded.container.width.minimum(),
                maxWidth: tokens.expanded.container.width.maximum(),
              }
            : {
                width:
                  width === 'wide'
                    ? tokens.collapsed.container.width()
                    : tokens.collapsed.narrow.container.width(),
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
          paddingTop: expandedContainer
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
          borderRadius: containerRadius(),
          alignItems: 'center',
          overflow: 'hidden',
        },
        rail.style,
      ]}
    >
      {/* Header (menu / FAB / logo) — always top-aligned (hub guidelines);
           the header-space-minimum row gaps it from the destinations. */}
      {header
        ? (
            <View
              style={{
                alignSelf: 'stretch',
                alignItems: 'center',
                marginBottom: tokens.item.headerSpaceMinimum(),
              }}
            >
              {header}
            </View>
          )
        : null}
      <View
        style={{
          alignSelf: 'stretch',
          flex: 1,
          alignItems: 'stretch',
          justifyContent: navigationRailJustifyContent(alignment),
          rowGap: expandedContainer
            ? tokens.expanded.betweenItemSpace()
            : tokens.collapsed.item.verticalSpace(),
        }}
      >
        <Each of={rail.items} key={item => item.id}>
          {(item) => {
            // Per-row state — runs once per row; rows persist across
            // selection changes, so the ripple instance and the accessor
            // closures live for the row's lifetime (segmented-button
            // precedent).
            const ripple = createRipple()
            const selected = () => rail.value === item().id
            const colors = () =>
              navigationRailItemColors(
                {
                  selected: selected(),
                  orientation: horizontalItems ? 'horizontal' : 'vertical',
                },
                tokens,
              )

            return (
              <View
                ref={item().id === firstItemId()
                  ? (node: ViewRef) => (firstItem = node)
                  : undefined}
                role="tab"
                accessibilityLabel={item().accessibilityLabel ?? item().label}
                accessibilityState={{
                  selected: selected(),
                }}
                testID={rail.testID
                  ? `${rail.testID}-${item().id}`
                  : item().id}
                onPress={() => rail.onChange?.(item().id)}
                onTouchStart={ripple.touchProps.onTouchStart}
                onPressDown={ripple.touchProps.onPressDown}
                onPressUp={ripple.touchProps.onPressUp}
                onLayout={ripple.touchProps.onLayout}
                android={{
                  ripple: {
                    // The pressed row's color at its OWN opacity row.
                    color: colors().ripple,
                    foreground: true,
                  },
                }}
                style={
                  horizontalItems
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
                      }
                }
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
                {horizontalItems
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
                        {renderIconSlot(
                          selected()
                            ? (item().activeIcon ?? item().icon)
                            : item().icon,
                          tokens.item.icon.size(),
                          colors().icon,
                        )}
                      </View>
                    )}
                {horizontalItems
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
      </View>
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
  // Escape closes the modal — the same path as the scrim tap. `when:
  // "always"` keeps it alive while a field holds the keyboard focus
  // (drawer/dialog precedent). The binding is scoped to this overlay's
  // lifetime (cleanup), so a closed rail never binds.
  effect(() => {
    if (!props.shown)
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

  // Android system back dismisses the modal rail before the page stack
  // (nsh's back order: modals, then BackHandler listeners, then the stack).
  effect(() => {
    if (!props.shown || platform.os !== 'android')
      return
    const off = BackHandler.on('press', () => {
      Keyboard.dismiss()
      props.onDismiss?.()
      return true
    })
    cleanup(off)
  })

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
