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
/** An icon slot: a name from ./icon (sized + colored by the item) or a caller-built element. */
export type NavigationDrawerIcon = IconSource | JSX.Element

/** A destination row; the icon is optional, the label is required and single-line. */
export interface NavigationDrawerItem {
  id: string
  label: string
  /** The destination icon: a name (recommended) or an element. */
  icon?: NavigationDrawerIcon
  /** What screen readers read; defaults to `label`. Use it when the visible text is ambiguous. */
  accessibilityLabel?: string
  /** Icon shown while SELECTED (the filled half of the pair); falls back to `icon`. */
  activeIcon?: NavigationDrawerIcon
  /** Element at the row's end, typically a standalone `<Badge …/>`; its spoken text is `badgeLabel`. */
  badge?: JSX.Element
  /** The badge's spoken text, read AFTER the destination name; omitted or '' ⇒ decoration. */
  badgeLabel?: string
  /** Rejects presses, reports the state and drops out of the roving; the content dims to 0.38. */
  disabled?: boolean
}
/** A full-width group divider: it separates GROUPS of destinations, never individual items. */
export interface NavigationDrawerDivider {
  kind: 'divider'
  testID?: string
  /** Reports the rule's frame. */
  onLayout?: (e: { bounds: Bounds }) => void
}
/** A subhead group label (title-small styling: no token rows exist). */
export interface NavigationDrawerSectionLabel {
  kind: 'sectionLabel'
  label: string
}
export type NavigationDrawerEntry = NavigationDrawerItem | NavigationDrawerDivider | NavigationDrawerSectionLabel

export interface NavigationDrawerProps {
  /** Whether the drawer shows (default true); the caller owns it, item presses do not close. */
  open?: boolean
  /** "modal" (default: scrim overlay + slide-in sheet), "standard" (permanent dock) or "dismissible". */
  variant?: NavigationDrawerVariant
  /** The destinations, optionally interleaved with divider and sectionLabel entries, in order. */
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
   * The drawer's name (androidx's `paneTitle`, default "Navigation menu"). The sheet
   * is a `navigation` region: a `tablist` would become ONE iOS element and hide its items.
   */
  label?: string
  /** The modal scrim's dismiss control name (default "Dismiss navigation drawer"). */
  dismissLabel?: string
  /** Drawer width in points (default 360 — the token row). */
  width?: number
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  /** Test id; the scrim gets `<testID>-scrim`, items `<testID>-item-<id>`. */
  testID?: string
}

const HEADLINE_BOTTOM_SPACE = 8
/** 28dp hub padding − the 12dp indicator inset (androidx's Row spacers agree). */
const ITEM_CONTENT_LEADING = 16
const ITEM_CONTENT_TRAILING = 16
const ITEM_ICON_LABEL_SPACE = 12

const IS_ANDROID = platform.os === 'android'

/** NOTE: section-label rows carry no token row; this padding is an engineering constant. */
const SECTION_LABEL_PAD = 12

/** androidx DisabledAlpha 0.38 (ColorScheme.kt:1544); no drawer disabled row. */
const DISABLED_OPACITY = 0.38

/**
 * NOTE: accessibility.md wants a non-outline selected icon, but the built-in set is
 * stroke-only, so a selected name without `activeIcon` takes one heavier stroke.
 */
const SELECTED_ICON_STROKE_WIDTH = 2.5

/** specs.md Focused › Focus indicator: 3dp / −3dp, the fallback while the sys rows are null. */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = -3

/** The keyboard focus ring: a theme's indicator rows win, else the specs.md 3dp / −3dp ring. */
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

/** The colors of a `comp.navigationDrawer.*` item for a selection and interaction state. */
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
  // The per-state CONTENT rows (the caller picks with pressed > focus > hover).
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
    // The state-layer COLORS are per-selection rows; their opacities sit at the set root.
    hover: row.hover.stateLayer.color(),
    focus: row.focus.stateLayer.color(),
    pressed: row.pressed.stateLayer.color(),
  }
}

/** An icon slot: a name becomes a sized + colored Icon, an element is left untouched. */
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
 * The content-facing corners (the engine whitelists no `topLeft`-style key). LTR
 * assumed — RTL mirroring is a framework gap.
 */
function endShape(md: BaseTheme, tokens: ComponentTokenTree<NavigationDrawerTokenContract>): ViewStyleEnd {
  const r = cornerRadiusFrom(md, tokens.container.shape(), tokens.container.width())
  return { borderTopRightRadius: r, borderBottomRightRadius: r }
}
interface ViewStyleEnd { borderTopRightRadius: number, borderBottomRightRadius: number }

/** The destination list plus the optional headline/header/footer, shared by all variants. */
function DrawerContent(props: NavigationDrawerProps & {
  /** Modal overlay only: move the screen reader to the first item on mount. */
  focusFirstOnMount?: boolean
}) {
  const tokens = useCompTokens<NavigationDrawerTokenContract>(
    NAVIGATION_DRAWER_TOKEN_NAME,
    NAVIGATION_DRAWER_TOKENS,
  )
  const md = useMaterialTheme()
  /** The measurements table's 12dp indicator padding, derived from the container and pill rows. */
  const itemInset = () => (tokens.container.width() - tokens.activeIndicator.width()) / 2
  const isItemEntry = (entry: NavigationDrawerEntry): entry is NavigationDrawerItem =>
    !('kind' in entry)
  const itemEntries = () => props.items.filter(isItemEntry)
  /** ONE Tab stop (foundation/roving-focus): Up/Down move the focus, wrap stays off. */
  const roving = rovingFocus({
    count: () => itemEntries().length,
    orientation: 'vertical',
    wrap: false,
    disabled: index => itemEntries()[index]?.disabled === true,
  })
  const itemNodes: (ViewRef | undefined)[] = []
  let focusedFirst = false
  /**
   * accessibility.md §Initial focus: the first navigation item. The overlay mounts fresh
   * per open, so this pass is the open edge; the target is the roving group's active item.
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
      {/* The destination list scrolls independently. */}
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
                // Anatomy rows are keyed by kind+index, so a key change rebuilds them.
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
              // Rows are keyed by id, so the ripple lives for the row's lifetime.
              const ripple = createRipple()
              const it = () => entry() as NavigationDrawerItem
              /** This destination's index among the item entries. */
              const itemIndex = () => itemEntries().findIndex(item => item.id === it().id)
              const rovingItem = roving.itemProps(itemIndex())
              const selected = () => props.value === it().id
              const disabled = () => it().disabled === true
              /** The row is ONE element, so the badge's text joins its name AFTER the destination. */
              const accessibilityName = () => {
                const name = it().accessibilityLabel ?? it().label
                const badge = it().badge !== undefined
                  ? (it().badgeLabel ?? '')
                  : ''
                return badge === ''
                  ? name
                  : `${name}, ${badge}`
              }
              // The per-state CONTENT rows reach the Icon and Text: pressed > focus > hover.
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
                  // One Tab stop for the group; the others leave the Tab order.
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
                      // The pressed layer at its own opacity row, in both selection states.
                      color: withAlpha(colors().pressed, tokens.pressed.stateLayer.opacity()),
                      foreground: true,
                    },
                  }}
                  style={{
                    width: '100%',
                    // The item row IS the pill: the height row is its minHeight.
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
                  }}
                  hoverStyle={{
                    // Each selection keeps its own layer color; the opacity row is shared.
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
                  }}
                  // The KEYBOARD cue only: the open pass may move the focus after a tap.
                  focusVisibleStyle={focusCue(tokens)}
                >
                  {IS_ANDROID
                    ? null
                    : ripple.ink(colors().pressed)}
                  {/* The disabled content dims; the selected indicator behind it stays undimmed. */}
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
                    {/* The selected label rides the active weight row; single line, truncates. */}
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
                    {/* The row's one name already carries `badgeLabel`, so the subtree hides. */}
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

/** The inline dock (standard / dismissible): both sheets share the hub's standard rows. */
function DrawerDock(props: NavigationDrawerProps & { children?: JSX.Element }) {
  const tokens = useCompTokens<NavigationDrawerTokenContract>(
    NAVIGATION_DRAWER_TOKEN_NAME,
    NAVIGATION_DRAWER_TOKENS,
  )
  const md = useMaterialTheme()
  const w = props.width ?? tokens.container.width()
  return (
    <View
      // A labeled CONTAINER role is the one that names the drawer and keeps its items
      // (see the `label` doc). NOT `tablist`: the drawer owns no tab panels.
      role="navigation"
      accessibilityLabel={props.label ?? 'Navigation menu'}
      testID={props.testID}
      class={props.class}
      style={[
        {
          width: w,
          height: tokens.container.height(),
          alignSelf: 'stretch',
          flexDirection: 'column',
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
 * The side sheet of destinations: modal (default), standard (permanent dock) or
 * dismissible (the dock while open).
 */
export function NavigationDrawer(props: NavigationDrawerProps) {
  const variant = () => props.variant ?? 'modal'
  const open = () => props.open ?? true
  const modal = () => variant() === 'modal'
  const docked = () => !modal() && (variant() === 'standard' || open())

  // The overlay stays mounted until its exit finishes (`onExited`).
  const mounted = signal(false)
  effect(() => {
    if (modal() && open())
      mounted.set(true)
  })

  // Escape walks the scrim-tap path. `when: 'always'` is required: the default drops
  // Escape while a focused input holds the keyboard (keymap.rs `edits_text`).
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

/** The mounted overlay's props: the drawer's own (content via `children`) plus the unmount report. */
type DrawerOverlayProps = NavigationDrawerProps & {
  children?: JSX.Element
  onExited: () => void
}

/** The modal overlay: scrim + docked sheet, mounted fresh per open (so it always animates in). */
function DrawerOverlay(props: DrawerOverlayProps) {
  const tokens = useCompTokens<NavigationDrawerTokenContract>(
    NAVIGATION_DRAWER_TOKEN_NAME,
    NAVIGATION_DRAWER_TOKENS,
  )
  const open = () => props.open ?? true
  const w = props.width ?? tokens.container.width()
  const md = useMaterialTheme()
  // One opacity spring (the enter/exit screen pairings snap an opacity).
  const scrim = createSpringFade('defaultEffects', md)
  const panel = createMotion({
    enter: panelEnter(enterOverlayFrom(md), w),
  })

  // NOTE: the swipe thresholds are engineering approximations (the spec sets no
  // numbers). Only the CLOSING direction can dismiss (a leftward fling or a drag
  // past the distance walks the scrim-tap path); anything less springs back with
  // the release velocity, and the exit below starts from the channel's current value.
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

  // `exiting` marks an exit in flight (a re-open reverses from the held progress);
  // `seq` makes only the LATEST exit unmount.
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
      // Start where the channels really are (a drag or a close mid-enter holds
      // partial progress) instead of jumping.
      await Promise.all([
        panel.play(await specFromCurrent(panel, panelExit(exitOverlayFrom(md), w))),
        scrim.fadeOut(),
      ])
      if (s === seq.n && !open())
        props.onExited()
    })()
  })

  // androidx's horizontalScaleUp/Down: the settle spring overshoots the open position,
  // and a plain translate would leave a strip of scrim at the leading edge. Stretch from
  // the TRAILING edge and counter-scale the content (LTR only; a negative `x` is clamped).
  const drawerScales = () => {
    if (w <= 0)
      return { panel: 1, content: 1 }
    const overflow = panel.translateX.interpolate({
      inputRange: [0, w],
      outputRange: [0, w],
    })
    return {
      panel: overflow.div(w).add(1),
      // w / (w + x), the exact reciprocal: a linear interpolation would leave a
      // fraction of the content stretch in.
      content: overflow.div(overflow.add(w)).mul(-1).add(1),
    }
  }

  return (
    <>
      <View
        // The scrim is the dismissal control for assistive tech too: nsh has neither
        // androidx's `dismiss` action nor a working `escape` action on iOS. Out of the Tab order.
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
        role="navigation"
        accessibilityLabel={props.label ?? 'Navigation menu'}
        testID={props.testID}
        // Pan bound to the slide's own channel, so a grab mid-slide takes over from there.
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
            height: tokens.container.height(),
            flexDirection: 'column',
            backgroundColor: tokens.modal.container.color(),
            boxShadow: tokens.modal.container.elevation().boxShadow ?? undefined,
            ...endShape(md, tokens),
            overflow: 'hidden',
          },
          // The motion's channels plus the overshoot stretch.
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
        {/* Counter-scaled to the stretch above so the rows keep their width. */}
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

const offscreen = (width: number) => -width

/** The panel's enter: from off the leading edge to rest, at the enter pairing. */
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

/** The panel's exit: back to the off-screen park; the start frame rides `specFromCurrent`. */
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
