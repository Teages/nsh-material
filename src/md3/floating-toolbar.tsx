/**
 * MD3 Expressive floating toolbar for nsh, rebuilt on the token-data
 * architecture (L1 ./tokens/floating-toolbar.json + sys.json → L2
 * ./theme.ts → this renderer; ./button-group.tsx is the closest anchor —
 * the same one-LayoutAnimation machinery and per-item press hosts,
 * ./button.tsx the reference implementation).
 *
 * ── What this component IS (public contract unchanged) ────────────────
 * A contextual action pill that floats above content: `direction`
 * "horizontal" (default) or "vertical", `expanded` CONTROLLED by the
 * caller (flip it from a toggle or a scroll-direction signal), items
 * report presses through `onItemPress` (momentary actions) and
 * `onChange` + `value` (the selected item's pill), `disabledIds` gate
 * items. What CHANGED under the hub data (all recorded in
 * floating-toolbar.json's legacyDelta notes): the toolbar is 64dp in its
 * cross-axis (height horizontal / width vertical) and corner-full in
 * BOTH states — the old 48-high pill ↔ ~80-high rounded-lg morph of
 * height/shape/color is gone; expanding now reveals the items' labels
 * and grows the MAIN axis only. Expanded items place the label INLINE
 * beside the icon (horizontal) or under it (vertical) inside the same
 * 48dp pill — the old 64×64 stacked cells with a separate inner pill
 * were pre-spec (the selected pill is now the item's own
 * secondary-container fill, md.comp.toolbar.standard.selected.button.
 * container.color). The container fill is surface-container and the
 * elevation level3 (hub floating set; the androidx defaults read Level0
 * with "TODO read from token" comments — the hub wins).
 *
 * ── Where every value comes from (floating-toolbar.json cites) ────────
 * - Container: 64dp cross-size, 8dp content padding (androidx
 *   ContentPadding = 8 all around), 4dp between-space, corner-full,
 *   level3 elevation, surface-container fill (md.comp.toolbar.floating +
 *   standard.container.color).
 * - Items: 24dp icons in 48dp pills (androidx ContentPadding kdoc: 24dp
 *   icons in IconButtons meeting the 48dp minimum touch target; hub
 *   accessibility: "All elements need a minimum 48x48dp target area";
 *   guidelines: no square icon buttons in floating toolbars → corner-
 *   full pills). Expanded labeled metrics (8dp icon-label gap and side
 *   padding, vertical stack gap 4, label-md) are hub-silent house
 *   projections recorded in the JSON.
 * - Colors: standard set — unselected content on-surface-variant over
 *   the surface-container fill, selected content on-secondary-container
 *   over secondary-container, disabled content on-surface @0.38 (the
 *   container keeps its per-state fill; the pre-rebuild whole-cell 38%
 *   fade is replaced by the token rows). State layers: on-surface-
 *   variant / on-secondary-container at the md.sys.state opacities (the
 *   pre-rebuild on-surface layer color is corrected to the token rows).
 * - Motion: the collapsed↔expanded morph is ONE LayoutAnimation spring —
 *   the fastSpatial projection (0.9 damping / 250ms, the button-group
 *   mapping; androidx's animationSpec() = FastSpatial) whose create/
 *   delete phases fade the labels (androidx's enter/exit transitions
 *   slide the slots; the LayoutAnimation knob expresses appear/disappear
 *   as an opacity phase). scrollBehavior/exit directions and the FAB
 *   slot stay notExposed (JSON) — `expanded` is the single control.
 *
 * ── Single press-feedback strategy (Button/SegmentedButton precedent) ─
 * EACH ITEM is its own press host: Android draws the native
 * `android.ripple` (the item's state-layer color at the pressed alpha),
 * every other platform renders the ported ./ripple ink clipped by the
 * item's own rounded frame (overflow hidden). Hover/focus are flat
 * state-layer blends on the item itself (theme stateLayerBackground
 * over the opaque per-state fill). State-layer OVERLAY CHILDREN for
 * interaction states stay banned (CONVENTIONS.md).
 *
 * ── Icon contract (Button precedent) ──────────────────────────────────
 * An item's `icon` accepts an icon NAME (rendered at 24dp, colored per
 * the selection/disabled state) or a JSX element (escape hatch: caller
 * owns size and color; a disabled element icon fades at the disabled
 * content opacity on its slot).
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component
 * bodies (bodies run once per mount) — every props read sits inside a
 * JSX expression or an accessor closure inside the Each row (rows
 * persist across selection changes, so each row's ripple instance lives
 * for the row's lifetime); the controlled `expanded` flip is watched in
 * an `effect`, which re-runs on prop changes.
 *
 * EVIDENCE BOUNDARY: the JSON + resolver pins here verify the DATA and
 * the resolver; rendered container pixels and the animated frames are
 * the CDP runtime wave's job (docs/tokens.md).
 */

import type { JSX } from "nsh";
import { effect, LayoutAnimation } from "nsh";
import { Text, View, platform } from "nsh";

import { Icon, type IconName } from "./icon";
import { createRipple } from "./ripple";
import {
  STATE_LAYER_OPACITY,
  type ElevationLevel,
  type RoleName,
  type SpringToken,
  type TypeRole,
  cornerRadius,
  elevationStyle,
  role,
  spring,
  springTransition,
  stateLayerBackground,
  typeStyle,
  withAlpha,
} from "./theme";
import data from "./tokens/floating-toolbar.json";

/** An icon slot: a name from ./icon (sized + colored by the component)
 * or a caller-built element (caller owns size and color). */
export type FloatingToolbarIcon = IconName | JSX.Element;

export interface FloatingToolbarItem {
  id: string;
  /** Shown beside the icon while expanded (icons only while collapsed).
   * Falls back into the item's accessible name. */
  label?: string;
  /** The action's icon: a name (recommended — colored per the selection
   * and disabled states) or an element (caller owns its color). */
  icon: FloatingToolbarIcon;
  /** What screen readers read for the item (the collapsed pill is
   * icon-only, so an accessible name is required). Falls back to
   * `label`, then the icon name humanized ("arrow-back" → "arrow back").
   */
  accessibilityLabel?: string;
}

export interface FloatingToolbarProps {
  /** The actions, in order. */
  items: FloatingToolbarItem[];
  /** CONTROLLED: whether the items' labels are revealed (false = the
   * icons-only pill). The caller drives it — a toggle or a
   * scroll-direction signal (the hub's scrollBehavior approximation). */
  expanded: boolean;
  /** The selected item's id — optional; when given, the item draws the
   * pill (md.comp.toolbar.standard.selected.button.container.color) in
   * both states. */
  value?: string;
  /** Called with a pressed item's id (single-select reporting). */
  onChange?: (id: string) => void;
  /** Also called with every enabled item press (momentary actions). */
  onItemPress?: (id: string) => void;
  /** "horizontal" (default) or "vertical" (VerticalFloatingToolbar). */
  direction?: "horizontal" | "vertical";
  /** Ids that ignore presses and draw the disabled content tokens. */
  disabledIds?: string[];
  /** Extra classes, merged after the component's own (layout only). */
  class?: string;
  /** Extra style, merged over the component's own. */
  style?: any;
  /** Test id of the toolbar; each item gets `<testID>-<id>`. */
  testID?: string;
}

/** Typed views over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests). */
interface ContainerData {
  crossSize: number;
  contentPadding: number;
  betweenSpace: number;
  shape: "full";
  elevation: ElevationLevel;
}
interface ItemsData {
  iconSize: number;
  cell: number;
  shape: "full";
  typeRole: TypeRole;
  expandedIconLabelSpace: number;
  expandedPadding: number;
  expandedStackSpace: number;
}
interface StateColorData {
  container: RoleName;
  content: RoleName;
  stateLayer: RoleName;
}
interface DisabledColorData {
  content: { color: RoleName; opacity: number };
}

const CONTAINER = data.container as unknown as ContainerData;
const ITEMS = data.items as unknown as ItemsData;
const COLORS = data.color as unknown as {
  toolbarContainer: RoleName;
  selected: StateColorData;
  unselected: StateColorData;
  disabled: DisabledColorData;
};

/** The expand-morph spring projection (the JSON's motion.expandMorph):
 * ONE LayoutAnimation config — AnimatedValue cannot bind width/height,
 * and LayoutAnimation expresses springs as a damping fraction + duration
 * (see the JSON's appliedNote). Read from the data so the renderer and
 * the tests share one source. */
const MORPH_SPRING_DAMPING = data.motion.expandMorph.springDamping as number;
const MORPH_SPRING_DURATION = data.motion.expandMorph.springDurationMs as number;
const MORPH_SPRING_TOKEN = data.motion.expandMorph.spring as SpringToken;

/** The one config for both directions of the collapsed↔expanded morph:
 * frames spring (update), entering/leaving labels fade (create/delete —
 * the JSON's labelFade property "opacity"). */
const EXPAND_LAYOUT_SPRING: import("nsh").LayoutAnimationConfig = {
  duration: MORPH_SPRING_DURATION,
  update: { type: "spring", springDamping: MORPH_SPRING_DAMPING },
  create: { type: "spring", springDamping: MORPH_SPRING_DAMPING, property: "opacity" },
  delete: { type: "spring", springDamping: MORPH_SPRING_DAMPING, property: "opacity" },
};

/** Single press feedback: Android's native ripple draws the pressed
 * state (the state-layer color at the pressed alpha); other platforms
 * render the ported ./ripple ink (see the header). */
const IS_ANDROID = platform.os === "android";

/** The colors of one item for a selection/disabled state, resolved
 * through the theme roles (null = no container override). Exported
 * because the headless tests can only read TEXT spans (spanStyle): the
 * fixture binds probe Texts to this same resolver — the CDP probe is
 * the visual cross-check (docs/tokens.md). Pure data resolution: call it
 * inside JSX/computed when it must be reactive. */
export function floatingToolbarColors(state: {
  selected?: boolean;
  disabled?: boolean;
}): { container: string | null; content: string; stateLayer: string } {
  const selected = state.selected ?? false;
  if (state.disabled) {
    const d = COLORS.disabled.content;
    return {
      // No disabled container row: the item keeps its per-state fill.
      container: role((selected ? COLORS.selected : COLORS.unselected).container),
      content: withAlpha(role(d.color), d.opacity),
      // Unused while disabled (the engine skips hover/focus/active);
      // reported for completeness.
      stateLayer: role((selected ? COLORS.selected : COLORS.unselected).stateLayer),
    };
  }
  const st = selected ? COLORS.selected : COLORS.unselected;
  return {
    container: role(st.container),
    content: role(st.content),
    stateLayer: role(st.stateLayer),
  };
}

/** Renders an icon slot per the icon contract (name → sized + colored
 * Icon; element → untouched). A disabled element icon fades at the
 * disabled content opacity on its slot (it owns its color); named icons
 * arrive pre-colored. */
function renderIconSlot(
  spec: FloatingToolbarIcon,
  size: number,
  color: string,
  disabled: boolean,
  disabledOpacity: number,
): JSX.Element {
  const icon =
    typeof spec === "string" ? <Icon name={spec as IconName} size={size} color={color} /> : spec;
  return disabled ? <View style={{ opacity: disabledOpacity }}>{icon}</View> : icon;
}

/** The floating toolbar: a contextual action pill that collapses/
 * expands (see the header for the hub geometry). */
export function FloatingToolbar(props: FloatingToolbarProps) {
  // Reactive: a closure, not a captured boolean, so a later `direction`
  // prop change re-lays the toolbar (jsx-and-components.md §Props — a
  // const read once would keep the first direction forever).
  const horiz = () => props.direction !== "vertical";

  // Announce the frame change BEFORE the caller's commit lands: the
  // effect re-runs when the controlled `expanded` prop changes; nsh
  // flushes ops after a turn's JS has run and a layout-animation command
  // LEADS the batch it lands in, so the very commit the caller's signal
  // write produces animates.
  let prevExpanded = props.expanded;
  effect(() => {
    const expanded = props.expanded;
    if (expanded === prevExpanded) return;
    prevExpanded = expanded;
    LayoutAnimation.configureNext(EXPAND_LAYOUT_SPRING);
  });

  // Body runs once: static data resolves at the module level; the radii
  // derive from the pinned cross sizes (corner "full" = half the min
  // side — exact numbers keep any radius transition step-free).
  const containerRadius = cornerRadius(CONTAINER.shape, CONTAINER.crossSize);
  const itemRadius = cornerRadius(ITEMS.shape, ITEMS.cell);
  // The selection re-fill springs like every sibling's color morph.
  const colorMorph = springTransition(spring(MORPH_SPRING_TOKEN));

  return (
    <View
      role="toolbar"
      testID={props.testID}
      class={props.class}
      style={[
        {
          // The 64dp cross-axis token: height for rows, width for
          // columns; the main axis hugs the items.
          height: horiz() ? CONTAINER.crossSize : undefined,
          width: horiz() ? undefined : CONTAINER.crossSize,
          // md.comp.toolbar.floating container.leading/trailing-space +
          // the androidx top/bottom ContentPadding rows.
          padding: CONTAINER.contentPadding,
          // md.comp.toolbar.floating container.between-space.
          gap: CONTAINER.betweenSpace,
          flexDirection: horiz() ? "row" : "column",
          // Hug the items: the container is only as big as needed
          // (guidelines Resizing/Floating) — never stretch to the parent.
          alignSelf: "flex-start",
          alignItems: "flex-start",
          backgroundColor: role(COLORS.toolbarContainer),
          borderRadius: containerRadius,
          ...elevationStyle(CONTAINER.elevation),
          ...colorMorph,
        },
        props.style,
      ]}
    >
      <Each of={props.items} key={(item) => item.id}>
        {(item) => {
          // Per-row state — runs once per row; rows persist across
          // selection changes, so the ripple instance and the item's
          // accessor closures live for the row's lifetime.
          const ripple = createRipple();
          const disabled = () => props.disabledIds?.includes(item().id) ?? false;
          const active = () => props.value === item().id;
          const label = () => item().label;
          const expanded = () => props.expanded;
          // Accessible name in BOTH states (collapsed pill is icon-only):
          // explicit `accessibilityLabel` > `label` > icon NAME humanized
          // ("arrow-back" → "arrow back"); an element icon carries no
          // name — the item falls back to a generic action name there.
          const a11yLabel = () =>
            item().accessibilityLabel ??
            item().label ??
            (typeof item().icon === "string"
              ? (item().icon as string).replace(/-/g, " ")
              : "action");
          const colors = () => floatingToolbarColors({ selected: active(), disabled: disabled() });
          /** The flat state-layer for hover/focus: pre-blended into the
           * opaque per-state fill (theme stateLayerBackground). */
          const layered = (alpha: number): string =>
            stateLayerBackground(colors().container, colors().stateLayer, alpha);
          /** The label reveals only while expanded (the legacy labeled
           * form; the hub's expanded state reveals content). */
          const showLabel = () => expanded() && label() != null;

          return (
            <View
              role="button"
              disabled={disabled()}
              accessibilityLabel={a11yLabel()}
              accessibilityState={active() ? { selected: true } : undefined}
              testID={props.testID ? `${props.testID}-${item().id}` : item().id}
              onPress={() => {
                if (disabled()) return;
                props.onItemPress?.(item().id);
                props.onChange?.(item().id);
              }}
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
                ripple: {
                  color: withAlpha(colors().stateLayer, STATE_LAYER_OPACITY.pressed),
                  foreground: true,
                },
              }}
              style={[
                {
                  // The 48dp minimum touch target in BOTH states
                  // (androidx: 24dp icons in 48dp-min IconButtons): the
                  // cross axis pins at the cell size, the label grows
                  // the main axis (the container hugs it).
                  height: horiz() ? ITEMS.cell : undefined,
                  width: horiz() ? undefined : ITEMS.cell,
                  minHeight: ITEMS.cell,
                  minWidth: ITEMS.cell,
                  // Expanded labeled metrics (hub-silent projections,
                  // recorded in the JSON): 8dp side padding + 8dp
                  // icon-label gap inline / 4dp under the icon.
                  paddingLeft: horiz() && showLabel() ? ITEMS.expandedPadding : 0,
                  paddingRight: horiz() && showLabel() ? ITEMS.expandedPadding : 0,
                  columnGap: horiz() && showLabel() ? ITEMS.expandedIconLabelSpace : 0,
                  rowGap: !horiz() && showLabel() ? ITEMS.expandedStackSpace : 0,
                  flexDirection: horiz() ? "row" : "column",
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: colors().container ?? undefined,
                  borderRadius: itemRadius,
                  transitionProperty: "backgroundColor",
                  ...colorMorph,
                  // Clips this item's ink to its own rounded frame.
                  overflow: "hidden",
                },
              ]}
              hoverStyle={{ backgroundColor: layered(STATE_LAYER_OPACITY.hover) }}
              focusStyle={{ backgroundColor: layered(STATE_LAYER_OPACITY.focus) }}
            >
              {/* The pressed ink (non-Android): clipped by this item's
                  own rounded frame; color = the item's state-layer
                  color, selection-aware. */}
              {IS_ANDROID ? null : ripple.ink(colors().stateLayer)}
              {renderIconSlot(
                item().icon,
                ITEMS.iconSize,
                colors().content,
                disabled(),
                COLORS.disabled.content.opacity,
              )}
              {showLabel() ? (
                <Text
                  style={[
                    typeStyle(ITEMS.typeRole),
                    { color: colors().content, textAlign: horiz() ? undefined : "center" },
                  ]}
                >
                  {label() as string}
                </Text>
              ) : null}
            </View>
          );
        }}
      </Each>
    </View>
  );
}
