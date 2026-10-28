/**
 * MD3 Expressive floating toolbar for nsh: a contextual pill of actions that
 * collapses to an icons-only FAB-like pill and expands to a labeled action
 * container (component-catalog.md §Toolbar: "Displays frequently used actions
 * relevant to current page context. Typically placed below top app bar or in
 * contextual positions.").
 *
 * Official counterpart (docs/expressive-matrix.md, Navigation table row
 * "Toolbar → FloatingToolbar (H/V)"; fetched Compose reference):
 * `HorizontalFloatingToolbar(expanded, modifier, colors, contentPadding,
 * scrollBehavior, shape, leadingContent, trailingContent,
 * expandedShadowElevation, collapsedShadowElevation, content)` — a pill of
 * actions that collapses/expands with per-state shadow levels, can hide on
 * scroll (`FloatingToolbarScrollBehavior` / `FloatingToolbarExitDirection`)
 * and can host an attached FAB (`FloatingToolbarHorizontalFabPosition`).
 * `VerticalFloatingToolbar` exists in the same package (verified in the
 * fetched package summary) and is covered here by `direction`.
 *
 * WHAT ANIMATES — collapsed ↔ expanded is one native layout spring
 * (`LayoutAnimation.configureNext`, the sanctioned route for frame changes:
 * nsh `Animated` values cannot bind width/height, the same constraint
 * button-group.tsx documents):
 * - The container's frame and shape morph (48-high `rounded-md-full` pill ↔
 *   ~80-high `rounded-md-lg` container).
 * - Each item's frame morphs (40×40 icon button ↔ 64×64 icon-over-label
 *   cell) and its selection pill morphs with it (40×40 ↔ 32×56).
 * - The labels are removed/inserted; the config's `delete`/`create` phases
 *   fade them (property "opacity").
 * Not animated: icon recolors. (The old per-state shadow swap is gone —
 * see APPROXIMATIONS: both states now share a single M3 Level 2 shadow.)
 *
 * The spring mirrors button-group.tsx's precedent: a `springDamping` of 0.9
 * (the dampingFraction of motion.ts's SPRING_FAST_SPATIAL — LayoutAnimation
 * expresses springs as damping ratio + duration, so the motion.ts preset
 * cannot be spread in directly) over ~DURATION.medium2 (300ms).
 *
 * Because `expanded` is CONTROLLED — the caller animates it (e.g. on scroll
 * direction) — the component watches it in an `effect` and calls
 * `LayoutAnimation.configureNext` the moment it flips. nsh flushes ops after
 * a turn's JS has run, and a layout-animation command LEADS the batch it
 * lands in (nsh-core test `layout_animation_leads_the_batch`), so the very
 * commit the caller's signal write produces animates.
 *
 * APPROXIMATIONS (vs the official spec, per the fetched citation):
 * - `scrollBehavior`: approximated as the caller-controlled `expanded` prop —
 *   no internal scroll detection; wire it to a scroll-direction signal.
 * - `FloatingToolbarExitDirection` exit animations: simplified to the single
 *   layout spring above (labels fade, frames spring).
 * - Per-state shadows: the citation names `collapsedShadowElevation` /
 *   `expandedShadowElevation` but not their dp values. The mapping table
 *   (typography-and-shape.md §276, L2 row "toolbar") lists a single rest
 *   level, so BOTH states use the dual key+ambient `ELEVATION.L2`
 *   (./tokens) — no per-state swap (audit elevation fix).
 * - Container color: the fetched sources do not name the token; we use
 *   `md-surface-container-high`, matching our other floating pill
 *   (search-bar.tsx). Revisit against `FloatingToolbarDefaults` colors if the
 *   exact value surfaces.
 * - State layer (audit FIX-1b): selected items carry an
 *   `md-on-secondary-container` overlay on their pill (hover 8%,
 *   focus/pressed 12%, `duration-150` = DURATION.short3); unselected items
 *   tint their own cell with `md-on-surface` at the same rates. Android:
 *   native ripple via `android.ripple` (./tokens `rippleColor` — the item's
 *   content color at the 12% pressed state-layer alpha,
 *   on-secondary-container active / on-surface inactive); non-Android
 *   platforms ignore the `android` bag and keep the state layers.
 * - `leadingContent` / `trailingContent` slots and attached FAB positions
 *   (`FloatingToolbarHorizontalFabPosition`) are not implemented — the items
 *   API mirrors our NavigationBar/NavigationRail shape.
 */

import { DURATION } from "./motion";
import { ELEVATION, rippleColor } from "./tokens";
import { TYPESCALE, typeStyle } from "./typography";
import { effect, LayoutAnimation, token } from "nsh";
import { Text, View } from "nsh";
import { Icon } from "./icon";
import type { IconName } from "./icon";

/** Damping ratio of the layout spring (mirrors SPRING_FAST_SPATIAL's 0.9
 * dampingFraction — see the header's motion notes). */
const EXPAND_SPRING_DAMPING = 0.9;

/** The one config used for both directions of the collapsed↔expanded morph. */
const EXPAND_LAYOUT_SPRING: import("nsh").LayoutAnimationConfig = {
  duration: DURATION.medium2,
  update: { type: "spring", springDamping: EXPAND_SPRING_DAMPING },
  create: { type: "spring", springDamping: EXPAND_SPRING_DAMPING, property: "opacity" },
  delete: { type: "spring", springDamping: EXPAND_SPRING_DAMPING, property: "opacity" },
};

export interface FloatingToolbarItem {
  id: string;
  /** Shown under the icon while expanded (icons only in the collapsed pill). */
  label?: string;
  /** Icon name drawn at 24px (`<Icon name={…} />`). */
  icon: IconName;
  /** What screen readers read for the item. The collapsed pill is icon-only,
   * so an accessible name is required (catalog §89 Buttons a11y: icon-only
   * buttons need `aria-label`). Falls back to `label`, then the icon name
   * humanized ("arrow-back" → "arrow back"). */
  accessibilityLabel?: string;
}

export interface FloatingToolbarProps {
  /** The actions, in order. */
  items: FloatingToolbarItem[];
  /** CONTROLLED: whether the toolbar is the expanded labeled container
   * (false = the icons-only pill). The caller animates it — e.g. from a
   * scroll-direction signal or a toggle. */
  expanded: boolean;
  /** The selected item's id — optional; when given, the item draws the pill
   * indicator (`md-secondary-container`) in both states, like NavigationBar. */
  value?: string;
  /** Called with a pressed item's id. */
  onChange?: (id: string) => void;
  /** Also called with every enabled item press (momentary actions). */
  onItemPress?: (id: string) => void;
  /** "horizontal" (default) or "vertical" (VerticalFloatingToolbar). */
  direction?: "horizontal" | "vertical";
  /** Ids that ignore presses and draw at 38% opacity. */
  disabledIds?: string[];
  /** Extra classes, merged after the component's own (can override). */
  class?: string;
  /** Extra style, merged over the component's own. */
  style?: any;
  /** Test id of the toolbar; each item gets `<testID>-<id>`. */
  testID?: string;
}

/** The floating toolbar: a contextual action pill that collapses/expands. */
export function FloatingToolbar(props: FloatingToolbarProps) {
  // Reactive: a closure, not a captured boolean, so a later `direction`
  // prop change re-lays the toolbar (jsx-and-components.md §Props — a const
  // read once would keep the first direction forever).
  const horiz = () => props.direction !== "vertical";

  // Announce the frame change BEFORE the caller's commit lands: the effect
  // re-runs when the controlled `expanded` prop changes (see the header).
  let prevExpanded = props.expanded;
  effect(() => {
    const expanded = props.expanded;
    if (expanded === prevExpanded) return;
    prevExpanded = expanded;
    LayoutAnimation.configureNext(EXPAND_LAYOUT_SPRING);
  });

  return (
    <View
      role="toolbar"
      testID={props.testID}
      class={
        `items-center gap-1 bg-md-surface-container-high ` +
        `${horiz() ? "flex-row" : "flex-col"} ` +
        `${props.expanded ? "rounded-md-lg px-2 py-2" : "rounded-md-full"} ` +
        `${props.expanded ? "" : horiz() ? "h-12 px-2" : "w-12 py-2"} ` +
        `${props.class ?? ""}`
      }
      // Elevation (mapping table §276, L2 row "toolbar"): BOTH states rest
      // at M3 Level 2 — the dual key+ambient ELEVATION.L2 shadow (./tokens).
      // Compose parameterizes collapsedShadowElevation/expandedShadowElevation
      // per state, but the mirror's mapping table names a single level, so
      // no per-state swap (replaces the old `shadow-md` ↔ `shadow-lg`).
      style={[{ boxShadow: ELEVATION.L2 }, props.style]}
    >
      <Each of={props.items} key={(item) => item.id}>
        {(item) => {
          const disabled = () => props.disabledIds?.includes(item().id) ?? false;
          const active = () => props.value === item().id;
          const label = () => item().label;
          // Accessible name in BOTH states (collapsed pill is icon-only):
          // explicit `accessibilityLabel` > `label` > icon name humanized
          // ("arrow-back" → "arrow back") — catalog §89 Buttons a11y.
          const a11yLabel = () =>
            item().accessibilityLabel ?? item().label ?? item().icon.replace(/-/g, " ");
          return (
            <View
              role="button"
              disabled={disabled()}
              accessibilityLabel={a11yLabel()}
              accessibilityState={{ selected: active() }}
              testID={props.testID ? `${props.testID}-${item().id}` : item().id}
              onPress={() => {
                if (disabled()) return;
                props.onItemPress?.(item().id);
                props.onChange?.(item().id);
              }}
              class={
                `group items-center justify-center gap-1 disabled:opacity-38 ` +
                `${props.expanded ? "h-16 w-16" : "h-10 w-10"} ` +
                `${
                  active()
                    ? ""
                    : "hover:bg-md-on-surface/8 focus:bg-md-on-surface/12 active:bg-md-on-surface/12"
                }`
              }
              android={{
                ripple: {
                  color: rippleColor(active() ? "md-on-secondary-container" : "md-on-surface"),
                  foreground: true,
                },
              }}
            >
              <View
                class={`relative items-center justify-center rounded-md-full ${
                  props.expanded ? "h-8 w-14" : "h-10 w-10"
                } ${active() ? "bg-md-secondary-container" : ""}`}
              >
                {active() ? (
                  <View
                    pointerEvents="none"
                    class="absolute inset-0 rounded-md-full bg-md-on-secondary-container/0 transition-colors duration-150 group-hover:bg-md-on-secondary-container/8 group-focus:bg-md-on-secondary-container/12 group-active:bg-md-on-secondary-container/12"
                  />
                ) : null}
                <Icon
                  name={item().icon}
                  size={24}
                  color={
                    active()
                      ? token("md-on-secondary-container")
                      : token("md-on-surface-variant")
                  }
                />
              </View>
              {props.expanded && label() != null ? (
                <Text
                  class={`text-md-label-md ${
                    active() ? "text-md-on-surface" : "text-md-on-surface-variant"
                  }`}
                  style={typeStyle(TYPESCALE.labelMd)}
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
