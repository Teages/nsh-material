/**
 * MD3 navigation bar for nsh — the bottom destination switcher of phone
 * layouts, rebuilt on the token-data architecture (L1
 * ./tokens/navigation-bar.json + sys.json → L2 ./theme.ts → this
 * renderer). The hub marks the old BASELINE bar (80dp, 64×32 pill,
 * on-surface active label — what the pre-rebuild build rendered)
 * "not recommended": this build applies the FLEXIBLE md.comp.nav-bar.*
 * sets (64dp bar, 56×32 indicator, secondary active label). The legacy
 * API is kept; additions are per-item `disabled`, `alwaysShowLabel` and
 * `badge` slots. (The Button icon-element escape hatch is NOT widened
 * onto items: ./navigation-drawer renders `item.icon` straight into
 * `<Icon name>` — a one-line guard there, or its rebuild, unblocks it.)
 *
 * ── Where every value comes from (all in ./tokens/navigation-bar.json,
 *    sources cited there and in docs/tokens.md) ─────────────────────────
 * - Container: surface-container, 64dp MIN height (hub a11y: the bar
 *   grows with scaled text), corner none, elevation level2 (androidx
 *   rests at level0 — hub wins, delta recorded).
 * - Item (vertical): equal-width slots (hub: items "equally fit the
 *   container"), 6dp top/bottom padding, 56×32 corner-full indicator
 *   around a 24dp icon, 4dp indicator→label gap, label-medium text.
 * - Colors: active icon on-secondary-container / label SECONDARY (the
 *   flexible set's row — the baseline on-surface row is deprecated);
 *   inactive icon+label on-surface-variant; indicator secondary-
 *   container; EVERY state layer (active and inactive alike) is
 *   on-secondary-container at the sys 8/10/10 rates.
 * - Disabled: no hub rows — androidx treatment (inactive colors at
 *   0.38, indicator undimmed), recorded as an androidxDelta.
 *
 * ── Indicator motion (hub guidelines; replaces the legacy slide) ──────
 * "The active indicator expands from the center of the icon when
 * switching between destinations … only on one axis." Each item owns a
 * resident pill that scaleX-springs 0↔1 (fast spatial, center origin)
 * while fading (fast effects) — the androidx pair (sizeAnimationProgress
 * FastSpatial + alphaAnimationProgress DefaultEffects). One AnimatedValue
 * pair per item, created once per row mount; springs run on the UI
 * thread. No measurement, no fallback: nothing depends on layout.
 *
 * ── Press feedback (single ripple strategy, ./ripple header) ──────────
 * The press host is the item CELL (the whole touch target — androidx
 * makes the entire item selectable, Role.Tab). Android draws the native
 * ripple at the pressed state-layer alpha (on-secondary-container @10%,
 * the hub flexible row for BOTH item states); other platforms render the
 * ported ink from the press point, clipped by the cell frame
 * (overflow:hidden). Hover/focus are flat state-layer blends on the cell
 * on every platform. androidx bounds the ripple to the indicator pill
 * (MappedInteractionSource coordinate remap) — not expressible here;
 * recorded as an androidxDelta in the JSON (behavior.rippleBounds).
 *
 * ── Badge slot ─────────────────────────────────────────────────────────
 * An item's `badge` element (typically a standalone `<Badge …/>` from
 * ./badge — the hub retired the nav-bar badge rows in favor of
 * md.comp.badge.*) is pinned to the icon's top-trailing corner (the
 * anatomy position): the dot lands exactly on the corner, a count pill
 * pins its trailing edge there (the wrapped mode's −2/−4 offsets are
 * Badge's own wrapped geometry and stay out of this component).
 *
 * Reactivity: component (and Each row) bodies run once per mount — every
 * role()/state read lives in a JSX expression or a `computed()` it calls,
 * so theme and selection changes re-resolve the colors.
 */

import type { JSX } from "nsh";
import { computed, createAnimatedValue, effect } from "nsh";
import { Text, View, platform } from "nsh";

import { Icon, type IconName } from "./icon";
import { SPRING_FAST_EFFECTS, SPRING_FAST_SPATIAL } from "./motion";
import { createRipple } from "./ripple";
import {
  STATE_LAYER_OPACITY,
  blend,
  type CornerToken,
  type RoleName,
  type TypeRole,
  cornerRadius,
  elevationStyle,
  role,
  typeStyle,
  withAlpha,
} from "./theme";
import data from "./tokens/navigation-bar.json";

export interface NavigationBarItem {
  id: string;
  label: string;
  /** Icon name for the unselected destination, drawn at 24dp in the
   * state's content color. (Kept name-only from the legacy API — the
   * Button icon-element escape hatch is NOT widened here because
   * ./navigation-drawer renders `item.icon` straight into `<Icon name>`;
   * widening is a one-line follow-up there, recorded in the wave notes.) */
  icon: IconName;
  /** Icon name for the SELECTED destination — the filled/outline active
   * pair (hub guidelines; falls back to `icon`). */
  activeIcon?: IconName;
  /** Element (typically `<Badge …/>`) pinned to the icon's top-trailing
   * corner. */
  badge?: JSX.Element;
  /** Keep the label visible on unselected items (default true — androidx
   * NavigationBarItem.alwaysShowLabel); false shows the label on the
   * selected item only. */
  alwaysShowLabel?: boolean;
  /** Rejects presses and dims this item's content to the disabled
   * treatment (androidx: the inactive colors at 0.38; a selected item
   * keeps its undimmed indicator). No hub rows exist; androidxDelta. */
  disabled?: boolean;
}

export interface NavigationBarProps {
  /** The destinations, in order (the hub recommends 3–5). */
  items: NavigationBarItem[];
  /** The selected destination's id. */
  value: string;
  /** Called with the pressed destination's id. */
  onChange?: (id: string) => void;
  /** Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles). */
  class?: string;
  /** Extra style, merged over the component's own (wins). */
  style?: any;
  /** Test id of the bar; each item gets `<testID>-<id>` (a bare item id
   * when omitted). */
  testID?: string;
}

/** Typed view over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests). */
interface NavigationBarData {
  container: { height: number; color: RoleName; elevation: Parameters<typeof elevationStyle>[0] };
  item: {
    iconSize: number;
    verticalPadding: number;
    iconLabelSpace: number;
    typeRole: TypeRole;
    indicator: { width: number; height: number; shape: CornerToken | "full"; color: RoleName };
  };
  colors: {
    activeIcon: RoleName;
    inactiveIcon: RoleName;
    activeLabel: RoleName;
    inactiveLabel: RoleName;
    stateLayer: RoleName;
  };
  disabled: { contentColor: RoleName; contentOpacity: number };
}

const D = data as unknown as NavigationBarData;

/** Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ported ink. */
const IS_ANDROID = platform.os === "android";

/** The resolved colors of one item for a state, through the theme roles.
 * Exported because the headless tests can only read TEXT spans
 * (spanStyle) — the pill, container and icons are Views/Canvas — so the
 * fixture binds probe Texts to this same resolver; the CDP probe is the
 * visual cross-check (docs/tokens.md verification status). The layer
 * backgrounds pre-blend over the bar container (theme stateLayerBackground
 * semantics). Pure data resolution: call it inside JSX/computed when it
 * must be reactive. */
export function navigationBarItemColors(state: {
  selected?: boolean;
  disabled?: boolean;
}): {
  indicator: string;
  icon: string;
  label: string;
  /** The hub state-layer color (the ripple/ink base, full alpha). */
  stateLayer: string;
  /** The native ripple / ported ink color: stateLayer at the pressed
   * state-layer alpha. */
  ripple: string;
  hoverBackground: string;
  focusBackground: string;
} {
  const container = role(D.container.color);
  const layer = role(D.colors.stateLayer);
  const hoverBackground = blend(container, layer, STATE_LAYER_OPACITY.hover);
  const focusBackground = blend(container, layer, STATE_LAYER_OPACITY.focus);
  if (state.disabled) {
    // androidx disabled pair: the UNSELECTED content colors at 0.38 for
    // selected and unselected items alike; the indicator stays undimmed.
    const content = withAlpha(role(D.disabled.contentColor), D.disabled.contentOpacity);
    return {
      indicator: role(D.item.indicator.color),
      icon: content,
      label: content,
      stateLayer: layer,
      ripple: withAlpha(layer, STATE_LAYER_OPACITY.pressed),
      hoverBackground,
      focusBackground,
    };
  }
  const selected = state.selected ?? false;
  return {
    indicator: role(D.item.indicator.color),
    icon: role(selected ? D.colors.activeIcon : D.colors.inactiveIcon),
    label: role(selected ? D.colors.activeLabel : D.colors.inactiveLabel),
    stateLayer: layer,
    ripple: withAlpha(layer, STATE_LAYER_OPACITY.pressed),
    hoverBackground,
    focusBackground,
  };
}

/** One destination cell: the press host (role tab) carrying the state
 * layers + ripple, with the resident indicator pill, icon pair and label.
 * A component of its own so the per-item animated values and effects are
 * created exactly once per row mount (Each keeps rows by id). */
function NavigationBarItemCell(props: {
  item: () => NavigationBarItem;
  value: () => string;
  onChange?: (id: string) => void;
  testID?: string;
}) {
  const item = props.item;
  const ripple = createRipple();
  const active = () => props.value() === item().id;
  const disabled = () => item().disabled === true;
  const colors = computed(() => navigationBarItemColors({ selected: active(), disabled: disabled() }));
  const showLabel = () => item().alwaysShowLabel !== false || active();

  // The indicator's motion (see the header): one-axis expansion from the
  // icon's center (scaleX, fast spatial) + the fade (fast effects) — the
  // androidx size/alpha animation pair. Initial values = the mount state,
  // so mounting never animates; the springs interrupt cleanly (nsh
  // AnimatedValue.spring keeps the running velocity).
  const expand = createAnimatedValue(active() ? 1 : 0);
  const appear = createAnimatedValue(active() ? 1 : 0);
  effect(() => {
    const on = active();
    expand.spring(on ? 1 : 0, SPRING_FAST_SPATIAL);
    appear.spring(on ? 1 : 0, SPRING_FAST_EFFECTS);
  });

  const pill = D.item.indicator;
  const pillRadius = cornerRadius(pill.shape, pill.height);

  /** The icon pair with its badge anchor: a 24dp relative box centered in
   * the indicator slot; the badge pins to its top-trailing corner. */
  const iconBox = () => {
    const icon = (
      <Icon
        name={active() ? (item().activeIcon ?? item().icon) : item().icon}
        size={D.item.iconSize}
        color={colors().icon}
      />
    );
    if (item().badge === undefined) return icon;
    return (
      <View
        style={{
          position: "relative",
          width: D.item.iconSize,
          height: D.item.iconSize,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {icon}
        <View pointerEvents="none" style={{ position: "absolute", top: 0, right: 0 }}>
          {item().badge}
        </View>
      </View>
    );
  };

  return (
    <View
      role="tab"
      accessibilityLabel={item().label}
      accessibilityState={
        disabled() ? { selected: active(), disabled: true } : { selected: active() }
      }
      disabled={disabled()}
      testID={props.testID ? `${props.testID}-${item().id}` : item().id}
      onPress={disabled() ? undefined : () => props.onChange?.(item().id)}
      onTouchStart={(e) => {
        if (!disabled()) ripple.touchProps.onTouchStart(e);
      }}
      onHoverMove={ripple.touchProps.onHoverMove}
      onHoverOut={ripple.touchProps.onHoverOut}
      onPressDown={() => {
        if (!disabled()) ripple.touchProps.onPressDown();
      }}
      onPressUp={ripple.touchProps.onPressUp}
      onLayout={ripple.touchProps.onLayout}
      android={{
        ripple: { color: colors().ripple, foreground: true },
      }}
      style={{
        flex: 1,
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        paddingTop: D.item.verticalPadding,
        paddingBottom: D.item.verticalPadding,
        rowGap: D.item.iconLabelSpace,
        // The cell clips its own pressed ink (the host-frame ripple bound,
        // JSON behavior.rippleBounds).
        overflow: "hidden",
      }}
      hoverStyle={{ backgroundColor: colors().hoverBackground }}
      focusStyle={{ backgroundColor: colors().focusBackground }}
    >
      {/* The pressed ink (non-Android): clipped by this cell's frame
          (overflow:hidden above); color = the hub state-layer color. */}
      {IS_ANDROID ? null : ripple.ink(colors().stateLayer)}
      {/* The indicator slot (56×32): the resident pill under the icon.
          The pill is the SELECTION indicator (not an interaction state
          layer) — it animates its own transform/opacity values. */}
      <View
        style={{
          width: pill.width,
          height: pill.height,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            borderRadius: pillRadius,
            backgroundColor: colors().indicator,
            opacity: appear,
            transform: [{ scaleX: expand }],
          }}
        />
        {iconBox()}
      </View>
      {/* A selected destination always shows its label (androidx
          contract); alwaysShowLabel=false hides the unselected ones. */}
      {showLabel() ? (
        <Text style={[typeStyle(D.item.typeRole), { color: colors().label }]}>{item().label}</Text>
      ) : null}
    </View>
  );
}

/** The bottom destination bar of phone layouts (the hub's flexible
 * md.comp.nav-bar): a surface-container strip, 64dp min height at
 * elevation level2, of equal-width destination cells. The caller owns
 * the safe area (pad the bar's bottom via `class`/`style`, which merge
 * after the component's own styles). */
export function NavigationBar(props: NavigationBarProps) {
  return (
    <View
      role="tablist"
      testID={props.testID}
      class={props.class}
      style={[
        {
          minHeight: D.container.height,
          flexDirection: "row",
          // alignItems keeps its "stretch" default: every cell fills the
          // bar's height, so label-less cells center their icon.
          backgroundColor: role(D.container.color),
          ...elevationStyle(D.container.elevation),
        },
        props.style,
      ]}
    >
      <Each of={props.items} key={(item) => item.id}>
        {(item) => (
          <NavigationBarItemCell
            item={item}
            value={() => props.value}
            onChange={props.onChange}
            testID={props.testID}
          />
        )}
      </Each>
    </View>
  );
}
