/**
 * MD3 Expressive FAB menu for nsh, rebuilt on the token-data architecture
 * (the menu's own non-color rows: ./tokens.json; the menu's color rows:
 * ./tokens.ts; the anchor's closed state: ../fab/tokens.ts — the FAB's own
 * md.comp.fab.* / md.comp.extended-fab.* trees, read through `fabColorSources`/
 * `fabMetrics`; ../fab/index.tsx is the anchor reference,
 * ../segmented-button/index.tsx the per-row press-host reference).
 *
 * ── Where every value comes from (fab-menu.json cites sources) ────────
 * - Colors are COMPONENT TOKENS: the menu's own sets live in
 *   ./tokens.ts (md.comp.fab-menu.*), the anchor's closed state in
 *   ../fab/tokens.ts (md.comp.fab.*) — see the actual bullet list below.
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
 *   rows are ./fab-menu/tokens.ts references (close = plain colors,
 *   items = *-container; disabled = on-surface @12%/@38% derivations).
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
 * springs never resolve" hypothesis was reverted the same day: the R3a
 * item-text failures were fixture geometry — upward menus above the
 * first Scroll rows clip at the scroll content origin — fixed by a top
 * spacer in playground/fab-menu.tsx.]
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
 * EVIDENCE BOUNDARY: the headless tests read TEXT spans only — color
 * assertions run against the exported resolvers (fixture probes) and
 * verify the RESOLVER + token data, not the rendered nodes; rendered
 * visuals are the CDP verification wave's job.
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component
 * bodies (the body runs once per mount) — open/variant resolution lives
 * in `computed`s and every reactive read sits inside a JSX expression.
 */

import type { JSX } from "nsh";
import { Animated, cleanup, computed, createMotion, effect, Keyboard, keymap } from "nsh";
import { Text, View, platform } from "nsh";

import { type ComponentTokenTree, useCompTokens } from "../../foundation/component-tokens";
import {
  FAB_MENU_DISABLED_CONTENT_OPACITY,
  FAB_MENU_TOKENS,
  type FabMenuTokenContract,
} from "./tokens";
import {
  EXTENDED_FAB_TOKEN_NAME,
  EXTENDED_FAB_TOKENS,
  FAB_SPEC_TOKEN_NAME,
  FAB_SPEC_TOKENS,
  fabColorSources,
  fabMetrics,
  type ExtendedFabTokenContract,
  type FabSpecTokenContract,
} from "../fab/tokens";
import { Icon, type IconName } from "../../foundation/icon";
import { SPRING_FAST_EFFECTS, SPRING_FAST_SPATIAL } from "../../foundation/motion";
import { createRipple } from "../../foundation/ripple";
import {
  STATE_LAYER_OPACITY,
  type CornerToken,
  type ElevationLevel,
  type TypeRole,
  blend,
  cornerRadius,
  elevationStyle,
  hitSlopForTarget,
  shadowWithColor,
  spring,
  springTransition,
  typeStyle,
  withAlpha,
} from "../../foundation/theme";

import type { FabVariant } from "../fab";

import fabData from "../fab/tokens.json";
import data from "./tokens.json";

export * from "./tokens";

/** An item icon slot: a name from ./icon (sized + colored by the
 * component) or a caller-built element (caller owns size and color). */
export type FabMenuItemIcon = IconName | JSX.Element;

/** One FAB menu entry. */
export interface FabMenuItem {
  id: string;
  label: string;
  /** Optional leading icon: a name (recommended — colored per the set and
   * disabled state) or an element (caller owns its color). */
  icon?: FabMenuItemIcon;
}

export interface FabMenuProps {
  /** The menu's entries, in order (first at the top). Guidelines: 2–6
   * closely related actions (not enforced). */
  items: FabMenuItem[];
  /** Whether the menu is open — CONTROLLED; the FAB press reports
   * `onChange(!open)` instead of mutating internal state. */
  open: boolean;
  /** Open-state requests: FAB toggle, item selection (always `false`), Escape. */
  onChange?: (open: boolean) => void;
  /** Called with a pressed item's id (before the closing `onChange(false)`). */
  onAction?: (id: string) => void;
  /** The anchor FAB's label (turns it into the extended form). The hub
   * marks extended FABs not used with the menu — kept for backward
   * compatibility; while open the anchor collapses to the icon-only
   * 56dp close button (fab-menu.json motion.toggle). */
  label?: string;
  /** Screen-reader label for the anchor FAB (default "Toggle menu" —
   * hub accessibility, Android labeling: toggle menu + expanded state,
   * applied through accessibilityState.expanded). */
  anchorLabel?: string;
  /** The anchor FAB's colorway — picks the menu color set (guidelines:
   * pair the menu set with the FAB color style; `surface` maps to the
   * primary sets, fab-menu.json apiMapping). */
  fabVariant?: FabVariant;
  /** Disables the anchor FAB; no menu can open. */
  disabled?: boolean;
  /** Rows whose id maps to true render with the md.sys.state disabled
   * defaults and take no presses. */
  itemDisabled?: (id: string) => boolean;
  /** Test id: the anchor gets `<testID>-fab`, the column `<testID>-menu`,
   * each row `<testID>-item-<id>`. */
  testID?: string;
  /** Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles). */
  class?: string;
  /** Extra style, merged over the component's own (wins). */
  style?: any;
}

/** Typed views over the JSON data (JSON values arrive widened to string;
 * the casts document the schema, which is ours and reviewed by tests). */

/** The ELEVATION columns shared by the FAB colorway rows and the close-button
 * rows — the anchor morphs between the two (the colors are component tokens:
 * ../fab/tokens.ts for the closed state, ./fab-menu/tokens.ts for the open one).
 * Only the OPEN (close-button) rows are level names; the closed anchor reads
 * its own `ElevationRow`s from the fab token tree. */
interface AnchorSet {
  elevation: { rest: ElevationLevel; focus: ElevationLevel; pressed: ElevationLevel };
  hoverElevation: { level: ElevationLevel };
}
type MenuSetData = AnchorSet;
interface CommonData {
  closeButton: {
    height: number;
    width: number;
    iconSize: number;
    shape: CornerToken | "full";
    betweenSpace: number;
  };
  menuItem: {
    height: number;
    minWidth: number;
    labelText: TypeRole;
    iconSize: number;
    shape: CornerToken | "full";
    leadingSpace: number;
    iconLabelSpace: number;
    trailingSpace: number;
    betweenSpace: number;
  };
}

const CLOSE_SETS = data.closeButtonElevation as unknown as Record<
  "primary" | "secondary" | "tertiary",
  MenuSetData
>;
const ITEM_SETS = data.itemElevation as unknown as Record<
  "primary" | "secondary" | "tertiary",
  MenuSetData
>;
const COMMON = data.common as unknown as CommonData;
/** ../fab/tokens.json behavior.pressScale — the Expressive press squash (no
 * pressed shape exists in any FAB or fab-menu set, so no corner morph rides
 * it). */
const FAB_PRESS_SCALE = (fabData.behavior as unknown as { pressScale: number }).pressScale;

/** fabVariant → menu color set (fab-menu.json apiMapping: `surface` has
 * no set — it pairs with the primary sets, the androidx defaults). */
const SET_FOR_VARIANT: Record<FabVariant, "primary" | "secondary" | "tertiary"> = {
  primary: "primary",
  secondary: "secondary",
  tertiary: "tertiary",
  surface: "primary",
};

/** Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ink. */
const IS_ANDROID = platform.os === "android";

/** Delay between successive item entrances — the legacy approximation of
 * the official SlowEffects count spring (fab-menu.json motion.stagger). */
const STAGGER_MS = 40;
/** The entrance rise (rendered in place of the official width expansion —
 * AnimatedValue cannot bind width; fab-menu.json motion.stagger). */
const ITEM_ENTER_RISE = 12;

/** Resolved colors for one element state. `stateLayer` is unused while
 * disabled (the engine skips hover/focus/active) and reported for
 * completeness. `label` is the labeled anchor's `label-text.color` row (the
 * extended set's own row; absent when the element draws no label). */
export interface FabMenuColors {
  container: string;
  content: string;
  stateLayer: string;
  label?: string;
}

/** The ANCHOR's resolved colors for one state, read from the component token
 * trees: closed = the `fabVariant` colorway (`fabTokens` — the icon-only form
 * reads comp.fab.<set>, a LABELED closed anchor reads the separate
 * comp.extendedFab.<set> color rows through `fabColorSources`), open = the
 * close-button set (md.comp.fab-menu.close.*, `tokens`), disabled = the
 * md.sys.state defaults (md.comp.fab-menu.disabled.*).
 *
 * Both trees are REQUIRED parameters: the component passes the trees it bound
 * in its body, so a caller cannot observe a different value than the one
 * painted. Exported because the headless API reads TEXT spans only — fixture
 * probes bind these values as probe COLORS, verifying the RESOLVER + token
 * data, not the rendered nodes (evidence boundary in the header). Pure
 * resolution: call inside JSX/computed when it must be reactive. */
export function fabMenuAnchorColors(
  state: {
    open?: boolean;
    disabled?: boolean;
    variant?: FabVariant;
    /** The closed anchor renders a label (the extended form). */
    labeled?: boolean;
  },
  tokens: ComponentTokenTree<FabMenuTokenContract>,
  fabTokens: ComponentTokenTree<FabSpecTokenContract>,
  extendedFabTokens: ComponentTokenTree<ExtendedFabTokenContract>,
): FabMenuColors {
  const variant = state.variant ?? "primary";
  const labeled = !state.open && state.labeled === true;
  const colors = fabColorSources(fabTokens, extendedFabTokens, variant, labeled);
  if (state.disabled) {
    return {
      container: tokens.disabled.container(),
      content: tokens.disabled.content(),
      stateLayer: state.open
        ? tokens.close[SET_FOR_VARIANT[variant]].stateLayer()
        : colors.pressed.stateLayer.color(),
    };
  }
  // An OPEN anchor is the close button: those sets only exist for the three
  // container colorways, so `surface` falls back to the primary set.
  if (state.open) {
    const opened = tokens.close[SET_FOR_VARIANT[variant]];
    return {
      container: opened.container(),
      content: opened.content(),
      stateLayer: opened.stateLayer(),
    };
  }
  return {
    container: colors.container.color(),
    content: colors.icon.color(),
    stateLayer: colors.pressed.stateLayer.color(),
    ...(labeled ? { label: colors.label.color() } : {}),
  };
}

/** One ITEM row's resolved colors: the set for the `fabVariant`
 * (md.comp.fab-menu.item.<set> list items), disabled = the md.sys.state
 * defaults. Same evidence boundary and the same required-tree rule as
 * [[fabMenuAnchorColors]]. */
export function fabMenuItemColors(
  state: {
    disabled?: boolean;
    variant?: FabVariant;
  },
  tokens: ComponentTokenTree<FabMenuTokenContract>,
): FabMenuColors {
  const row = tokens.item[SET_FOR_VARIANT[state.variant ?? "primary"]];
  if (state.disabled) {
    return {
      container: tokens.disabled.container(),
      content: tokens.disabled.content(),
      stateLayer: row.stateLayer(),
    };
  }
  return {
    container: row.container(),
    content: row.content(),
    stateLayer: row.stateLayer(),
  };
}

/** Renders an item icon slot per the icon contract (name → sized + colored
 * Icon; element → untouched, fading at the disabled content opacity while
 * disabled — named icons arrive pre-colored). */
function renderItemIcon(
  spec: FabMenuItemIcon | undefined,
  size: number,
  color: string,
  disabledOpacity: number | null,
): JSX.Element | null {
  if (spec === undefined) return null;
  const icon =
    typeof spec === "string" ? (
      <Icon name={spec as IconName} size={size} color={color} />
    ) : (
      spec
    );
  return disabledOpacity === null ? icon : <View style={{ opacity: disabledOpacity }}>{icon}</View>;
}

/** A FAB that transforms into the close button of a vertical menu of
 * *-container rows above it (see the header for the sources and the
 * engine mappings). */
export function FabMenu(props: FabMenuProps) {
  const ripple = createRipple();
  const press = createMotion();
  const icon = createMotion();
  /** The menu's own component tokens (md.comp.fab-menu.*) and the FAB's
   * (md.comp.fab.* — the anchor's CLOSED state IS the FAB), bound to the
   * nearest theme. Bound here, in the body, because a context lookup happens
   * once; an UNREGISTERED menu still renders (the defaults live in the
   * component definitions). */
  const tokens = useCompTokens<FabMenuTokenContract>("fab-menu", FAB_MENU_TOKENS);
  const fabTokens = useCompTokens<FabSpecTokenContract>(FAB_SPEC_TOKEN_NAME, FAB_SPEC_TOKENS);
  const extendedFabTokens = useCompTokens<ExtendedFabTokenContract>(
    EXTENDED_FAB_TOKEN_NAME,
    EXTENDED_FAB_TOKENS,
  );

  // The Add→Close swap as the legacy rotation morph (fab-menu.json
  // motion.toggle): the close glyph rests at −135° while closed — which
  // draws exactly the add/plus cross — and springs to 0° (the close
  // sign) while open, the fast spatial spring both ways.
  effect(() => {
    Animated.spring(icon.rotate, {
      toValue: props.open ? 0 : -135,
      ...SPRING_FAST_SPATIAL,
    }).start();
  });

  // Escape closes while open — binding scoped to the open state (effect +
  // cleanup; menu.tsx's "always" pattern), keyboard dismissed first.
  effect(() => {
    if (!props.open || props.disabled) return;
    const unbind = keymap.bind("escape", () => {
      Keyboard.dismiss();
      props.onChange?.(false);
    });
    cleanup(unbind);
  });

  // Reactive resolution (the body runs once): the closed anchor's FAB metrics
  // flip with the label (a LABELED closed anchor reads md.comp.extended-fab's
  // size sets, a bare one the regular comp.fab row); the color/elevation sets
  // flip with the open state.
  const closed = computed(() =>
    fabMetrics(fabTokens, extendedFabTokens, "medium", props.label != null),
  );
  /** The anchor's rest/hover boxShadow channel: the closed state reads the fab
   * token tree's `ElevationRow`s (re-tinted with `container.shadowColor`), the
   * open state the close-button set's recorded level names. */
  const anchorShadow = computed(() => {
    if (props.open) {
      const set = CLOSE_SETS[SET_FOR_VARIANT[props.fabVariant ?? "primary"]];
      return {
        rest: elevationStyle(set.elevation.rest).boxShadow ?? null,
        hover: elevationStyle(set.hoverElevation.level).boxShadow ?? null,
      };
    }
    const colors = fabColorSources(
      fabTokens,
      extendedFabTokens,
      props.fabVariant ?? "primary",
      props.label != null,
    );
    return {
      rest: shadowWithColor(
        colors.container.elevation().boxShadow,
        colors.container.shadowColor(),
      ),
      hover: shadowWithColor(
        colors.hovered.container.elevation().boxShadow,
        colors.container.shadowColor(),
      ),
    };
  });
  const shadowStyle = (shadow: string | null) => (shadow === null ? {} : { boxShadow: shadow });
  const anchorColors = () =>
    fabMenuAnchorColors(
      { open: props.open, variant: props.fabVariant, labeled: props.label != null },
      tokens,
      fabTokens,
      extendedFabTokens,
    );
  // Disabled content color for the icon/label (disabledStyle only reaches
  // the container; fab.tsx's contentColor precedent). The labeled anchor's
  // Text reads the extended set's label-text.color row.
  const anchorContent = () =>
    props.disabled ? tokens.disabled.content() : anchorColors().content;
  const anchorLabel = () =>
    props.disabled ? tokens.disabled.content() : (anchorColors().label ?? anchorColors().content);
  // The extended form's label typescale (icon-only forms carry no label).
  const labelTypeStyle = computed(() => closed().type ?? undefined);

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[{ position: "relative", alignSelf: "flex-start" }, props.style]}
    >
      <If when={props.open && !props.disabled}>
        <View
          role="menu"
          testID={props.testID ? `${props.testID}-menu` : undefined}
          style={{
            // Hangs ABOVE the anchor, right-aligned (androidx default
            // horizontalAlignment = Alignment.End; hub: trailing edge).
            position: "absolute",
            bottom: "100%",
            right: 0,
            zIndex: 10,
            alignItems: "flex-end",
            rowGap: COMMON.menuItem.betweenSpace,
            marginBottom: COMMON.closeButton.betweenSpace,
          }}
        >
          <Each of={props.items} key={(item) => item.id}>
            {(item, index) => {
              // Per-row state — runs once per row; rows persist across
              // prop changes, so the ripple instance and the entrance
              // animation values live for the row's lifetime.
              const rowRipple = createRipple();
              const motion = createMotion({ initial: { opacity: 0, translateY: ITEM_ENTER_RISE } });
              const rowDisabled = () => props.itemDisabled?.(item().id) ?? false;
              const colors = () =>
                fabMenuItemColors(
                  { disabled: rowDisabled(), variant: props.fabVariant },
                  tokens,
                );
              const set = () => ITEM_SETS[SET_FOR_VARIANT[props.fabVariant ?? "primary"]];
              /** The flat state-layer composite for hover/focus (theme
               * helper: the opaque container gets a pre-blended
               * background). */
              const layered = (alpha: number): string =>
                blend(colors().container, colors().stateLayer, alpha);

              // Staggered entrance, played once on mount (mount = open;
              // unmount cleanup stops a mid-flight animation). The alpha is
              // the official FastEffects spring; the rise keeps the
              // official FastSpatial spring — both strictly cosmetic
              // (opacity/translate only, never the rows' presence).
              effect(() => {
                const enter = Animated.parallel([
                  // The official per-item alpha spring (FastEffects).
                  Animated.spring(motion.opacity, { toValue: 1, ...SPRING_FAST_EFFECTS }),
                  // The official per-item width spring (FastSpatial),
                  // rendered as the rise (see header §stagger).
                  Animated.spring(motion.translateY, { toValue: 0, ...SPRING_FAST_SPATIAL }),
                ]);
                const i = index();
                const delayed =
                  i > 0 ? Animated.sequence([Animated.delay(i * STAGGER_MS), enter]) : enter;
                delayed.start();
                cleanup(() => delayed.stop());
              });

              return (
                <View
                  role="menuitem"
                  accessibilityLabel={item().label}
                  accessibilityState={{ disabled: rowDisabled() }}
                  testID={props.testID ? `${props.testID}-item-${item().id}` : undefined}
                  disabled={rowDisabled()}
                  onPress={
                    rowDisabled()
                      ? undefined
                      : () => {
                          Keyboard.dismiss();
                          props.onAction?.(item().id);
                          props.onChange?.(false);
                        }
                  }
                  onTouchStart={(e) => {
                    if (!rowDisabled()) rowRipple.touchProps.onTouchStart(e);
                  }}
                  onHoverMove={rowRipple.touchProps.onHoverMove}
                  onHoverOut={rowRipple.touchProps.onHoverOut}
                  onPressDown={() => {
                    if (!rowDisabled()) rowRipple.touchProps.onPressDown();
                  }}
                  onPressUp={rowRipple.touchProps.onPressUp}
                  onLayout={rowRipple.touchProps.onLayout}
                  android={{
                    ripple: {
                      color: withAlpha(colors().stateLayer, STATE_LAYER_OPACITY.pressed),
                      foreground: true,
                    },
                  }}
                  style={[
                    {
                      height: COMMON.menuItem.height,
                      minWidth: COMMON.menuItem.minWidth,
                      paddingLeft: COMMON.menuItem.leadingSpace,
                      paddingRight: COMMON.menuItem.trailingSpace,
                      columnGap: COMMON.menuItem.iconLabelSpace,
                      borderRadius: cornerRadius(
                        COMMON.menuItem.shape,
                        COMMON.menuItem.height,
                      ),
                      backgroundColor: colors().container,
                      ...elevationStyle(set().elevation.rest),
                      flexDirection: "row",
                      alignItems: "center",
                      transitionProperty: "backgroundColor, boxShadow",
                      ...springTransition(spring("fastEffects")),
                      // Clips this row's ink to its own rounded frame.
                      overflow: "hidden",
                    },
                    motion.style,
                  ]}
                  activeStyle={elevationStyle(set().elevation.pressed)}
                  hoverStyle={{
                    backgroundColor: layered(STATE_LAYER_OPACITY.hover),
                    ...elevationStyle(set().hoverElevation.level),
                  }}
                  focusStyle={{
                    backgroundColor: layered(STATE_LAYER_OPACITY.focus),
                    ...elevationStyle(set().elevation.focus),
                  }}
                >
                  {/* The pressed ink (non-Android): clipped by this row's
                   * own frame; color = the set's content color. */}
                  {IS_ANDROID ? null : rowRipple.ink(colors().stateLayer)}
                  {renderItemIcon(
                    item().icon,
                    COMMON.menuItem.iconSize,
                    colors().content,
                    rowDisabled() && typeof item().icon !== "string"
                      ? FAB_MENU_DISABLED_CONTENT_OPACITY
                      : null,
                  )}
                  <Text style={[typeStyle(COMMON.menuItem.labelText), { color: colors().content }]}>
                    {item().label}
                  </Text>
                </View>
              );
            }}
          </Each>
        </View>
      </If>
      {/* The anchor: ONE persistent host for the FAB ↔ close-button
       * transform (see header §anchor). */}
      <View
        role="button"
        disabled={props.disabled}
        onPress={props.disabled ? undefined : () => props.onChange?.(!props.open)}
        accessibilityLabel={props.anchorLabel ?? "Toggle menu"}
        accessibilityState={{ disabled: props.disabled, expanded: props.open }}
        hitSlop={hitSlopForTarget(closed().height, closed().height)}
        testID={props.testID ? `${props.testID}-fab` : undefined}
        onTouchStart={(e) => {
          if (!props.disabled) ripple.touchProps.onTouchStart(e);
        }}
        onHoverMove={ripple.touchProps.onHoverMove}
        onHoverOut={ripple.touchProps.onHoverOut}
        onPressDown={() => {
          if (!props.disabled) {
            ripple.touchProps.onPressDown();
            Animated.spring(press.scale, { toValue: FAB_PRESS_SCALE, ...SPRING_FAST_SPATIAL }).start();
          }
        }}
        onPressUp={() => {
          ripple.touchProps.onPressUp();
          if (!props.disabled) {
            Animated.spring(press.scale, { toValue: 1, ...SPRING_FAST_SPATIAL }).start();
          }
        }}
        onLayout={ripple.touchProps.onLayout}
        android={{
          ripple: {
            color: withAlpha(anchorColors().stateLayer, STATE_LAYER_OPACITY.pressed),
            foreground: true,
          },
        }}
        hoverStyle={{
          backgroundColor: blend(
            anchorColors().container,
            anchorColors().stateLayer,
            STATE_LAYER_OPACITY.hover,
          ),
          // Every FAB colorway and close-button set hovers L3 → L4.
          ...shadowStyle(anchorShadow().hover),
        }}
        focusStyle={{
          backgroundColor: blend(
            anchorColors().container,
            anchorColors().stateLayer,
            STATE_LAYER_OPACITY.focus,
          ),
        }}
        disabledStyle={{
          backgroundColor: tokens.disabled.container(),
          // No disabled rows in the hub sets: shadow dropped per the
          // Button/Fab precedent (fab-menu.json disabled.disabledSource).
          boxShadow: "none",
        }}
        style={[
          {
            height: props.open ? COMMON.closeButton.height : closed().height,
            width: props.open
              ? COMMON.closeButton.width
              : props.label != null
                ? undefined
                : (closed().width ?? undefined),
            paddingLeft:
              !props.open && props.label != null ? (closed().leadingSpace ?? undefined) : undefined,
            paddingRight:
              !props.open && props.label != null ? (closed().trailingSpace ?? undefined) : undefined,
            columnGap:
              !props.open && props.label != null ? (closed().iconLabelSpace ?? undefined) : undefined,
            borderRadius: props.open
              ? cornerRadius(COMMON.closeButton.shape, COMMON.closeButton.height)
              : cornerRadius(closed().shape, closed().height),
            backgroundColor: anchorColors().container,
            ...shadowStyle(anchorShadow().rest),
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            alignSelf: "flex-start",
            // The transform: container color, elevation shadow and (for a
            // labeled anchor) the corner radius ride the fast-effects
            // transition approximating the official FastSpatial progress
            // spring (fab-menu.json motion.toggle).
            transitionProperty: "backgroundColor, boxShadow, borderRadius",
            ...springTransition(spring("fastEffects")),
            overflow: "hidden",
          },
          press.style,
          props.style,
        ]}
      >
        {/* The pressed ink (non-Android): clipped by this view's own
         * rounded frame; color = the active set's content color. */}
        {IS_ANDROID ? null : ripple.ink(anchorColors().stateLayer)}
        <View style={icon.style}>
          <Icon
            name="close"
            size={props.open ? COMMON.closeButton.iconSize : closed().iconSize}
            color={anchorContent()}
          />
        </View>
        {!props.open && props.label != null ? (
          <Text style={[labelTypeStyle(), { color: anchorLabel() }]}>{props.label}</Text>
        ) : null}
      </View>
    </View>
  );
}
