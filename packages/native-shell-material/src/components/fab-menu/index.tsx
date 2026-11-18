/**
 * MD3 Expressive FAB menu: a FAB anchor that transforms into the menu's close
 * button over a vertical column of 56dp `-container` rows; on the web the
 * panel is the baseline Menu anchored to the FAB.
 *
 * References:
 * - .agents/skills/material-design/references/components/fab-menu/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/FloatingActionButtonMenu.kt
 */

import type { Bounds, JSX, ViewRef } from 'nsh'
import type { IconSource } from '../../foundation/icon'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'

import type { ElevationRow } from '../../foundation/token/material-theme'
import type { FabSize, FabVariant } from '../fab'
import type { ExtendedFabTokenContract, FabSpecTokenContract } from '../fab/tokens'
import type { FabMenuTokenContract } from './tokens'
import { Animated, cleanup, computed, createMotion, effect, Keyboard, Overlay, platform, reduceMotion, Scroll, setAccessibilityFocus, signal, Text, View, windowSize } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { noTransitionWhenReduced, springPresetFrom, springTo } from '../../foundation/motion'
import { OutsideCatcher } from '../../foundation/outside-catcher'
import { createRipple } from '../../foundation/ripple'
import { blend, hitSlopForTarget, shadowWithColor, springTransition, withAlpha } from '../../foundation/style'

import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom, typeStyleFrom } from '../../foundation/token/read'
import {
  EXTENDED_FAB_TOKEN_NAME,
  EXTENDED_FAB_TOKENS,
  FAB_SPEC_TOKEN_NAME,
  FAB_SPEC_TOKENS,
  fabColorSources,
  fabMetrics,
} from '../fab/tokens'
import { Menu, MenuItem } from '../menu'
import {
  FAB_MENU_DISABLED_CONTENT_OPACITY,
  FAB_MENU_TOKEN_NAME,
  FAB_MENU_TOKENS,
} from './tokens'

export * from './tokens'

/** An item icon slot: a name from ./icon (sized and colored here) or a caller element. */
export type FabMenuItemIcon = IconSource | JSX.Element

/** One FAB menu entry. */
export interface FabMenuItem {
  id: string
  label: string
  /** Leading icon: a name (colored per the set and the disabled state) or an element. */
  icon?: FabMenuItemIcon
}

export interface FabMenuProps {
  /** The menu's entries, in order (first at the top); guidelines: 2–6. */
  items: FabMenuItem[]
  /**
   * Whether the menu is open — CONTROLLED. While open the screen reader's
   * focus starts on the close button (fab-menu/accessibility.md §Initial focus).
   */
  open: boolean
  /**
   * Open-state requests: FAB toggle, item selection (always `false`), an
   * outside press, Escape. Escape and the Android back button also return the
   * screen reader's focus to the close button.
   */
  onChange?: (open: boolean) => void
  /** Called with a pressed item's id (before the closing `onChange(false)`). */
  onAction?: (id: string) => void
  /** The anchor FAB's label (the extended form), collapsing to the 56dp close button while open. */
  label?: string
  /**
   * The CLOSED FAB's screen-reader label: the caller describes the menu it
   * opens (fab-menu/accessibility.md §Labeling elements, Web). Default "Toggle menu".
   */
  anchorLabel?: string
  /** The anchor's colorway, which picks the menu color set (`surface` → primary). */
  fabVariant?: FabVariant
  /** The ANCHOR FAB's size (any size may open); the OPEN close button stays 56dp. */
  size?: FabSize
  /** Disables the anchor FAB; no menu can open. */
  disabled?: boolean
  /** Rows returning true render with the md.sys.state disabled defaults and take no presses. */
  itemDisabled?: (id: string) => boolean
  /** Test id: `<testID>-fab`, `-menu`, `-scroll`, `-item-<id>`. */
  testID?: string
  /** Reports the anchor's real frame. */
  onAnchorLayout?: (e: { bounds: Bounds }) => void
  /** Reports the open column's real frame (the visible scroll viewport). */
  onPanelLayout?: (e: { bounds: Bounds }) => void
  /** Layout-only classes; visual overrides go through `style`. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

/** The Expressive press squash: not a hub token (no set defines a pressed shape). */
const FAB_PRESS_SCALE = 0.97

/** androidx `FabMenuItemMinWidth = ListItemContainerHeight` (56dp): a width floor the hub does not publish. */
const FAB_MENU_MIN_WIDTH = 56

/** The WEB menu's gap to the FAB: specs.md §Measurements recommends 4dp (the Menu's is 8). */
const FAB_MENU_WEB_GAP = 4

/** The baseline menu's width band and row chrome (menu/index.tsx, not exported). */
const WEB_MENU_MIN_WIDTH = 112
const WEB_MENU_MAX_WIDTH = 280
const WEB_MENU_PADDING_H = 12
const WEB_MENU_ICON = 24
const WEB_MENU_ICON_GAP = 12

/** An upper bound on one label's width, so the panel is wide enough before the measure lands. */
function estimatedWebLabelWidth(label: string, fontSize: number): number {
  let em = 0
  for (const ch of label) {
    const code = ch.codePointAt(0) ?? 0
    if (ch === ' ')
      em += 0.34
    else if (code > 0x2E80)
      em += 1
    else
      em += 0.85
  }
  return Math.ceil(em * fontSize + Math.max(0, label.length - 1) * 0.5)
}

/** The FAB's window margin (specs/gudelines: "The FAB should always have 16dp margins"). */
const FAB_MENU_WINDOW_MARGIN = 16

/** The Scroll's cap before the Overlay reports the measured room: the window less the FAB's margins. */
function fabMenuMaxHeight(
  windowHeight: number,
  closeButtonHeight: number,
  betweenSpace: number,
): number {
  return Math.max(
    0,
    windowHeight - FAB_MENU_WINDOW_MARGIN - closeButtonHeight - betweenSpace - FAB_MENU_WINDOW_MARGIN,
  )
}

/** fabVariant → the CLOSE-BUTTON color set (`surface` pairs with primary, the androidx default). */
const SET_FOR_VARIANT: Record<FabVariant, 'primary' | 'secondary' | 'tertiary'> = {
  primary: 'primary',
  secondary: 'secondary',
  tertiary: 'tertiary',
  surface: 'primary',
  primaryTone: 'primary',
  secondaryTone: 'secondary',
  tertiaryTone: 'tertiary',
}

/** fabVariant → the LIST-ITEM color set (`md.comp.fab-menu.<set>-container`). */
const LIST_SET_FOR_VARIANT: Record<
  FabVariant,
  'primaryContainer' | 'secondaryContainer' | 'tertiaryContainer'
> = {
  primary: 'primaryContainer',
  secondary: 'secondaryContainer',
  tertiary: 'tertiaryContainer',
  surface: 'primaryContainer',
  primaryTone: 'primaryContainer',
  secondaryTone: 'secondaryContainer',
  tertiaryTone: 'tertiaryContainer',
}

/** An elevation row's `boxShadow` channel, re-tinted with the set's `shadowColor`. */
function rowShadow(row: ElevationRow, shadowColor: string): { boxShadow?: string } {
  const shadow = shadowWithColor(row.boxShadow, shadowColor)
  return shadow === null
    ? {}
    : { boxShadow: shadow }
}

const IS_ANDROID = platform.os === 'android'

/** Stagger unit between item reveals: an approximation of the official SlowEffects count spring. */
const STAGGER_MS = 40
/** The entrance rise / exit fall, in place of the official width expansion (AnimatedValue cannot bind width). */
const ITEM_ENTER_RISE = 12

/**
 * Resolved colors for one element state: `stateLayer` is the PRESSED layer (the
 * ripple / the ink), `content` the icon color, `label` the `label-text.color` row.
 */
export interface FabMenuColors {
  container: string
  content: string
  stateLayer: string
  label?: string
}

/**
 * The ANCHOR's colors for one state: closed = the `fabVariant` colorway (a
 * LABELED anchor reads comp.extendedFab), open = the close-button set,
 * disabled = the md.sys.state defaults. Both trees are REQUIRED so a caller
 * cannot observe a different value than the one painted.
 */
export function fabMenuAnchorColors(
  state: {
    open?: boolean
    disabled?: boolean
    variant?: FabVariant
    /** The closed anchor renders a label (the extended form). */
    labeled?: boolean
  },
  tokens: ComponentTokenTree<FabMenuTokenContract>,
  fabTokens: ComponentTokenTree<FabSpecTokenContract>,
  extendedFabTokens: ComponentTokenTree<ExtendedFabTokenContract>,
): FabMenuColors {
  const variant = state.variant ?? 'primary'
  const labeled = !state.open && state.labeled === true
  const colors = fabColorSources(fabTokens, extendedFabTokens, variant, labeled)
  // The close-button sets only exist for the three plain colorways, so
  // `surface` falls back to the primary set.
  const close = tokens[SET_FOR_VARIANT[variant]].closeButton
  if (state.disabled) {
    return {
      container: tokens.disabled.containerColor(),
      content: tokens.disabled.contentColor(),
      stateLayer: state.open
        ? close.pressed.stateLayer.color()
        : colors.pressed.stateLayer.color(),
    }
  }
  if (state.open) {
    return {
      container: close.container.color(),
      content: close.icon.color(),
      stateLayer: close.pressed.stateLayer.color(),
    }
  }
  return {
    container: colors.container.color(),
    content: colors.icon.color(),
    stateLayer: colors.pressed.stateLayer.color(),
    ...(labeled
      ? {
          label: colors.label.color(),
        }
      : {}),
  }
}

/** One ITEM row's colors: the set for the `fabVariant`, disabled = the md.sys.state defaults. */
export function fabMenuItemColors(
  state: {
    disabled?: boolean
    variant?: FabVariant
  },
  tokens: ComponentTokenTree<FabMenuTokenContract>,
): FabMenuColors {
  const row = tokens[LIST_SET_FOR_VARIANT[state.variant ?? 'primary']].listItem
  if (state.disabled) {
    return {
      container: tokens.disabled.containerColor(),
      content: tokens.disabled.contentColor(),
      stateLayer: row.pressed.stateLayer.color(),
      label: tokens.disabled.contentColor(),
    }
  }
  return {
    container: row.container.color(),
    content: row.icon.color(),
    stateLayer: row.pressed.stateLayer.color(),
    label: row.labelText.color(),
  }
}

/** A name becomes a sized, colored Icon; an element passes through, fading when disabled. */
function renderItemIcon(
  spec: FabMenuItemIcon | undefined,
  size: number,
  color: string,
  disabledOpacity: number | null,
): JSX.Element | null {
  if (spec === undefined)
    return null
  const icon
    = isIconSource(spec)
      ? (
          <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
        )
      : (
          spec
        )
  return disabledOpacity === null
    ? icon
    : <View style={{ opacity: disabledOpacity }}>{icon}</View>
}

/** A FAB that transforms into the close button of a vertical menu of `-container` rows. */
export function FabMenu(props: FabMenuProps) {
  const ripple = createRipple()
  const press = createMotion()
  const icon = createMotion()
  /**
   * The menu's own tokens and the FAB's (the CLOSED anchor IS the FAB), bound in
   * the body because a context lookup happens once.
   */
  const tokens = useCompTokens<FabMenuTokenContract>(FAB_MENU_TOKEN_NAME, FAB_MENU_TOKENS)
  const md = useMaterialTheme()
  let anchorNode: ViewRef | undefined
  const fabTokens = useCompTokens<FabSpecTokenContract>(FAB_SPEC_TOKEN_NAME, FAB_SPEC_TOKENS)
  const extendedFabTokens = useCompTokens<ExtendedFabTokenContract>(
    EXTENDED_FAB_TOKEN_NAME,
    EXTENDED_FAB_TOKENS,
  )
  /** The WEB presentation: the baseline Menu family anchored to the FAB. */
  const web = platform.os === 'web'
  /** Whether the anchor is in its OPEN close-button form (never on the web). */
  const openCloseButton = () => !web && props.open
  /** The room above the anchor as the Overlay last placed the column; `null` until then. */
  const availableHeight = signal<number | null>(null)

  // The Add→Close swap is the legacy rotation morph: the close glyph rests at
  // −135° (which draws the add cross) and springs to 0° while open.
  effect(() => {
    void springTo(
      icon.rotate,
      openCloseButton()
        ? 0
        : -135,
      springPresetFrom(md, 'fastSpatial'),
    )
  })

  // Every dismissal request funnels here: an outside press (the Overlay's
  // `onPressOutside`, which excludes the anchor) and Escape / the back button.
  const dismiss = () => {
    if (props.open && !props.disabled) {
      Keyboard.dismiss()
      props.onChange?.(false)
    }
  }
  /**
   * Escape / the Android back button: dismiss and return the screen reader's
   * focus to the close button (fab-menu/accessibility.md §Initial focus).
   */
  const cancel = () => {
    if (!props.open || props.disabled)
      return
    dismiss()
    const node = anchorNode
    if (node)
      setAccessibilityFocus(node)
  }

  // fab-menu/accessibility.md §Initial focus: the open pass focuses the close
  // button, NOT the first row (overriding menus/accessibility.md's generic rule).
  effect(() => {
    // On the web the Menu's own open pass moves the focus to the first item.
    if (web || !props.open || props.disabled)
      return
    const node = anchorNode
    if (node)
      setAccessibilityFocus(node)
  })

  // Exit bookkeeping: the column stays mounted until the rows' leave stagger
  // lands. `exitSeq` invalidates stale leaves; `phaseAt` lets an interrupted
  // phase reverse from the reveal line's current position instead of replaying.
  const mounted = signal(false)
  const exiting = signal(false)
  let exitSeq = 0
  let phaseAt = 0
  effect(() => {
    if (web)
      return
    phaseAt = Date.now()
    if (props.open && !props.disabled) {
      exitSeq++
      exiting.set(false)
      mounted.set(true)
      return
    }
    if (!mounted())
      return
    if (props.items.length === 0) {
      exiting.set(false)
      mounted.set(false)
      return
    }
    exiting.set(true)
  })
  const reportExit = (s: number) => {
    if (s === exitSeq)
      mounted.set(false)
  }

  // The closed anchor's metrics flip with the label: a LABELED anchor reads
  // md.comp.extended-fab's size sets, a bare one the regular comp.fab row.
  const closed = computed(() =>
    fabMetrics(fabTokens, extendedFabTokens, props.size ?? 'regular', props.label != null),
  )
  /** The anchor's rest/hover shadow: the fab tree's rows closed, the close-button set's open. */
  const anchorShadow = computed(() => {
    if (openCloseButton()) {
      const close = tokens[SET_FOR_VARIANT[props.fabVariant ?? 'primary']].closeButton
      return {
        // The color set only publishes the interaction elevations; REST is the common set's (L3).
        rest: shadowWithColor(
          tokens.closeButton.container.elevation().boxShadow,
          close.container.shadowColor(),
        ),
        hover: shadowWithColor(
          close.hovered.container.elevation().boxShadow,
          close.container.shadowColor(),
        ),
      }
    }
    const colors = fabColorSources(
      fabTokens,
      extendedFabTokens,
      props.fabVariant ?? 'primary',
      props.label != null,
    )
    return {
      rest: shadowWithColor(
        colors.container.elevation().boxShadow,
        colors.container.shadowColor(),
      ),
      hover: shadowWithColor(
        colors.hovered.container.elevation().boxShadow,
        colors.container.shadowColor(),
      ),
    }
  })
  /** One anchor interaction-state opacity: the open set's own sys row, the closed anchor the FAB set's. */
  const anchorLayerOpacity = (state: 'hovered' | 'focused' | 'pressed'): number => {
    if (openCloseButton()) {
      return tokens[SET_FOR_VARIANT[props.fabVariant ?? 'primary']].closeButton[state]
        .stateLayer
        .opacity()
    }
    return fabColorSources(
      fabTokens,
      extendedFabTokens,
      props.fabVariant ?? 'primary',
      props.label != null,
    )[state].stateLayer.opacity()
  }
  const shadowStyle = (shadow: string | null) => (shadow === null
    ? {}
    : { boxShadow: shadow })
  const anchorColors = () =>
    fabMenuAnchorColors(
      {
        open: openCloseButton(),
        variant: props.fabVariant,
        labeled: props.label != null,
      },
      tokens,
      fabTokens,
      extendedFabTokens,
    )
  // disabledStyle only reaches the container, so the content color is read here.
  const anchorContent = () =>
    props.disabled
      ? tokens.disabled.contentColor()
      : anchorColors().content
  const anchorLabel = () =>
    props.disabled
      ? tokens.disabled.contentColor()
      : (anchorColors().label ?? anchorColors().content)
  const labelTypeStyle = computed(() => closed().type ?? undefined)
  let host: ViewRef | undefined
  /**
   * The WEB menu's overlay anchor: as wide as the panel, sharing the FAB's
   * trailing edge (Menu aligns to the leading edge). A signal, not a `let`:
   * Menu reads it at creation, before the ref has run, and would keep the
   * in-place panel that a clipping ancestor cuts off.
   */
  const menuAnchor = signal<ViewRef | undefined>(undefined)
  /** Off-screen label widths, keyed by item id (body-large, the menu row). */
  const labelWidths = signal<Record<string, number>>({})
  const webPanelWidth = () => {
    const type = typeStyleFrom(md, 'bodyLarge')
    const fontSize = typeof type.fontSize === 'number'
      ? type.fontSize
      : 16
    const measured = labelWidths()
    let longest = 0
    for (const item of props.items) {
      const text = Math.max(measured[item.id] ?? 0, estimatedWebLabelWidth(item.label, fontSize))
      const chrome = WEB_MENU_PADDING_H * 2
        + (item.icon != null
          ? WEB_MENU_ICON + WEB_MENU_ICON_GAP
          : 0)
      longest = Math.max(longest, text + chrome)
    }
    return Math.min(WEB_MENU_MAX_WIDTH, Math.max(WEB_MENU_MIN_WIDTH, Math.ceil(longest)))
  }
  /** Bumped on every (re-)placement of the column, so the catcher re-measures its anchor hole. */
  const placed = signal(0)
  /** The Scroll's cap: the measured room above the anchor, or the window formula before placement. */
  const scrollCap = () =>
    availableHeight()
    ?? fabMenuMaxHeight(
      windowSize().height,
      tokens.closeButton.container.height(),
      tokens.closeButton.betweenSpace(),
    )

  // The WEB presentation: the baseline Menu family anchored to the FAB, its rows
  // the caller's items. The FAB keeps its FAB form (fab-menu/accessibility.md).
  const webMenu = (
    <Menu
      open={props.open && !props.disabled}
      anchor={menuAnchor()}
      gap={FAB_MENU_WEB_GAP}
      onDismiss={() => props.onChange?.(false)}
      onLayout={props.onPanelLayout}
      testID={props.testID
        ? `${props.testID}-menu`
        : undefined}
      style={{
        width: webPanelWidth(),
      }}
    >
      <Each of={props.items} key={item => item.id}>
        {item => (
          <MenuItem
            label={item().label}
            icon={item().icon}
            disabled={props.itemDisabled?.(item().id) ?? false}
            onPress={() => {
              Keyboard.dismiss()
              props.onAction?.(item().id)
              props.onChange?.(false)
            }}
            testID={props.testID
              ? `${props.testID}-item-${item().id}`
              : undefined}
          />
        )}
      </Each>
    </Menu>
  )

  return (
    <View
      testID={props.testID}
      ref={node => (host = node)}
      class={props.class}
      style={[
        { position: 'relative', alignSelf: 'flex-start' },
        props.style,
      ]}
    >
      {web
        ? (
            <>
              {/* Trailing-edge anchor for Menu's start-aligned overlay.
                  Shares the FAB's box on the cross axis and the FAB's
                  trailing edge; wider than the FAB so the panel, the same
                  width, ends where the FAB ends. Hits fall through to the
                  FAB. */}
              <View
                ref={menuAnchor}
                style={{
                  position: 'absolute',
                  end: 0,
                  top: 0,
                  width: webPanelWidth(),
                  height: closed().height,
                  pointerEvents: 'none',
                }}
              />
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={{ position: 'absolute', opacity: 0, pointerEvents: 'none' }}
              >
                <Each of={props.items} key={item => item.id}>
                  {item => (
                    <Text
                      style={{
                        ...typeStyleFrom(md, 'bodyLarge'),
                        position: 'absolute',
                        left: 0,
                        top: -1000,
                      }}
                      onLayout={({ bounds }) => {
                        const width = bounds.size.width
                        const id = item().id
                        labelWidths.update((all) => {
                          if (all[id] === width)
                            return all
                          return { ...all, [id]: width }
                        })
                      }}
                    >
                      {item().label}
                    </Text>
                  )}
                </Each>
              </View>
              {webMenu}
            </>
          )
        : (
            <If when={mounted()}>
              <>
                {/* Touch screens: the outside press must only dismiss. The
              anchor is exempt, so the FAB keeps its own toggle press. Gated
              on `open`, NOT the mount window: a catcher riding the leave
              stagger would swallow the FAB's next press. */}
                {!platform.desktop && props.open && host && (
                  <OutsideCatcher
                    anchor={host}
                    placed={placed}
                    onDismiss={dismiss}
                    testID={props.testID}
                  />
                )}
                {/* The menu column rides the native Overlay: above all other
              content, hanging ABOVE the anchor and right-aligned (androidx
              default Alignment.End; hub: trailing edge), moved below when
              there is no room above. */}
                <Overlay
                  anchor={host}
                  placement="top"
                  align="end"
                  offset={tokens.closeButton.betweenSpace()}
                  onPosition={(e) => {
                    placed.update(n => n + 1)
                    availableHeight.set(e.available.height)
                  }}
                  onPressOutside={dismiss}
                  onCancel={cancel}
                >
                  {/* guidelines.md §Scrolling: the rows scroll when the window
                cannot hold them. The close button is the anchor OUTSIDE this
                Scroll, so no row can paint over it
                (accessibility.md §Close button access). */}
                  <View
                    onLayout={props.onPanelLayout}
                    style={{
                      maxHeight: scrollCap(),
                      // The wrapper clips; the Scroll inside shrinks to the cap and scrolls.
                      overflow: 'hidden',
                      flexDirection: 'column',
                      alignItems: 'stretch',
                    }}
                  >
                    <Scroll
                      testID={props.testID
                        ? `${props.testID}-scroll`
                        : undefined}
                      scrollbar
                      style={{ flexShrink: 1 }}
                    >
                      <View
                        role="menu"
                        testID={props.testID
                          ? `${props.testID}-menu`
                          : undefined}
                        style={{
                          alignItems: 'flex-end',
                          rowGap: tokens.menuItem.betweenSpace(),
                        }}
                      >
                        <Each of={props.items} key={item => item.id}>
                          {(item, index) => {
                            // Rows persist across prop changes: the ripple and the motion
                            // live for the row's lifetime.
                            const rowRipple = createRipple()
                            const motion = createMotion({
                              initial: { opacity: 0, translateY: ITEM_ENTER_RISE },
                            })
                            const rowDisabled = () => props.itemDisabled?.(item().id) ?? false
                            const colors = () =>
                              fabMenuItemColors(
                                {
                                  disabled: rowDisabled(),
                                  variant: props.fabVariant,
                                },
                                tokens,
                              )
                            const set = () =>
                              tokens[LIST_SET_FOR_VARIANT[props.fabVariant ?? 'primary']].listItem
                            const shadowOf = (row: ElevationRow) => rowShadow(row, set().container.shadowColor())
                            /** The flat state-layer composite for hover/focus over the opaque container. */
                            const layered = (alpha: number): string =>
                              blend(colors().container, colors().stateLayer, alpha)

                            // One retargeting motion per row (androidx's persistent
                            // Animatable pattern): the effect stops the previous tree on
                            // each open↔close flip, so an interruption never leaves a
                            // pending entrance fighting the leave. Entering staggers
                            // bottom-first, leaving top-first (the bottom row lands last).
                            effect(() => {
                              const reduced = reduceMotion()
                              const i = index()
                              const entering = !exiting()
                              const n = props.items.length
                              const s = exitSeq
                              // The reveal line's travel, clamped to one sweep: an interrupted
                              // phase only plays its remainder.
                              const head = Math.max(0, Math.min(Date.now() - phaseAt, (n - 1) * STAGGER_MS))
                              const delay = reduced
                                ? 0
                                : Math.max(
                                    0,
                                    (entering
                                      ? n - 1 - i
                                      : i) * STAGGER_MS - head,
                                  )
                              // The rise/fall is spatial, so it jumps when reduced; the fade plays.
                              if (reduced)
                                motion.translateY.set(entering ? 0 : ITEM_ENTER_RISE)
                              const move = Animated.parallel([
                                // The official per-item alpha spring (FastEffects).
                                Animated.spring(motion.opacity, {
                                  toValue: entering ? 1 : 0,
                                  ...springPresetFrom(md, 'fastEffects'),
                                }),
                                // The official width spring (FastSpatial), as the rise/fall
                                // (AnimatedValue cannot bind width).
                                ...(reduced
                                  ? []
                                  : [
                                      Animated.spring(motion.translateY, {
                                        toValue: entering ? 0 : ITEM_ENTER_RISE,
                                        ...springPresetFrom(md, 'fastSpatial'),
                                      }),
                                    ]),
                              ])
                              const animated = delay > 0
                                ? Animated.sequence([
                                    Animated.delay(delay),
                                    move,
                                  ])
                                : move
                              void animated.start().then(({ finished }) => {
                                // Only the bottom row, and only the latest phase, may report it.
                                if (!entering && finished && s === exitSeq && i === n - 1)
                                  reportExit(s)
                              })
                              cleanup(() => animated.stop())
                            })

                            return (
                              <View
                                // fab-menu/accessibility.md §Labeling elements, Android: rows
                                // are buttons; the web defers to the menus contract (`menuitem`).
                                role={platform.os === 'android'
                                  ? 'button'
                                  : 'menuitem'}
                                accessibilityLabel={item().label}
                                accessibilityState={{
                                  disabled: rowDisabled(),
                                }}
                                testID={props.testID
                                  ? `${props.testID}-item-${item().id}`
                                  : undefined}
                                disabled={rowDisabled()}
                                onPress={
                                  rowDisabled()
                                    ? undefined
                                    : () => {
                                        Keyboard.dismiss()
                                        props.onAction?.(item().id)
                                        props.onChange?.(false)
                                      }
                                }
                                onTouchStart={(e) => {
                                  if (!rowDisabled())
                                    rowRipple.touchProps.onTouchStart(e)
                                }}
                                onPressDown={(e) => {
                                  if (!rowDisabled())
                                    rowRipple.touchProps.onPressDown(e)
                                }}
                                onPressUp={rowRipple.touchProps.onPressUp}
                                onLayout={rowRipple.touchProps.onLayout}
                                android={{
                                  ripple: {
                                    color: withAlpha(
                                      colors().stateLayer,
                                      set().pressed.stateLayer.opacity(),
                                    ),
                                    foreground: true,
                                  },
                                }}
                                style={[
                                  {
                                    height: tokens.menuItem.container.height(),
                                    minWidth: FAB_MENU_MIN_WIDTH,
                                    paddingLeft: tokens.menuItem.leadingSpace(),
                                    paddingRight: tokens.menuItem.trailingSpace(),
                                    columnGap: tokens.menuItem.iconLabelSpace(),
                                    borderRadius: cornerRadiusFrom(
                                      md,
                                      tokens.menuItem.container.shape(),
                                      tokens.menuItem.container.height(),
                                    ),
                                    backgroundColor: colors().container,
                                    ...shadowOf(tokens.menuItem.container.elevation()),
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    transitionProperty: 'backgroundColor, boxShadow',
                                    ...springTransition(springFrom(md, 'fastEffects'), bezierFrom(md, 'standard')),
                                    // Clips this row's ink to its own rounded frame.
                                    overflow: 'hidden',
                                  },
                                  motion.style,
                                ]}
                                activeStyle={shadowOf(set().pressed.container.elevation())}
                                hoverStyle={{
                                  backgroundColor: layered(set().hovered.stateLayer.opacity()),
                                  ...shadowOf(set().hovered.container.elevation()),
                                }}
                                focusStyle={{
                                  backgroundColor: layered(set().focused.stateLayer.opacity()),
                                  ...shadowOf(set().focused.container.elevation()),
                                }}
                              >
                                {/* The pressed ink (non-Android), clipped by this row. */}
                                {IS_ANDROID
                                  ? null
                                  : rowRipple.ink(colors().stateLayer)}
                                {renderItemIcon(
                                  item().icon,
                                  tokens.menuItem.icon.size(),
                                  colors().content,
                                  rowDisabled() && typeof item().icon !== 'string'
                                    ? FAB_MENU_DISABLED_CONTENT_OPACITY
                                    : null,
                                )}
                                <Text
                                  style={[
                                    tokens.menuItem.labelText.type(),
                                    { color: colors().label ?? colors().content },
                                  ]}
                                >
                                  {item().label}
                                </Text>
                              </View>
                            )
                          }}
                        </Each>
                      </View>
                    </Scroll>
                  </View>
                </Overlay>
              </>
            </If>
          )}
      {/* The anchor: one persistent host for the FAB ↔ close-button transform. */}
      <View
        ref={node => (anchorNode = node)}
        role="button"
        disabled={props.disabled}
        onPress={props.disabled
          ? undefined
          : () => props.onChange?.(!props.open)}
        // Two labeling rules for one element: closed it is the FAB and describes
        // the menu it opens (the caller's `anchorLabel`); open it is the close
        // button, "Toggle menu". On the web it stays the FAB.
        accessibilityLabel={openCloseButton()
          ? 'Toggle menu'
          : (props.anchorLabel ?? 'Toggle menu')}
        // fab-menu/accessibility.md §Labeling elements: the close button reports
        // expanded/collapsed — but a disabled anchor renders no menu.
        accessibilityState={{ disabled: props.disabled, expanded: props.open && !props.disabled }}
        // A 40dp small FAB still has to reach the 48dp target.
        hitSlop={hitSlopForTarget(
          openCloseButton()
            ? tokens.closeButton.container.height()
            : closed().height,
          openCloseButton()
            ? tokens.closeButton.container.height()
            : closed().height,
        )}
        testID={props.testID
          ? `${props.testID}-fab`
          : undefined}
        onTouchStart={(e) => {
          if (!props.disabled)
            ripple.touchProps.onTouchStart(e)
        }}
        onPressDown={(e) => {
          if (!props.disabled) {
            ripple.touchProps.onPressDown(e)
            void springTo(press.scale, FAB_PRESS_SCALE, springPresetFrom(md, 'fastSpatial'))
          }
        }}
        onPressUp={() => {
          ripple.touchProps.onPressUp()
          if (!props.disabled) {
            void springTo(press.scale, 1, springPresetFrom(md, 'fastSpatial'))
          }
        }}
        onLayout={(e) => {
          ripple.touchProps.onLayout(e)
          props.onAnchorLayout?.(e)
        }}
        android={{
          ripple: {
            color: withAlpha(anchorColors().stateLayer, anchorLayerOpacity('pressed')),
            foreground: true,
          },
        }}
        hoverStyle={{
          backgroundColor: blend(
            anchorColors().container,
            anchorColors().stateLayer,
            anchorLayerOpacity('hovered'),
          ),
          ...shadowStyle(anchorShadow().hover),
        }}
        focusStyle={{
          backgroundColor: blend(
            anchorColors().container,
            anchorColors().stateLayer,
            anchorLayerOpacity('focused'),
          ),
        }}
        disabledStyle={{
          backgroundColor: tokens.disabled.containerColor(),
          // No disabled rows in the hub sets; shadow dropped per the Button/Fab precedent.
          boxShadow: 'none',
        }}
        style={[
          {
            height: openCloseButton()
              ? tokens.closeButton.container.height()
              : closed().height,
            width: openCloseButton()
              ? tokens.closeButton.container.width()
              : props.label != null
                ? undefined
                : (closed().width ?? undefined),
            paddingLeft:
              !openCloseButton() && props.label != null
                ? (closed().leadingSpace ?? undefined)
                : undefined,
            paddingRight:
              !openCloseButton() && props.label != null
                ? (closed().trailingSpace ?? undefined)
                : undefined,
            columnGap:
              !openCloseButton() && props.label != null
                ? (closed().iconLabelSpace ?? undefined)
                : undefined,
            borderRadius: openCloseButton()
              ? cornerRadiusFrom(
                  md,
                  tokens.closeButton.container.shape(),
                  tokens.closeButton.container.height(),
                )
              : cornerRadiusFrom(md, closed().shape, closed().height),
            backgroundColor: anchorColors().container,
            ...shadowStyle(anchorShadow().rest),
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            alignSelf: 'flex-start',
            // The transform approximates the official FastSpatial progress spring.
            transitionProperty: 'backgroundColor, boxShadow, borderRadius',
            ...springTransition(springFrom(md, 'fastEffects'), bezierFrom(md, 'standard')),
            ...noTransitionWhenReduced(),
            overflow: 'hidden',
          },
          press.style,
          props.style,
        ]}
      >
        {/* The pressed ink (non-Android), clipped by this view. */}
        {IS_ANDROID
          ? null
          : ripple.ink(anchorColors().stateLayer)}
        <View style={icon.style}>
          <Icon
            name="close"
            size={openCloseButton()
              ? tokens.closeButton.icon.size()
              : closed().iconSize}
            color={anchorContent()}
          />
        </View>
        {!openCloseButton() && props.label != null
          ? (
              <Text style={[
                labelTypeStyle(),
                {
                  color: anchorLabel(),
                },
              ]}
              >{props.label}
              </Text>
            )
          : null}
      </View>
    </View>
  )
}
