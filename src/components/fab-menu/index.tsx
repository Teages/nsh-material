/**
 * MD3 Expressive FAB menu for nsh, rebuilt on the token-data architecture
 * (the menu's own rows — colors, geometry, elevation and the label typescale:
 * ./tokens.ts, hub namespace `comp.fabMenu.*`; the anchor's closed state:
 * ../fab/tokens.ts — the FAB's own md.comp.fab.* / md.comp.extended-fab.*
 * trees, read through `fabColorSources`/`fabMetrics`; ./tokens.json keeps only
 * the provenance/motion/behavior records; ../fab/index.tsx is the anchor
 * reference, ../segmented-button/index.tsx the per-row press-host reference).
 *
 * ── Where every value comes from (fab-menu.json cites sources) ────────
 * - Every applied value is a COMPONENT TOKEN: the menu's own rows live in
 *   ./tokens.ts (comp.fabMenu.* — closeButton/menuItem geometry, the label
 *   typescale, the three close-button sets, the three list-item sets and the
 *   disabled derivations), the anchor's closed state in ../fab/tokens.ts
 *   (comp.fab.* and comp.extendedFab.*) — see the actual bullet list below.
 * - Hub docs/components/fab-menu/ (all four snapshots, 2026-05-18): ONE
 *   common set (md.comp.fab-menu) + THREE color configurations, each with
 *   a close-button set (plain primary/secondary/tertiary — "Contrasting
 *   close button and item colors") and a list-item set
 *   (*-container). Items: 56dp full-round rows, title-medium label, 24dp
 *   icon, 24/8/24 paddings, 4dp between items, elevation L0 → L4 on
 *   hover, L3 focused/pressed. Close button: 56×56, icon 20, elevation
 *   L3 → L4 on hover. The 8dp close-button between-space separates the
 *   item column from the anchor (androidx maps the same token).
 * - The color set follows the anchor's `fabVariant` (guidelines: pair
 *   the menu set with the FAB color style); `surface` maps to the
 *   primary sets — no surface set exists (fab-menu.json apiMapping). The
 *   rows are ./tokens.ts references (close = plain colors, items =
 *   -container; disabled = on-surface @12%/@38% derivations).
 * - ELEVATIONS are whole `md.sys.elevation.level*` rows (dp + boxShadow)
 *   re-tinted with the set's `container.shadowColor`; the per-state
 *   state-layer OPACITIES are the sets' own sys rows — no level names or
 *   opacity literals in this file.
 * - Color DELTA vs the legacy build: items were neutral
 *   surfaceContainer pills; the official sets (primary-container by
 *   default) now apply — recorded in fab-menu.json (legacy + the ruling
 *   that spec values are applied even when they change the look).
 *
 * ── The anchor transform (hub Behavior: "The FAB should transform into
 * the close button of the FAB menu") ──────────────────────────────────
 * The anchor is ONE persistent press host rendering BOTH official
 * endpoints from data: closed = the FAB itself (../fab/tokens.ts — the
 * regular/extended size rows + the `fabVariant` color set, the same token
 * rows Fab renders, read through `fabMetrics`/`fabColorSources`); open =
 * the close button (56×56 full-round, plain primary
 * container, on-primary icon at 20dp). The color/elevation/shape lerp
 * rides the fast-effects background/boxShadow/borderRadius transition
 * (theme.ts springTransition — documented approximation of the official
 * FastSpatial progress spring, fab-menu.json motion.toggle). The
 * official Add→Close swap renders as the close glyph rotating
 * −135°↔0° (SPRING_FAST_SPATIAL) — the legacy 135° add rotation; the
 * two glyphs are the same cross 45° apart, so closed it draws exactly
 * the plus. Deviations: the 24↔20 icon size swaps discretely (the
 * procedural Canvas size is not animatable), and a labeled anchor
 * collapses to the icon-only close button with an instant width change
 * (the hub marks extended FABs not used with the menu — non-recommended
 * usage; the legacy build kept the label visible).
 *
 * ── The stagger (androidx evidence; the hub motion tables are silent) ─
 * Officially the visible item COUNT springs with SlowEffects while each
 * item expands its width (FastSpatial) and alpha (FastEffects). Engine
 * mapping (fab-menu.json motion.stagger): per-item entrance — the alpha
 * rides the official FastEffects SPRING and the width expansion renders
 * as a 12pt FastSpatial spring rise (AnimatedValue cannot bind width;
 * rows hug their content) — each delayed index×40ms (the legacy
 * approximation of the count spring). The stagger is strictly cosmetic —
 * opacity/translate only, never the rows' presence. Exits stay instant
 * (legacy; the official springs the count back). [An interim ~150ms
 * alpha-timing projection (2026-10-30) under a since-disproved "headless
 * springs never resolve" hypothesis was reverted the same day: the
 * item-text failures were fixture geometry — upward menus above the
 * first Scroll rows clip at the scroll content origin — fixed by a top
 * spacer in playground/fixtures/fab-menu.tsx.]
 *
 * ── Single press-feedback strategy (Button/Fab precedent) ────────────
 * The ANCHOR and EACH ROW are their own press hosts: Android draws the
 * native `android.ripple` (the set's content color at the pressed
 * state-layer alpha), every other platform renders the ported ./ripple
 * ink, clipped by the host's own rounded frame (overflow hidden).
 * Hover/focus are flat state-layer blends on the element itself —
 * state-layer overlay children are banned. Pressed elevation: rows lift
 * L0→L3 and the anchor stays at its rest L3 (activeStyle carries the
 * pressed shadow only where it differs from rest; the ripple carries the
 * pressed tint on every platform).
 *
 * ── Preserved legacy behavior (hub-silent → keep) ─────────────────────
 * `open` is CONTROLLED (onChange reports; the caller owns state). Item
 * press → onAction(id) then close; Escape closes while open (scoped
 * keymap + cleanup, keyboard dismissed first; no hub/androidx
 * counterpart — androidx wires only Tab focus order). NO scrim: none
 * exists in any hub set and androidx draws none; taps outside don't
 * close. Disabled FABs never open (and an open state forced by the
 * caller while disabled renders no items); itemDisabled rows render the
 * md.sys.state disabled defaults (container 12% / content 38% — no
 * disabled rows exist in any hub set) and take no presses.
 *
 * ── Icon contract (Button precedent) ──────────────────────────────────
 * A row's `icon` accepts an icon NAME (rendered at the 24dp token, in
 * the set's content color — disabled included) or a JSX element
 * (escape hatch: caller owns size and color; element icons fade at the
 * disabled content opacity while disabled).
 *
 * EVIDENCE BOUNDARY: the headless tests read TEXT spans (and onLayout
 * frames) only — CONTAINER colors (the anchor's open close-button fill, the
 * item fills) and the Canvas-drawn icons are not headlessly readable, so those
 * assertions run against the exported resolvers (fixture probes) and verify
 * the RESOLVER + token data, not the rendered nodes; rendered visuals are the
 * CDP verification wave's job. The label TEXTS (item label type + colors, the
 * disabled content color) and the anchor FRAME (closeButton container
 * width/height) ARE real renderer facts and are asserted as such.
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component
 * bodies (the body runs once per mount) — open/variant resolution lives
 * in `computed`s and every reactive read sits inside a JSX expression.
 */

import type { JSX } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/component-tokens'
import type { IconName } from '../../foundation/icon'

import type { ElevationRow } from '../../foundation/material-theme'
import type { FabVariant } from '../fab'
import type { ExtendedFabTokenContract, FabSpecTokenContract } from '../fab/tokens'
import type { FabMenuTokenContract } from './tokens'
import { Animated, cleanup, computed, createMotion, effect, Keyboard, keymap, platform, Text, View } from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { Icon } from '../../foundation/icon'
import { useMaterialTheme } from '../../foundation/material-theme'
import { springPresetFrom } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'

import {
  blend,
  cornerRadius,
  hitSlopForTarget,
  shadowWithColor,
  springFrom,
  springTransition,
  withAlpha,
} from '../../foundation/theme'
import {
  EXTENDED_FAB_TOKEN_NAME,
  EXTENDED_FAB_TOKENS,

  FAB_SPEC_TOKEN_NAME,
  FAB_SPEC_TOKENS,
  fabColorSources,
  fabMetrics,

} from '../fab/tokens'

import fabData from '../fab/tokens.json'
import {
  FAB_MENU_DISABLED_CONTENT_OPACITY,
  FAB_MENU_TOKEN_NAME,
  FAB_MENU_TOKENS,

} from './tokens'
import data from './tokens.json'

export * from './tokens'

/**
 * An item icon slot: a name from ./icon (sized + colored by the
 * component) or a caller-built element (caller owns size and color).
 */
export type FabMenuItemIcon = IconName | JSX.Element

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
   * `onChange(!open)` instead of mutating internal state.
   */
  open: boolean
  /** Open-state requests: FAB toggle, item selection (always `false`), Escape. */
  onChange?: (open: boolean) => void
  /** Called with a pressed item's id (before the closing `onChange(false)`). */
  onAction?: (id: string) => void
  /**
   * The anchor FAB's label (turns it into the extended form). The hub
   * guidance marks extended FABs as not used with the menu, but the labeled
   * anchor is a live caller option, not a compatibility shim; while open it
   * collapses to the icon-only 56dp close button (fab-menu.json
   * motion.toggle).
   */
  label?: string
  /**
   * Screen-reader label for the anchor FAB (default "Toggle menu" —
   * hub accessibility, Android labeling: toggle menu + expanded state,
   * applied through accessibilityState.expanded).
   */
  anchorLabel?: string
  /**
   * The anchor FAB's colorway — picks the menu color set (guidelines:
   * pair the menu set with the FAB color style; `surface` maps to the
   * primary sets, fab-menu.json apiMapping).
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
 * ../fab/tokens.json behavior.pressScale — the Expressive press squash (no
 * pressed shape exists in any FAB or fab-menu set, so no corner morph rides
 * it).
 */
const FAB_PRESS_SCALE = (fabData.behavior as unknown as { pressScale: number }).pressScale

/**
 * androidx's `FabMenuItemMinWidth = ListItemContainerHeight` (56dp). The hub
 * publishes NO min-width row, so this is NOT a token leaf — it stays the
 * androidx-only record in ./tokens.json (`androidxDelta.menuItemMinWidth`) and
 * is applied as the row's width floor (single source, no duplicated column).
 */
const FAB_MENU_MIN_WIDTH = (
  data.androidxDelta as unknown as { menuItemMinWidth: { value: number } }
).menuItemMinWidth.value

/**
 * fabVariant → the CLOSE-BUTTON color set
 * (`md.comp.fab-menu.<set>.close-button`; fab-menu.json apiMapping: `surface`
 * has no set — it pairs with the primary set, the androidx defaults).
 */
const SET_FOR_VARIANT: Record<FabVariant, 'primary' | 'secondary' | 'tertiary'> = {
  primary: 'primary',
  secondary: 'secondary',
  tertiary: 'tertiary',
  surface: 'primary',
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
 * Delay between successive item entrances — the legacy approximation of
 * the official SlowEffects count spring (fab-menu.json motion.stagger).
 */
const STAGGER_MS = 40
/**
 * The entrance rise (rendered in place of the official width expansion —
 * AnimatedValue cannot bind width; fab-menu.json motion.stagger).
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
 * probes bind these values as probe COLORS, verifying the RESOLVER + token
 * data, not the rendered nodes (evidence boundary in the header). Pure
 * resolution: call inside JSX/computed when it must be reactive.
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
    = typeof spec === 'string'
      ? (
          <Icon name={spec as IconName} size={size} color={color} />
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
 * -container rows above it (see the header for the sources and the
 * engine mappings).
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
  const fabTokens = useCompTokens<FabSpecTokenContract>(FAB_SPEC_TOKEN_NAME, FAB_SPEC_TOKENS)
  const extendedFabTokens = useCompTokens<ExtendedFabTokenContract>(
    EXTENDED_FAB_TOKEN_NAME,
    EXTENDED_FAB_TOKENS,
  )

  // The Add→Close swap as the legacy rotation morph (fab-menu.json
  // motion.toggle): the close glyph rests at −135° while closed — which
  // draws exactly the add/plus cross — and springs to 0° (the close
  // sign) while open, the fast spatial spring both ways.
  effect(() => {
    Animated.spring(icon.rotate, {
      toValue: props.open
        ? 0
        : -135,
      ...springPresetFrom(md, 'fastSpatial'),
    }).start()
  })

  // Escape closes while open — binding scoped to the open state (effect +
  // cleanup; menu.tsx's "always" pattern), keyboard dismissed first.
  effect(() => {
    if (!props.open || props.disabled)
      return
    const unbind = keymap.bind('escape', () => {
      Keyboard.dismiss()
      props.onChange?.(false)
    })
    cleanup(unbind)
  })

  // Reactive resolution (the body runs once): the closed anchor's FAB metrics
  // flip with the label (a LABELED closed anchor reads md.comp.extended-fab's
  // size sets, a bare one the regular comp.fab row); the color/elevation rows
  // flip with the open state between comp.fab.* and comp.fabMenu.*closeButton.
  const closed = computed(() =>
    fabMetrics(fabTokens, extendedFabTokens, 'medium', props.label != null),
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

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        { position: 'relative', alignSelf: 'flex-start' },
        props.style,
      ]}
    >
      <If when={props.open && !props.disabled}>
        <View
          role="menu"
          testID={props.testID
            ? `${props.testID}-menu`
            : undefined}
          style={{
            // Hangs ABOVE the anchor, right-aligned (androidx default
            // horizontalAlignment = Alignment.End; hub: trailing edge).
            position: 'absolute',
            bottom: '100%',
            right: 0,
            zIndex: 10,
            alignItems: 'flex-end',
            rowGap: tokens.menuItem.betweenSpace(),
            marginBottom: tokens.closeButton.betweenSpace(),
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

              // Staggered entrance, played once on mount (mount = open;
              // unmount cleanup stops a mid-flight animation). The alpha is
              // the official FastEffects spring; the rise keeps the
              // official FastSpatial spring — both strictly cosmetic
              // (opacity/translate only, never the rows' presence).
              effect(() => {
                const enter = Animated.parallel([
                  // The official per-item alpha spring (FastEffects).
                  Animated.spring(motion.opacity, {
                    toValue: 1,
                    ...springPresetFrom(md, 'fastEffects'),
                  }),
                  // The official per-item width spring (FastSpatial),
                  // rendered as the rise (see header §stagger).
                  Animated.spring(motion.translateY, {
                    toValue: 0,
                    ...springPresetFrom(md, 'fastSpatial'),
                  }),
                ])
                const i = index()
                const delayed
                  = i > 0
                    ? Animated.sequence([
                        Animated.delay(i * STAGGER_MS),
                        enter,
                      ])
                    : enter
                delayed.start()
                cleanup(() => delayed.stop())
              })

              return (
                <View
                  role="menuitem"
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
                  onHoverMove={rowRipple.touchProps.onHoverMove}
                  onHoverOut={rowRipple.touchProps.onHoverOut}
                  onPressDown={() => {
                    if (!rowDisabled())
                      rowRipple.touchProps.onPressDown()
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
                      borderRadius: cornerRadius(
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
                      ...springTransition(springFrom(md, 'fastEffects')),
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
      </If>
      {/* The anchor: ONE persistent host for the FAB ↔ close-button
       * transform (see header §anchor). */}
      <View
        role="button"
        disabled={props.disabled}
        onPress={props.disabled
          ? undefined
          : () => props.onChange?.(!props.open)}
        accessibilityLabel={props.anchorLabel ?? 'Toggle menu'}
        accessibilityState={{ disabled: props.disabled, expanded: props.open }}
        hitSlop={hitSlopForTarget(closed().height, closed().height)}
        testID={props.testID
          ? `${props.testID}-fab`
          : undefined}
        onTouchStart={(e) => {
          if (!props.disabled)
            ripple.touchProps.onTouchStart(e)
        }}
        onHoverMove={ripple.touchProps.onHoverMove}
        onHoverOut={ripple.touchProps.onHoverOut}
        onPressDown={() => {
          if (!props.disabled) {
            ripple.touchProps.onPressDown()
            Animated.spring(press.scale, {
              toValue: FAB_PRESS_SCALE,
              ...springPresetFrom(md, 'fastSpatial'),
            }).start()
          }
        }}
        onPressUp={() => {
          ripple.touchProps.onPressUp()
          if (!props.disabled) {
            Animated.spring(press.scale, {
              toValue: 1,
              ...springPresetFrom(md, 'fastSpatial'),
            }).start()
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
          // Button/Fab precedent (fab-menu.json disabled.disabledSource).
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
              ? cornerRadius(
                  tokens.closeButton.container.shape(),
                  tokens.closeButton.container.height(),
                )
              : cornerRadius(closed().shape, closed().height),
            backgroundColor: anchorColors().container,
            ...shadowStyle(anchorShadow().rest),
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            alignSelf: 'flex-start',
            // The transform: container color, elevation shadow and (for a
            // labeled anchor) the corner radius ride the fast-effects
            // transition approximating the official FastSpatial progress
            // spring (fab-menu.json motion.toggle).
            transitionProperty: 'backgroundColor, boxShadow, borderRadius',
            ...springTransition(springFrom(md, 'fastEffects')),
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
