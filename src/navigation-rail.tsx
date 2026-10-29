/**
 * MD3 Expressive navigation rail for nsh, rebuilt on the token-data
 * architecture (L1 ./tokens/navigation-rail.json → L2 ./theme.ts → this
 * renderer); button.tsx is the reference layering. The rail is the side
 * destination switcher of medium+ windows — 3–7 destinations (hub
 * guidelines), an optional header slot (menu / FAB / logo) above them.
 *
 * ── Where every value comes from (all in ./tokens/navigation-rail.json,
 *    sources cited there) ────────────────────────────────────────────────
 * - The hub's Expressive update replaced the legacy baseline set
 *   (md.comp.navigation-rail, 71 tokens, "Not recommended") with six
 *   md.comp.nav-rail.* sets: collapsed 96dp wide (narrow 80 — the API
 *   default, the pre-rebuild geometry), expanded 220–360dp with
 *   side-by-side items, top space 44dp, items 4dp apart, containers
 *   `md-surface` at level 0, corner none.
 * - Items: 24dp icon, 56×32 corner-full active indicator (vertical) or a
 *   content-hugging 56-high pill (horizontal), labels label-medium /
 *   label-large, 64dp (vertical) / 56dp (horizontal) full-width rows.
 * - Colors: the expressive rows correct the legacy look — the ACTIVE
 *   label is `secondary` (not on-surface), and the state layer rides
 *   `on-secondary-container` in BOTH selection states (the legacy
 *   on-surface inactive layer was the deprecated baseline row). Content
 *   colors no longer darken under hover/focus/pressed (baseline rows,
 *   not applied). The indicator is `secondary-container` behind
 *   `on-secondary-container` content — there is no primary-indicator
 *   variant in either source.
 * - Selection motion: the pill "expands from the center of the icon"
 *   (hub guidelines) on the androidx springs — size fastSpatial, alpha
 *   defaultEffects (JSON motion; the hub sets define no motion tokens).
 *
 * ── Single press-feedback strategy (engine-verified, ./ripple header) ──
 * Hover/focus are flat state layers on the full-width item cell (the hub:
 * "The navigation item's target area always spans the full width of the
 * nav rail"). The PRESSED indication is the Material ink: Android's
 * native `android.ripple` at the pressed state-layer alpha, the ported
 * ./ripple ink elsewhere (clipped by the cell's own frame). androidx
 * clips its ripple to the indicator pill — recorded as a projection in
 * the JSON (androidxDelta.rippleClipping), not applied.
 *
 * ── Deviations from the token data (framework limits, not choices) ─────
 * - Engine: the native transition groups (style.rs transition_properties)
 *   have no `width`, so the pill's expansion renders as a center-origin
 *   scaleX between the icon width and the full 56dp (end states exact;
 *   the JSON motion.shape records the approximation). NOTE: switch.tsx's
 *   `transitionProperty: "width, …"` is silently dropped by the same
 *   whitelist — pre-existing, not touched by this wave.
 * - The alwaysShowLabel=false label fades via `transitionProperty:
 *   "opacity"` (supported group) on the official alpha spring
 *   approximation; androidx additionally re-centers the icon while the
 *   label hides — positions stay put here (labels keep their layout
 *   space), recorded in the JSON motion block.
 *
 * Reactivity: component bodies run once per mount (structural props —
 * variant/width/modal/alignment/alwaysShowLabel/header — bind there, like
 * Button's variant); every reactive read (props.value → selection) lives
 * in a JSX expression or an accessor the JSX calls, so theme and
 * appearance switches re-resolve the colors.
 */

import type { JSX } from "nsh";
import { Text, View, platform } from "nsh";

import { Icon, type IconName } from "./icon";
import { createRipple } from "./ripple";
import {
  STATE_LAYER_OPACITY,
  type CornerToken,
  type ElevationLevel,
  type RoleName,
  type TypeRole,
  cornerRadius,
  elevationStyle,
  role,
  spring,
  springTransition,
  typeStyle,
  withAlpha,
} from "./theme";
import railData from "./tokens/navigation-rail.json";

export type NavigationRailVariant = "collapsed" | "expanded";
export type NavigationRailWidth = "narrow" | "wide";
export type NavigationRailAlignment = "top" | "center";
export type NavigationRailOrientation = "vertical" | "horizontal";
/** An icon slot: a name from ./icon (sized + colored by the item) or a
 * caller-built element (escape hatch, owns its size and color). */
export type NavigationRailIcon = IconName | JSX.Element;

export interface NavigationRailItem {
  id: string;
  label: string;
  /** The destination icon: a name (recommended) or an element. */
  icon: NavigationRailIcon;
  /** Icon shown while SELECTED (the filled variant of the pair; hub
   * guidelines/a11y). Falls back to `icon`. */
  activeIcon?: NavigationRailIcon;
}

export interface NavigationRailProps {
  /** The destinations, in order (3–7 per the hub guidelines). */
  items: NavigationRailItem[];
  /** The selected destination's id. */
  value: string;
  /** Called with the pressed destination's id. */
  onChange?: (id: string) => void;
  /** Slot above the destinations — menu icon, FAB or logo (top-aligned
   * always, per the hub guidelines). */
  header?: JSX.Element;
  /** "collapsed" (default — the recommended always-visible rail) or
   * "expanded" (220–360dp, side-by-side items; host `modal` in an
   * overlay yourself). */
  variant?: NavigationRailVariant;
  /** Collapsed width: "narrow" 80dp (default, the pre-rebuild geometry)
   * or "wide" 96dp. */
  width?: NavigationRailWidth;
  /** Expanded styling variant: standard (surface, level 0, corner none)
   * or modal (surface-container, level 2, corner large). */
  modal?: boolean;
  /** Group alignment of the destinations: "top" (default) or "center"
   * ("On tablets, use center alignment" — hub guidelines). The header
   * stays top-aligned either way. */
  alignment?: NavigationRailAlignment;
  /** Always show item labels (default). When false, unselected labels
   * fade out (androidx NavigationRailItem's alwaysShowLabel). */
  alwaysShowLabel?: boolean;
  /** Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles). */
  class?: string;
  /** Extra style, merged over the component's own (wins). */
  style?: any;
  /** Test id of the rail; each item gets `<testID>-<id>`. */
  testID?: string;
}

/** Typed views over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests). */
interface CollapsedSet {
  width: number;
  narrowWidth: number;
  color: RoleName;
  elevation: ElevationLevel;
  topSpace: number;
  itemVerticalSpace: number;
}
interface ExpandedSet {
  widthMin: number;
  widthMax: number;
  color: RoleName;
  elevation: ElevationLevel;
  modalColor: RoleName;
  modalElevation: ElevationLevel;
  modalShape: CornerToken;
  topSpace: number;
  betweenItemSpace: number;
}
interface ItemCommonSet {
  iconSize: number;
  indicatorShape: CornerToken | "full";
  indicatorLeadingSpace: number;
  indicatorIconLabelSpace: number;
  indicatorTrailingSpace: number;
  containerHeight: number;
  shortContainerHeight: number;
  containerVerticalSpace: number;
  headerSpaceMinimum: number;
}
interface VerticalItemSet {
  indicatorHeight: number;
  indicatorWidth: number;
  labelTypeRole: TypeRole;
  iconLabelSpace: number;
}
interface HorizontalItemSet {
  labelTypeRole: TypeRole;
  indicatorHeight: number;
  fullWidthLeadingSpace: number;
  fullWidthTrailingSpace: number;
  iconLabelSpace: number;
}
interface ColorsSet {
  active: {
    icon: RoleName;
    label: RoleName;
    labelHorizontal: RoleName;
    indicator: RoleName;
    stateLayer: RoleName;
  };
  inactive: { icon: RoleName; label: RoleName; stateLayer: RoleName };
}

const CONTAINER = railData.container as unknown as {
  collapsed: CollapsedSet;
  expanded: ExpandedSet;
};
const ITEM = railData.item as unknown as {
  common: ItemCommonSet;
  vertical: VerticalItemSet;
  horizontal: HorizontalItemSet;
};
const COLORS = railData.colors as unknown as ColorsSet;

/** Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ported ink. */
const IS_ANDROID = platform.os === "android";

/** The hub defines no rail bottom space; androidx pads the rail by its
 * NavigationRailVerticalPadding (4dp) — the recorded androidx addition. */
const RAIL_BOTTOM_PAD = 4;

/** The colors of a rail item for a selection state + orientation,
 * resolved through the theme roles. Exported because the headless tests
 * can only read TEXT spans (spanStyle) while icons and indicators draw on
 * Canvas/Views — the fixture binds probe Texts to this same resolver;
 * the CDP probe is the visual cross-check (docs/tokens.md verification
 * status). Pure data resolution: call it inside JSX/computed when it
 * must be reactive. */
export function navigationRailItemColors(options: {
  selected: boolean;
  orientation?: NavigationRailOrientation;
}): { icon: string; label: string; indicator: string; stateLayer: string } {
  const horizontal = options.orientation === "horizontal";
  if (options.selected) {
    return {
      icon: role(COLORS.active.icon),
      label: role(horizontal ? COLORS.active.labelHorizontal : COLORS.active.label),
      indicator: role(COLORS.active.indicator),
      stateLayer: role(COLORS.active.stateLayer),
    };
  }
  return {
    icon: role(COLORS.inactive.icon),
    label: role(COLORS.inactive.label),
    // The pill's own color, drawn at alpha 0 while unselected (the
    // alpha fade carries the selection, like androidx's graphicsLayer).
    indicator: role(COLORS.active.indicator),
    stateLayer: role(COLORS.inactive.stateLayer),
  };
}

/** Renders an icon slot per the icon contract (name → sized + colored Icon;
 * element → untouched). */
function renderIconSlot(spec: NavigationRailIcon, size: number, color: string): JSX.Element {
  return typeof spec === "string" ? <Icon name={spec as IconName} size={size} color={color} /> : spec;
}

/** The side destination rail of medium+ windows: collapsed (the
 * recommended always-visible rail) or expanded (standard / modal).
 *
 * Reactivity + press feedback: identical to Button (see its notes) —
 * colors resolve inside JSX, hover/focus are flat state layers on the
 * item cell, and the PRESSED indication is the ink (Android native
 * ripple, ported ink elsewhere). */
export function NavigationRail(props: NavigationRailProps) {
  // Structural props bind at mount (Button precedent); value/items stay
  // reactive through the JSX expressions below.
  const variant = props.variant ?? "collapsed";
  const width = props.width ?? "narrow";
  const modal = props.modal ?? false;
  const alignment = props.alignment ?? "top";
  const alwaysShowLabel = props.alwaysShowLabel ?? true;
  const header = props.header;
  const horizontal = variant === "expanded";

  const container = horizontal ? CONTAINER.expanded : CONTAINER.collapsed;

  return (
    <View
      role="tablist"
      testID={props.testID}
      class={props.class}
      style={[
        {
          ...(horizontal
            ? { minWidth: CONTAINER.expanded.widthMin, maxWidth: CONTAINER.expanded.widthMax }
            : { width: width === "wide" ? CONTAINER.collapsed.width : CONTAINER.collapsed.narrowWidth }),
          alignSelf: "stretch",
          paddingTop: container.topSpace,
          paddingBottom: RAIL_BOTTOM_PAD,
          // The expanded MODAL surface swaps the container fill to the
          // expanded set's modalColor row (surface-container).
          backgroundColor: role(
            horizontal && modal ? CONTAINER.expanded.modalColor : container.color,
          ),
          alignItems: "center",
          ...(horizontal && modal
            ? {
                ...elevationStyle(CONTAINER.expanded.modalElevation),
                borderRadius: cornerRadius(
                  CONTAINER.expanded.modalShape,
                  CONTAINER.expanded.widthMin,
                ),
              }
            : {}),
          overflow: "hidden",
        },
        props.style,
      ]}
    >
      {/* Header (menu / FAB / logo) — always top-aligned (hub guidelines);
           the header-space-minimum row gaps it from the destinations. */}
      {header ? (
        <View
          style={{
            alignSelf: "stretch",
            alignItems: "center",
            marginBottom: ITEM.common.headerSpaceMinimum,
          }}
        >
          {header}
        </View>
      ) : null}
      <View
        style={{
          alignSelf: "stretch",
          flex: 1,
          alignItems: "stretch",
          justifyContent: alignment === "center" ? "center" : "flex-start",
          rowGap:
            horizontal ? CONTAINER.expanded.betweenItemSpace : CONTAINER.collapsed.itemVerticalSpace,
        }}
      >
        <Each of={props.items} key={(item) => item.id}>
          {(item) => {
            // Per-row state — runs once per row; rows persist across
            // selection changes, so the ripple instance and the accessor
            // closures live for the row's lifetime (segmented-button
            // precedent).
            const ripple = createRipple();
            const selected = () => props.value === item().id;
            const colors = () =>
              navigationRailItemColors({
                selected: selected(),
                orientation: horizontal ? "horizontal" : "vertical",
              });

            return (
              <View
                role="tab"
                accessibilityLabel={item().label}
                accessibilityState={{ selected: selected() }}
                testID={props.testID ? `${props.testID}-${item().id}` : item().id}
                onPress={() => props.onChange?.(item().id)}
                onTouchStart={ripple.touchProps.onTouchStart}
                onHoverMove={ripple.touchProps.onHoverMove}
                onHoverOut={ripple.touchProps.onHoverOut}
                onPressDown={ripple.touchProps.onPressDown}
                onPressUp={ripple.touchProps.onPressUp}
                onLayout={ripple.touchProps.onLayout}
                android={{
                  ripple: {
                    color: withAlpha(colors().stateLayer, STATE_LAYER_OPACITY.pressed),
                    foreground: true,
                  },
                }}
                style={
                  horizontal
                    ? {
                        // The full-width row (target-area rule); the
                        // 56dp indicator pill hugs the content inside.
                        width: "100%",
                        minHeight: ITEM.horizontal.indicatorHeight,
                        paddingLeft: ITEM.horizontal.fullWidthLeadingSpace,
                        paddingRight: ITEM.horizontal.fullWidthTrailingSpace,
                        alignItems: "center",
                        overflow: "hidden",
                      }
                    : {
                        width: "100%",
                        minHeight: ITEM.common.containerHeight,
                        paddingTop: ITEM.common.containerVerticalSpace,
                        paddingBottom: ITEM.common.containerVerticalSpace,
                        alignItems: "center",
                        justifyContent: "center",
                        rowGap: ITEM.vertical.iconLabelSpace,
                        overflow: "hidden",
                      }
                }
                hoverStyle={{
                  backgroundColor: withAlpha(colors().stateLayer, STATE_LAYER_OPACITY.hover),
                }}
                focusStyle={{
                  backgroundColor: withAlpha(colors().stateLayer, STATE_LAYER_OPACITY.focus),
                }}
              >
                {/* The pressed ink (non-Android): clipped by this cell's
                    own frame; color = the item's state-layer color,
                    selection-aware (on-secondary-container in both
                    states, per the expressive rows). */}
                {IS_ANDROID ? null : ripple.ink(colors().stateLayer)}
                {horizontal ? (
                  /* Expanded item: the indicator hugs icon + label
                     (hub guidelines) and fades on the alpha spring;
                     content colors switch per selection. */
                  <View
                    style={{
                      alignSelf: "flex-start",
                      height: ITEM.horizontal.indicatorHeight,
                      maxWidth: "100%",
                      flexDirection: "row",
                      alignItems: "center",
                      columnGap: ITEM.horizontal.iconLabelSpace,
                      paddingLeft: ITEM.common.indicatorLeadingSpace,
                      paddingRight: ITEM.common.indicatorTrailingSpace,
                      borderRadius: cornerRadius(
                        ITEM.common.indicatorShape,
                        ITEM.horizontal.indicatorHeight,
                      ),
                      backgroundColor: selected()
                        ? colors().indicator
                        : withAlpha(colors().indicator, 0),
                      transitionProperty: "backgroundColor",
                      ...springTransition(spring("defaultEffects")),
                    }}
                  >
                    {renderIconSlot(
                      selected() ? (item().activeIcon ?? item().icon) : item().icon,
                      ITEM.common.iconSize,
                      colors().icon,
                    )}
                    <Text
                      style={[typeStyle(ITEM.horizontal.labelTypeRole), { color: colors().label }]}
                    >
                      {item().label}
                    </Text>
                  </View>
                ) : (
                  /* Collapsed item: the 56×32 pill area with the icon
                      centered on it. The pill scales from the icon's
                      width to the full pill about its center (the hub's
                      "expands from the center of the icon") while the
                      fill fades on the alpha spring — see the header's
                      engine note (no native width transition). */
                  <View
                    style={{
                      width: ITEM.vertical.indicatorWidth,
                      height: ITEM.vertical.indicatorHeight,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <View
                      pointerEvents="none"
                      accessibilityElementsHidden
                      style={{
                        position: "absolute",
                        left: 0,
                        top: 0,
                        right: 0,
                        bottom: 0,
                        borderRadius: cornerRadius(
                          ITEM.common.indicatorShape,
                          ITEM.vertical.indicatorHeight,
                        ),
                        transform: [
                          {
                            scaleX: selected()
                              ? 1
                              : ITEM.common.iconSize / ITEM.vertical.indicatorWidth,
                          },
                        ],
                        transitionProperty: "transform",
                        ...springTransition(spring("fastSpatial")),
                      }}
                    >
                      <View
                        style={{
                          position: "absolute",
                          left: 0,
                          top: 0,
                          right: 0,
                          bottom: 0,
                          borderRadius: cornerRadius(
                            ITEM.common.indicatorShape,
                            ITEM.vertical.indicatorHeight,
                          ),
                          backgroundColor: selected()
                            ? colors().indicator
                            : withAlpha(colors().indicator, 0),
                          transitionProperty: "backgroundColor",
                          ...springTransition(spring("defaultEffects")),
                        }}
                      />
                    </View>
                    {renderIconSlot(
                      selected() ? (item().activeIcon ?? item().icon) : item().icon,
                      ITEM.common.iconSize,
                      colors().icon,
                    )}
                  </View>
                )}
                {horizontal ? null : (
                  /* Label — label-medium under the pill; alwaysShowLabel
                      false fades unselected labels (positions stay put,
                      a recorded deviation from androidx's re-centering). */
                  <View
                    style={{
                      opacity: alwaysShowLabel || selected() ? 1 : 0,
                      transitionProperty: "opacity",
                      ...springTransition(spring("defaultEffects")),
                    }}
                  >
                    <Text
                      style={[typeStyle(ITEM.vertical.labelTypeRole), { color: colors().label }]}
                    >
                      {item().label}
                    </Text>
                  </View>
                )}
              </View>
            );
          }}
        </Each>
      </View>
    </View>
  );
}
