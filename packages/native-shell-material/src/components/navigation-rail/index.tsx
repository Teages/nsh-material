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
 * UNIMPLEMENTED(behavior, framework): predictive-back PROGRESS for the modal
 * rail (guidelines "Predictive back only applies to the modal expanded
 * navigation rail") — nsh's Dialog and BackHandler expose the back press only.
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
 * ITEM orientation: "vertical" stacks the icon over the label (collapsed rail),
 * "horizontal" places them side-by-side (the expanded item set). The rail
 * itself always runs vertically (guidelines: "Don't make it horizontal").
 */
export type NavigationRailOrientation = 'vertical' | 'horizontal'
/** An icon slot: a name from ./icon (sized + colored by the item) or a caller-built element. */
export type NavigationRailIcon = IconSource | JSX.Element

export interface NavigationRailItem {
  id: string
  label: string
  /** Spoken destination name; defaults to the visible `label`. */
  accessibilityLabel?: string
  /** The destination icon: a name (recommended) or an element. */
  icon: NavigationRailIcon
  /** Icon shown while SELECTED (the filled variant of the pair). Falls back to `icon`. */
  activeIcon?: NavigationRailIcon
  /**
   * Destination badge (typically `<Badge pin …/>`): the icon's top-trailing
   * corner when collapsed, beside the label when expanded. Its text is `badgeLabel`.
   */
  badge?: JSX.Element
  /**
   * The badge's spoken text, read AFTER the destination name (feed it
   * `badgeAnnouncement(...)`). Omitted or '' ⇒ decoration to screen readers.
   */
  badgeLabel?: string
  /** Ignores presses and dims the content (the token sets publish no disabled row). */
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
   * Slot above the destinations (menu icon, FAB or logo), always top-aligned; a
   * function receives the rail's effective expansion (`{ expanded }`).
   */
  header?: JSX.Element | ((state: { expanded: boolean }) => JSX.Element)
  /**
   * Built-in header menu, rendered above any caller `header`: `label` ("Menu"),
   * `icon` ('menu'), `expandedIcon` (drawn when expanded — the icon set ships no
   * collapse glyph) and `onClick` (reports the toggle; `variant` stays the
   * caller's). It exposes `accessibilityState.expanded` from the variant.
   */
  menu?: {
    label?: string
    icon?: IconSource
    expandedIcon?: IconSource
    onClick?: () => void
  }
  /**
   * The caller's header element for the initial focus order (menu → `headerRef` →
   * first enabled destination). Pass a getter when the node does not exist yet.
   */
  headerRef?: ViewRef | (() => ViewRef | undefined)
  /** "collapsed" (default, the recommended always-visible rail) or "expanded" (220–360dp, side-by-side items). */
  variant?: NavigationRailVariant
  /** Collapsed width: "narrow" 80dp (default) or "wide" 96dp. */
  width?: NavigationRailWidth
  /** Expanded styling: standard (surface, level 0, corner none) or modal (surface-container, level 2, corner large). */
  modal?: boolean
  /**
   * Destination group alignment: "top" (default), "center" (tablets) or "bottom"
   * (androidx's Arrangement.Vertical — the hub lists top/center only).
   */
  alignment?: NavigationRailAlignment
  /** ITEM orientation; defaults to "horizontal" for the expanded variant, else "vertical". Not the rail axis. */
  orientation?: NavigationRailOrientation
  /**
   * Renders the expanded rail as a dismissible modal overlay above a scrim (the
   * `.expanded.modal` rows); presses inside it select, never dismiss.
   */
  dismissible?: boolean
  /**
   * Whether the overlay rail shows: dismissible defaults true (an open modal),
   * responsive defaults false (compact hides the rail until a trigger opens it).
   */
  open?: boolean
  /** Called on a scrim tap or the native modal's Escape/back/swipe attempt. */
  onDismiss?: () => void
  /**
   * Picks the presentation from the M3 window size classes (compact <600dp, medium
   * 600–839dp, expanded ≥840dp): compact hides the rail, medium collapses it, expanded
   * expands it.
   */
  responsive?: boolean
  /** Always show item labels (default). When false, unselected labels fade out. */
  alwaysShowLabel?: boolean
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  /** Test id of the rail; each item gets `<testID>-<id>`. */
  testID?: string
  /** Reports the rail surface's frame after each layout that changes it. */
  onLayout?: (e: { bounds: Bounds }) => void
}

const IS_ANDROID = platform.os === 'android'

/** NOTE: the hub defines no rail bottom space; androidx's NavigationRailVerticalPadding is 4dp. */
const RAIL_BOTTOM_PAD = 4

/** The width is a layout frame (fast-spatial); the labels that come and go fade (fast-effects). */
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
/** androidx ColorScheme.kt:1544 DisabledAlpha — the token sets publish no disabled row. */
const DISABLED_OPACITY = 0.38

/**
 * The colors of a rail item for a selection state and orientation, read from the
 * `md.comp.navRail.*` tree. Pure data: call it inside JSX/computed when it must
 * be reactive; `tokens` is the tree the caller bound in its body.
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
   * The label's Text color. The horizontal active label composes
   * `item.active.icon.color` — the hub publishes no horizontal label row.
   */
  label: AnimatedColor
  /** The pill fill — static: composited through `withAlpha(…, 0)` while unselected. */
  indicator: StaticColor
  /** The pressed row's color — the state-layer/ink base, the same in both selections. */
  stateLayer: StaticColor
  /** The hovered row's color at its own opacity row. */
  hoverBackground: string
  /** The focused row's color at its own opacity row. */
  focusBackground: string
  /** The pressed row's color at the pressed opacity row (native ripple / ported ink). */
  ripple: string
} {
  const horizontal = options.orientation === 'horizontal'
  const active = tokens.item.active
  const inactive = tokens.item.inactive
  const row = options.selected ? active : inactive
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
    indicator: active.indicator.color(),
    stateLayer: pressed,
    hoverBackground: withAlpha(hovered, active.hovered.stateLayer.opacity()),
    focusBackground: withAlpha(focused, active.focused.stateLayer.opacity()),
    ripple: withAlpha(pressed, active.pressed.stateLayer.opacity()),
  }
}

/** An icon slot: a name becomes a sized + colored Icon, an element is left untouched. */
function renderIconSlot(spec: NavigationRailIcon, size: number, color: string): JSX.Element {
  return isIconSource(spec)
    ? <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
    : spec
}

/** Destination-group justification for an alignment; the header stays OUTSIDE this group. */
export function navigationRailJustifyContent(
  alignment: NavigationRailAlignment = 'top',
): 'flex-start' | 'center' | 'flex-end' {
  return alignment === 'bottom'
    ? 'flex-end'
    : alignment === 'center'
      ? 'center'
      : 'flex-start'
}

/** The built-in header menu affordance; it reports the toggle and never takes `variant` over. */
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
      // Always a function: the compiler writes a non-function ref back into the
      // read-only `props`.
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
 * The side navigation rail: collapsed, expanded or the dismissible/responsive
 * overlay. The inline presentations are ONE surface, so a variant change morphs
 * the width instead of swapping trees.
 */
export function NavigationRail(props: NavigationRailProps) {
  const responsive = props.responsive ?? false
  const dismissible = props.dismissible ?? false
  const open = () => props.open ?? dismissible

  // M3 window size classes (foundations/layout/breakpoints).
  const windowClass = (): 'compact' | 'medium' | 'expanded' => {
    const width = windowSize().width
    return width < 600
      ? 'compact'
      : width < 840
        ? 'medium'
        : 'expanded'
  }

  // The overlay presentation: an explicit dismissible modal, or the responsive compact class.
  const overlayEnabled = () => dismissible || (responsive && windowClass() === 'compact')
  const overlay = () => overlayEnabled() && open()
  const inline = () => !overlayEnabled() && (!responsive || windowClass() !== 'compact')
  const overlayMounted = signal(false)
  effect(() => {
    if (overlay())
      overlayMounted.set(true)
  })
  // One dismissal path for the scrim press AND the native modal's attempts.
  const dismiss = () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }
  const expandedInline = () =>
    responsive
      ? windowClass() === 'expanded'
      : (props.variant ?? 'collapsed') === 'expanded'
  const inlineOrientation = (): NavigationRailOrientation | undefined => props.orientation

  return (
    <>
      {/* Kept mounted until its exit finishes (`onExited`), so a dismiss always
          animates out. */}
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

/** The rail surface: collapsed or expanded items, standard or modal. */
function NavigationRailSurface(props: SurfaceProps) {
  const tokens = useCompTokens<NavigationRailTokenContract>(
    NAVIGATION_RAIL_TOKEN_NAME,
    NAVIGATION_RAIL_TOKENS,
  )
  const md = useMaterialTheme()
  const rail = props.rail
  const variant = () => props.variant
  const orientation = (): NavigationRailOrientation =>
    props.orientation ?? (variant() === 'expanded'
      ? 'horizontal'
      : 'vertical')
  const horizontalItems = () => orientation() === 'horizontal'
  // The horizontal item set needs the expanded container's 220–360dp box.
  const expandedContainer = () => variant() === 'expanded' || horizontalItems()
  const width = rail.width ?? 'narrow'
  const modal = () => props.modalSurface === true || (expandedContainer() && (rail.modal ?? false))
  const alignment = rail.alignment ?? 'top'
  const alwaysShowLabel = rail.alwaysShowLabel ?? true
  /** The caller's header; a function gets the rail's effective expansion (`{ expanded }`). */
  const headerNode = () =>
    typeof rail.header === 'function'
      ? rail.header({ expanded: variant() === 'expanded' })
      : rail.header
  // A layout-animation command leads the batch it lands in: announce before the commit.
  let prevVariant = props.variant
  effect(() => {
    const next = props.variant
    if (next === prevVariant)
      return
    prevVariant = next
    if (layoutAnimationAllowed())
      LayoutAnimation.configureNext(railWidthLayout(md))
  })
  // The destinations are ONE Tab stop (foundation/roving-focus): the arrows move
  // the focus, Enter/Space press the focused row, disabled rows are skipped.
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
  // Initial focus (accessibility.md §Initial focus): the built-in menu, else the
  // caller's `headerRef`, else the first enabled destination.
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
   * The modal docks on the start edge: the content-facing corners take the shape
   * row, the leading ones stay square so the scrim does not show through the
   * window corner. LTR assumed — RTL mirroring is a framework gap.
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
      // No pressable container: a pressable tablist root is ONE accessibility
      // element on iOS and would hide the destinations.
      style={[
        {
          ...(expandedContainer()
            ? {
                // `null` clears a collapsed `width`; `undefined` would leave it.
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
          backgroundColor: containerColor(),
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
      {/* Always top-aligned, one header-space-minimum gap above the destinations;
          the built-in menu sits above the caller's header. A nested FAB's
          alignSelf flex-start would pin it to the rail's edge, so the inner row
          centers it on the icon column while collapsed. */}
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
      {/* Destinations scroll only when a header pushes the last item past the rail
          (the page keeps them fixed while the body scrolls). minHeight 0 lets the
          flex child shrink on the web, where the default minimum is the content. */}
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
            /** The item is ONE element: the badge's spoken text joins its name AFTER the destination. */
            const accessibilityName = () => {
              const name = item().accessibilityLabel ?? item().label
              const badge = item().badge !== undefined
                ? (item().badgeLabel ?? '')
                : ''
              return badge === ''
                ? name
                : `${name}, ${badge}`
            }
            /** The collapsed badge anchor: the icon's top-trailing corner. */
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
                  // Pin the stop before the helper reads the blur as "focus left the group".
                  if (target !== from)
                    keyboardStop.set(target)
                  rovingItem.onBlur()
                  if (target === from)
                    return
                  // Web applies `focusable` one commit later, so a focus() in this turn
                  // lands on a non-stop node and falls to the body; retry once it exists.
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
                    color: colors().ripple,
                    foreground: true,
                  },
                }}
                style={[
                  horizontalItems()
                    ? {
                        // The full-width row (target-area rule); the 56dp pill hugs the content.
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
                {IS_ANDROID
                  ? null
                  : ripple.ink(colors().stateLayer)}
                {horizontalItems()
                  ? (
                /* Expanded item: the pill hugs icon + label and fades on the alpha spring. */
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
                        {/* Expanded badge: beside the label. Its subtree is hidden
                            because the item's name already carries `badgeLabel`. */}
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
                /* Collapsed item: the 56×32 pill area, icon centered. The fill
                      scales from the icon's width about its center (the hub's
                      "expands from the center of the icon") while it fades. */
                      <View
                        style={{
                          width: tokens.item.vertical.activeIndicator.width(),
                          height: tokens.item.vertical.activeIndicator.height(),
                          // The pill's internal icon spaces: 24 + 16 + 16 = the 56dp width.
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
                /* Label under the pill; `alwaysShowLabel: false` fades the
                      unselected ones in place (androidx re-centers them). */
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

/** The dismissible modal overlay: scrim + the expanded modal rail, mounted through its exit. */
function NavigationRailOverlay(props: NavigationRailProps & {
  /** The presentation phase (the presenter's `overlay()`); drives both motions. */
  shown: boolean
  /** Reports the finished exit (the presenter unmounts then). */
  onExited: () => void
}) {
  const tokens = useCompTokens<NavigationRailTokenContract>(
    NAVIGATION_RAIL_TOKEN_NAME,
    NAVIGATION_RAIL_TOKENS,
  )
  const md = useMaterialTheme()
  const scrim = createSpringFade('defaultEffects', md)
  // The widest container row parks the panel fully off the start edge.
  const w = tokens.expanded.container.width.maximum()
  const panel = createMotion({
    enter: railPanelEnter(enterOverlayFrom(md), w),
  })

  // `exiting` marks an exit in flight; `seq` makes only the LATEST exit unmount.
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
      if (s === seq.n && !props.shown)
        props.onExited()
    })()
  })
  // Escape/back/swipe are the native modal layer's attempts; the overlay owns the scrim press.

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

/** The overlay's slide-in from off the start edge (the rail docks at `left: 0`, so the park is the negative width). */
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

/** The overlay's slide-out from `from` (a re-show may have left the channel part-way; 0 = the resting dock). */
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
