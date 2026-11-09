/**
 * MD3 Expressive FAB menu: a FAB anchor that transforms into the menu's close
 * button over a vertical column of 56dp `-container` rows. The open anchor and
 * each row are their own press host, and the entrance stagger is cosmetic
 * (opacity/translate only). The hub's fab-menu pages define no motion tokens,
 * so the stagger and toggle springs follow androidx's motion scheme — both
 * ways: the entrance reveals bottom-first (the count rising past the
 * anchor-adjacent row first) and the close counts down (rows un-reveal
 * top-first, the anchor-adjacent rows stay longest); an interrupted phase
 * reverses from the reveal line's current position (androidx retargets its
 * count from the current value), and the column stays mounted until the
 * leave lands (menu.tsx's exit bookkeeping).
 *
 * References:
 * - .agents/skills/material-design/references/components/fab-menu/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/FloatingActionButtonMenu.kt
 */

import type { JSX, ViewRef } from 'nsh'
import type { IconSource } from '../../foundation/icon'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'

import type { ElevationRow } from '../../foundation/token/material-theme'
import type { FabVariant } from '../fab'
import type { ExtendedFabTokenContract, FabSpecTokenContract } from '../fab/tokens'
import type { FabMenuTokenContract } from './tokens'
import { Animated, cleanup, computed, createMotion, effect, Keyboard, Overlay, platform, reduceMotion, setAccessibilityFocus, signal, Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { noTransitionWhenReduced, springPresetFrom, springTo } from '../../foundation/motion'
import { OutsideCatcher } from '../../foundation/outside-catcher'
import { createRipple } from '../../foundation/ripple'
import { blend, hitSlopForTarget, shadowWithColor, springTransition, withAlpha } from '../../foundation/style'

import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import {
  EXTENDED_FAB_TOKEN_NAME,
  EXTENDED_FAB_TOKENS,
  FAB_SPEC_TOKEN_NAME,
  FAB_SPEC_TOKENS,
  fabColorSources,
  fabMetrics,
} from '../fab/tokens'
import {
  FAB_MENU_DISABLED_CONTENT_OPACITY,
  FAB_MENU_TOKEN_NAME,
  FAB_MENU_TOKENS,
} from './tokens'

export * from './tokens'

// UNIMPLEMENTED(behavior): scrolling — .agents/skills/material-design/references/components/fab-menu/accessibility.md "When the FAB menu can scroll, make sure the items scroll behind the close button. The close button should always be easy to access and unobstructed." / guidelines.md §Scrolling "When window height is limited, like when viewing phones in horizontal orientation, FAB menu items can scroll. The items should scroll behind the close button."; this column is a plain View with no height cap, so a short window overflows instead of scrolling.
// UNIMPLEMENTED(variant, platform): the web presentation — .agents/skills/material-design/references/components/fab-menu/specs.md §Measurements "On web, the FAB menu opens from the FAB, and inherits its states and specs from the baseline menu component. The gap between the FAB and menu can vary, but 4dp is recommended."; this renderer draws the Expressive close-button-plus-pill-column layout on every platform.
// UNIMPLEMENTED(configuration): anchor FAB sizes — .agents/skills/material-design/references/components/fab-menu/guidelines.md §Adaptive layout "The FAB menu can open from any sized FAB. Use with a FAB size suitable for the window size class."; the closed anchor is pinned to the regular 56dp FAB metrics (the open close button is the hub's one 56dp size).

/**
 * An item icon slot: a name from ./icon (sized + colored by the
 * component) or a caller-built element (caller owns size and color).
 */
export type FabMenuItemIcon = IconSource | JSX.Element

/** One FAB menu entry. */
export interface FabMenuItem {
  id: string
  label: string
  /**
   * Optional leading icon: a name (recommended — colored per the set and
   * disabled state) or an element (caller owns its color).
   */
  icon?: FabMenuItemIcon
}

export interface FabMenuProps {
  /**
   * The menu's entries, in order (first at the top). Guidelines: 2–6
   * closely related actions (not enforced).
   */
  items: FabMenuItem[]
  /**
   * Whether the menu is open — CONTROLLED; the FAB press reports
   * `onChange(!open)` instead of mutating internal state. While open the
   * screen reader's focus starts on the close button (the FAB element itself
   * — fab-menu/accessibility.md §Initial focus: "initial focus remains on the
   * close button"), not on the first item; Tab then walks the items from the
   * top down.
   */
  open: boolean
  /**
   * Open-state requests: FAB toggle, item selection (always `false`), an
   * outside press, Escape. Escape and the Android back button also return the
   * screen reader's focus to the close button (the anchor); an outside press
   * leaves it where it landed on the desktops (the press goes through), and
   * an item's action owns where the focus goes next.
   */
  onChange?: (open: boolean) => void
  /** Called with a pressed item's id (before the closing `onChange(false)`). */
  onAction?: (id: string) => void
  /**
   * The anchor FAB's label (turns it into the extended form). The hub guidance
   * marks extended FABs as not used with the menu, but the labeled anchor is a
   * live caller option; while open it collapses to the icon-only 56dp close
   * button.
   */
  label?: string
  /**
   * The CLOSED FAB's screen-reader label — the web rule: "The FAB's
   * accessibility label should describe the menu that the FAB will open."
   * (fab-menu/accessibility.md §Labeling elements, Web). While open the same
   * element is the close button, whose label is "Toggle menu" with the
   * expanded state (the page's Android labeling), so this label applies only
   * to the closed state. Default "Toggle menu" — generic but safe when the
   * caller names nothing.
   */
  anchorLabel?: string
  /**
   * The anchor FAB's colorway — picks the menu color set (guidelines: pair the
   * menu set with the FAB color style; `surface` maps to the primary sets).
   */
  fabVariant?: FabVariant
  /** Disables the anchor FAB; no menu can open. */
  disabled?: boolean
  /**
   * Rows whose id maps to true render with the md.sys.state disabled
   * defaults and take no presses.
   */
  itemDisabled?: (id: string) => boolean
  /**
   * Test id: the anchor gets `<testID>-fab`, the column `<testID>-menu`,
   * each row `<testID>-item-<id>`.
   */
  testID?: string
  /**
   * Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles).
   */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

/**
 * The Expressive press squash — not a hub token (no FAB or fab-menu set defines
 * a pressed shape, so no corner morph rides it); the same value ../fab applies.
 */
const FAB_PRESS_SCALE = 0.97

/**
 * androidx `FabMenuItemMinWidth = ListItemContainerHeight` (56dp) — the row's
 * width floor. The hub publishes no min-width row, so it is not a token leaf.
 */
const FAB_MENU_MIN_WIDTH = 56

/**
 * fabVariant → the CLOSE-BUTTON color set. `surface` has no set of its own; it
 * pairs with the primary set (the androidx defaults).
 */
const SET_FOR_VARIANT: Record<FabVariant, 'primary' | 'secondary' | 'tertiary'> = {
  primary: 'primary',
  secondary: 'secondary',
  tertiary: 'tertiary',
  surface: 'primary',
  primaryTone: 'primary',
  secondaryTone: 'secondary',
  tertiaryTone: 'tertiary',
}

/**
 * fabVariant → the LIST-ITEM color set
 * (`md.comp.fab-menu.<set>-container`).
 */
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

/**
 * An elevation row's nsh style channel (`boxShadow`), re-tinted with the
 * color set's `container.shadowColor` row (`shadowWithColor` — the same channel
 * ../fab uses); a `null` row paints nothing (the L0 item rows at rest).
 */
function rowShadow(row: ElevationRow, shadowColor: string): { boxShadow?: string } {
  const shadow = shadowWithColor(row.boxShadow, shadowColor)
  return shadow === null
    ? {}
    : { boxShadow: shadow }
}

/**
 * Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ink.
 */
const IS_ANDROID = platform.os === 'android'

/**
 * Stagger unit between successive item reveals — an approximation of the
 * official SlowEffects count spring, driven both ways (entrance bottom-first,
 * exit top-first); an interrupted phase subtracts the phase's head start.
 */
const STAGGER_MS = 40
/**
 * The entrance rise / exit fall, rendered in place of the official width
 * expansion (AnimatedValue cannot bind width; the rows hug their content).
 */
const ITEM_ENTER_RISE = 12

/**
 * Resolved colors for one element state. `stateLayer` is the PRESSED
 * state-layer color (it feeds the android ripple / the ink and is unused while
 * disabled — the engine skips hover/focus/active — and then reported for
 * completeness). `content` is the element's icon color; `label` is the element's
 * `label-text.color` row (the list-item sets publish their own label row, the
 * labeled anchor's comes from comp.extendedFab — absent when the element draws
 * no label).
 */
export interface FabMenuColors {
  container: string
  content: string
  stateLayer: string
  label?: string
}

/**
 * The ANCHOR's resolved colors for one state, read from the component token
 * trees: closed = the `fabVariant` colorway (`fabTokens` — the icon-only form
 * reads comp.fab.<set>, a LABELED closed anchor reads the separate
 * comp.extendedFab.<set> color rows through `fabColorSources`), open = the
 * close-button set (`comp.fabMenu.<set>.closeButton.*`, `tokens`), disabled =
 * the md.sys.state defaults (`comp.fabMenu.disabled.*`).
 *
 * Both trees are REQUIRED parameters: the component passes the trees it bound
 * in its body, so a caller cannot observe a different value than the one
 * painted. Exported because the headless API reads TEXT spans only — fixture
 * probes bind these values as probe COLORS (the resolver, not the rendered
 * nodes). Pure resolution: call inside JSX/computed when it must be reactive.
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
  // The OPEN anchor is the close button: those sets only exist for the three
  // plain colorways, so `surface` falls back to the primary set.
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

/**
 * One ITEM row's resolved colors: the set for the `fabVariant`
 * (`comp.fabMenu.<set>-container`.listItem), disabled = the md.sys.state
 * defaults. The row's `icon.color` and `labelText.color` are separate rows
 * (identical in every hub set) and each feeds its own element. Same evidence
 * boundary and the same required-tree rule as [[fabMenuAnchorColors]].
 */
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

/**
 * Renders an item icon slot per the icon contract (name → sized + colored
 * Icon; element → untouched, fading at the disabled content opacity while
 * disabled — named icons arrive pre-colored).
 */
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

/**
 * A FAB that transforms into the close button of a vertical menu of
 * `-container` rows above it.
 */
export function FabMenu(props: FabMenuProps) {
  const ripple = createRipple()
  const press = createMotion()
  const icon = createMotion()
  /**
   * The menu's own component tokens (md.comp.fab-menu.*) and the FAB's
   * (md.comp.fab.* — the anchor's CLOSED state IS the FAB), bound to the
   * nearest theme. Bound here, in the body, because a context lookup happens
   * once; an UNREGISTERED menu still renders (the defaults live in the
   * component definitions).
   */
  const tokens = useCompTokens<FabMenuTokenContract>(FAB_MENU_TOKEN_NAME, FAB_MENU_TOKENS)
  // The reading scope for every spring below (sys.motion.spring overrides).
  const md = useMaterialTheme()
  /**
   * The anchor/close button's view: the open pass focuses it, the keyboard
   * cancel returns to it.
   */
  let anchorNode: ViewRef | undefined
  const fabTokens = useCompTokens<FabSpecTokenContract>(FAB_SPEC_TOKEN_NAME, FAB_SPEC_TOKENS)
  const extendedFabTokens = useCompTokens<ExtendedFabTokenContract>(
    EXTENDED_FAB_TOKEN_NAME,
    EXTENDED_FAB_TOKENS,
  )

  // The Add→Close swap as the legacy rotation morph: the close glyph rests at
  // −135° while closed — which draws exactly the add/plus cross — and springs
  // to 0° (the close sign) while open, the fast-spatial spring both ways.
  effect(() => {
    void springTo(
      icon.rotate,
      props.open
        ? 0
        : -135,
      springPresetFrom(md, 'fastSpatial'),
    )
  })

  // Every dismissal request funnels here (../menu's anchored mode): an
  // outside press (the Overlay's `onPressOutside` — the engine excludes the
  // anchor and the column itself, so the FAB's own toggle stays sole owner
  // of its press) and Escape / the Android back button (the top overlay's
  // `onCancel`), so no keymap binding here.
  const dismiss = () => {
    if (props.open && !props.disabled) {
      Keyboard.dismiss()
      props.onChange?.(false)
    }
  }
  /**
   * Escape / the Android back button: dismiss and put the screen reader's
   * focus back on the close button (the anchor) — the FAB menu's own page
   * puts the focus there first (fab-menu/accessibility.md §Initial focus), so
   * a keyboard dismissal returns to it. The outside presses do NOT move the
   * focus: on the desktops their press continues to the control it landed
   * on, and an item's action owns where the app goes next.
   */
  const cancel = () => {
    if (!props.open || props.disabled)
      return
    dismiss()
    const node = anchorNode
    if (node)
      setAccessibilityFocus(node)
  }

  // fab-menu/accessibility.md §Initial focus: "When the FAB is selected, the
  // menu opens, and initial focus remains on the close button, which takes
  // the place of the original FAB." The anchor IS that close button here (one
  // persistent host whose glyph morphs), so the open pass focuses it — NOT
  // the first row: the component page's rule overrides the generic
  // menus/accessibility.md "first menu item" rule for this component. A
  // disabled anchor renders no menu, so it gets no pass. Effects run after
  // the elements of the pass exist (reactivity.md §effect), so the ref is set.
  effect(() => {
    if (!props.open || props.disabled)
      return
    const node = anchorNode
    if (node)
      setAccessibilityFocus(node)
  })

  // Exit bookkeeping (menu.tsx's): the column mounts when the menu becomes
  // visible and stays mounted until the rows' leave stagger lands — the
  // unmount decision lives with the motions, so a close always animates out.
  // `exitSeq` invalidates stale leaves (only the LATEST leave may unmount);
  // `phaseAt` timestamps each open↔close flip so an interrupted phase
  // reverses from the reveal line's current position (androidx's count
  // retargeting from its current value) instead of replaying.
  const mounted = signal(false)
  const exiting = signal(false)
  let exitSeq = 0
  let phaseAt = 0
  effect(() => {
    phaseAt = Date.now()
    if (props.open && !props.disabled) {
      exitSeq++
      exiting.set(false)
      mounted.set(true)
      return
    }
    if (!mounted())
      return
    // No rows: nothing plays (or reports) the leave — unmount at once.
    if (props.items.length === 0) {
      exiting.set(false)
      mounted.set(false)
      return
    }
    exiting.set(true)
  })
  /** The last row's leave reports here (see the per-row effect below). */
  const reportExit = (s: number) => {
    if (s === exitSeq)
      mounted.set(false)
  }

  // Reactive resolution (the body runs once): the closed anchor's FAB metrics
  // flip with the label (a LABELED closed anchor reads md.comp.extended-fab's
  // size sets, a bare one the regular comp.fab row); the color/elevation rows
  // flip with the open state between comp.fab.* and comp.fabMenu.*closeButton.
  const closed = computed(() =>
    fabMetrics(fabTokens, extendedFabTokens, 'regular', props.label != null),
  )
  /**
   * The anchor's rest/hover boxShadow channel: the closed state reads the fab
   * token tree's `ElevationRow`s, the open state the close-button set's
   * (`closeButton.container.elevation` at rest + `hovered.container.elevation`)
   * — both re-tinted with the set's `container.shadowColor` row.
   */
  const anchorShadow = computed(() => {
    if (props.open) {
      const close = tokens[SET_FOR_VARIANT[props.fabVariant ?? 'primary']].closeButton
      return {
        // The REST elevation is the common set's `closeButton.container.elevation`
        // (L3); the color set only publishes the interaction elevations.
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
  /**
   * One anchor interaction-state opacity: the open close-button set's own sys
   * row, the closed anchor the FAB set's (both 0.08 / 0.1 / 0.1).
   */
  const anchorLayerOpacity = (state: 'hovered' | 'focused' | 'pressed'): number => {
    if (props.open) {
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
      { open: props.open, variant: props.fabVariant, labeled: props.label != null },
      tokens,
      fabTokens,
      extendedFabTokens,
    )
  // Disabled content color for the icon/label (disabledStyle only reaches
  // the container; fab.tsx's contentColor precedent). The labeled anchor's
  // Text reads the extended set's label-text.color row.
  const anchorContent = () =>
    props.disabled
      ? tokens.disabled.contentColor()
      : anchorColors().content
  const anchorLabel = () =>
    props.disabled
      ? tokens.disabled.contentColor()
      : (anchorColors().label ?? anchorColors().content)
  // The extended form's label typescale (icon-only forms carry no label).
  const labelTypeStyle = computed(() => closed().type ?? undefined)
  /** The wrapper view: the menu column's Overlay anchor. */
  let host: ViewRef | undefined
  /**
   * Bumped on every (re-)placement of the column: the core follows the
   * anchor, and each report re-measures the catcher's anchor hole
   * (../foundation/outside-catcher).
   */
  const placed = signal(0)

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
      <If when={mounted()}>
        <>
          {/* Touch screens: the outside press must only dismiss — the same
              catcher nsh-base Popover mounts on touch, with the anchor
              exempted (foundation/outside-catcher: a press on the FAB is
              INSIDE the overlay per the core, and while open the FAB IS the
              close button — its toggle keeps its press and its feedback);
              the desktops close through the anchored overlay's
              `onPressOutside` and let the press go on. Gated on `open`, NOT
              the mount window: the catcher's whole purpose is the open
              state, and a catcher riding the leave stagger would swallow
              the FAB's next press (a rapid toggle stuck closed until the
              leave lands). */}
          {!platform.desktop && props.open && host && (
            <OutsideCatcher
              anchor={host}
              placed={placed}
              onDismiss={dismiss}
              testID={props.testID}
            />
          )}
          {/* The menu column rides the native Overlay: above all other content
              (an in-place column would paint under later siblings), hanging
              ABOVE the anchor, right-aligned (androidx default
              horizontalAlignment = Alignment.End; hub: trailing edge), moved
              below when there is no room above; an outside press, Escape and
              the Android back button close it before they reach what is
              underneath. */}
          <Overlay
            anchor={host}
            placement="top"
            align="end"
            offset={tokens.closeButton.betweenSpace()}
            onPosition={() => placed.update(n => n + 1)}
            onPressOutside={dismiss}
            onCancel={cancel}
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
                  // Per-row state — runs once per row; rows persist across
                  // prop changes, so the ripple instance and the entrance
                  // animation values live for the row's lifetime.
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
                  // The row's own color set (`comp.fabMenu.<set>-container`).
                  const set = () =>
                    tokens[LIST_SET_FOR_VARIANT[props.fabVariant ?? 'primary']].listItem
                  const shadowOf = (row: ElevationRow) => rowShadow(row, set().container.shadowColor())
                  /**
                   * The flat state-layer composite for hover/focus (theme
                   * helper: the opaque container gets a pre-blended
                   * background).
                   */
                  const layered = (alpha: number): string =>
                    blend(colors().container, colors().stateLayer, alpha)

                  // One retargeting motion per row (androidx's persistent-
                  // Animatable pattern): this effect owns the row's whole
                  // animation tree and re-runs on each open↔close flip, stopping
                  // the previous tree — so an interruption can never leave a
                  // pending entrance fighting the leave. Entering staggers
                  // bottom-first (the reveal line rises past the anchor-adjacent
                  // row first), leaving counts down top-first (the anchor-adjacent
                  // rows stay longest, the bottom row lands last and reports the
                  // unmount). The phase's head start (phaseAt) shrinks the delay,
                  // so an interrupted phase reverses from the reveal line's
                  // current position instead of replaying it; the springs start
                  // from the held values, so a mid-fade row reverses where it
                  // is. Reduced motion staggers and flies nothing: the fade
                  // retargets and the rise jumps.
                  effect(() => {
                    const reduced = reduceMotion()
                    const i = index()
                    const entering = !exiting()
                    const n = props.items.length
                    const s = exitSeq
                    // The reveal line's travel in this phase, clamped to one
                    // full sweep: a steady phase replays the whole stagger, an
                    // interrupted one only its remainder.
                    const head = Math.max(0, Math.min(Date.now() - phaseAt, (n - 1) * STAGGER_MS))
                    const delay = reduced
                      ? 0
                      : Math.max(
                          0,
                          (entering
                            ? n - 1 - i
                            : i) * STAGGER_MS - head,
                        )
                    // The rise/fall is spatial: jump it into place when reduced;
                    // the opacity fade below still plays (foundation/motion).
                    if (reduced)
                      motion.translateY.set(entering ? 0 : ITEM_ENTER_RISE)
                    const move = Animated.parallel([
                      // The official per-item alpha spring (FastEffects) both
                      // ways.
                      Animated.spring(motion.opacity, {
                        toValue: entering ? 1 : 0,
                        ...springPresetFrom(md, 'fastEffects'),
                      }),
                      // The official per-item width spring (FastSpatial),
                      // rendered as the rise/fall (see header §stagger).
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
                      // The leave reports the unmount: only the bottom row (the
                      // stagger's last, both ways) and only for the latest
                      // phase — a re-open invalidates the in-flight leave.
                      if (!entering && finished && s === exitSeq && i === n - 1)
                        reportExit(s)
                    })
                    cleanup(() => animated.stop())
                  })

                  return (
                    <View
                      // fab-menu/accessibility.md §Labeling elements, Android:
                      // "FAB menu items should be labeled: … Role: Button". On
                      // the web the same page defers to the menus contract,
                      // where a menu item is `menuitem` (ARIA / nsh's web
                      // mapping); the column stays `role="menu"` on both.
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
                          // comp.fabMenu.menuItem.* — the common rows.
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
                          // md.comp.fab-menu.menu-item.container.elevation (L0 at
                          // rest) re-tinted with the set's shadow-color row.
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
                        // The set's own sys opacity row (hover 0.08), not a
                        // renderer constant.
                        backgroundColor: layered(set().hovered.stateLayer.opacity()),
                        ...shadowOf(set().hovered.container.elevation()),
                      }}
                      focusStyle={{
                        backgroundColor: layered(set().focused.stateLayer.opacity()),
                        ...shadowOf(set().focused.container.elevation()),
                      }}
                    >
                      {/* The pressed ink (non-Android): clipped by this row's
                   * own frame; color = the set's content color. */}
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
                      {/* label-text: the hub's five columns + the DERIVED `type`
                   * aggregate, and the set's own label-text.color row. */}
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
          </Overlay>
        </>
      </If>
      {/* The anchor: ONE persistent host for the FAB ↔ close-button
       * transform (see header §anchor). */}
      <View
        ref={node => (anchorNode = node)}
        role="button"
        disabled={props.disabled}
        onPress={props.disabled
          ? undefined
          : () => props.onChange?.(!props.open)}
        // The two labeling rules name the two states of this one element:
        // closed it is the FAB (describe the menu it opens — the caller's
        // `anchorLabel`), open it is the close button ("Toggle menu" + the
        // expanded state — the Android labeling).
        accessibilityLabel={props.open
          ? 'Toggle menu'
          : (props.anchorLabel ?? 'Toggle menu')}
        // The close button reports the menu's state (fab-menu/accessibility.md
        // §Labeling elements: "State: Expanded or collapsed"); a disabled
        // anchor renders no menu even if the controlled `open` is forced, so
        // it must not report expanded.
        accessibilityState={{ disabled: props.disabled, expanded: props.open && !props.disabled }}
        hitSlop={hitSlopForTarget(closed().height, closed().height)}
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
        onLayout={ripple.touchProps.onLayout}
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
          // Every FAB colorway and close-button set hovers L3 → L4.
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
          // No disabled rows in the hub sets: shadow dropped per the
          // Button/Fab disabled-elevation precedent.
          boxShadow: 'none',
        }}
        style={[
          {
            // comp.fabMenu.closeButton.* while open (the hub's close button),
            // the FAB size rows of comp.fab/comp.extendedFab while closed.
            height: props.open
              ? tokens.closeButton.container.height()
              : closed().height,
            width: props.open
              ? tokens.closeButton.container.width()
              : props.label != null
                ? undefined
                : (closed().width ?? undefined),
            paddingLeft:
              !props.open && props.label != null
                ? (closed().leadingSpace ?? undefined)
                : undefined,
            paddingRight:
              !props.open && props.label != null
                ? (closed().trailingSpace ?? undefined)
                : undefined,
            columnGap:
              !props.open && props.label != null
                ? (closed().iconLabelSpace ?? undefined)
                : undefined,
            borderRadius: props.open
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
            // The transform: container color, elevation shadow and (for a
            // labeled anchor) the corner radius ride the fast-effects
            // transition approximating the official FastSpatial progress
            // spring.
            transitionProperty: 'backgroundColor, boxShadow, borderRadius',
            ...springTransition(springFrom(md, 'fastEffects'), bezierFrom(md, 'standard')),
            // The labeled anchor's corner radius is a shape morph.
            ...noTransitionWhenReduced(),
            overflow: 'hidden',
          },
          press.style,
          props.style,
        ]}
      >
        {/* The pressed ink (non-Android): clipped by this view's own
         * rounded frame; color = the active set's content color. */}
        {IS_ANDROID
          ? null
          : ripple.ink(anchorColors().stateLayer)}
        <View style={icon.style}>
          <Icon
            name="close"
            size={props.open
              ? tokens.closeButton.icon.size()
              : closed().iconSize}
            color={anchorContent()}
          />
        </View>
        {!props.open && props.label != null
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
