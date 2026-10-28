/**
 * MD3 tabs for nsh — a row of primary (default) or secondary tabs
 * (material-3 skill component-catalog.md §Tabs: primary = top-level
 * navigation within a page, secondary = sub-sections within primary
 * content; the catalog distinguishes `md-primary-tab` / `md-secondary-tab`
 * but specifies no metrics, so the metrics below are the M3E mapping this
 * library uses).
 *
 * ## Variants (one component — variant prop, no duplication)
 * - primary (default): a 64-high (`h-16`) `md-surface` row; each tab an
 *   optional 24px icon over a `text-md-title-sm` label; the active tab is
 *   `md-primary` and carries the indicator — a 3px `rounded-md-full`
 *   `md-primary` bar, 64 wide, centered at the tab's bottom edge.
 * - secondary (`variant="secondary"`): a 48-high (`h-12`) row with
 *   text-only `text-md-label-lg` labels — secondary tabs never render
 *   icons (an item's `icon`, if given, is ignored) — and a thinner 2px
 *   indicator (same 64 width). The container stays `md-surface` like
 *   primary. Value/onChange machinery is shared.
 *
 * ## Sliding indicator (audit P1)
 * Once the tab row is measured (`onLayout`), non-scrollable tabs draw ONE
 * absolutely-positioned indicator bar that slides to the selected tab with
 * a `SPRING_FAST_SPATIAL` spring (./motion, Expressive fast spatial) — an
 * AnimatedValue `translateX`, animated on the UI thread (animation.md
 * §Animated values). Tabs are equal-width `flex-1` slots, so the target is
 * `index × slotWidth + (slotWidth − 64) / 2`. Until the first measurement
 * (headless tests never lay out) — and always in `scrollable` mode, where
 * slots have content-based widths — the indicator falls back to rendering
 * in place inside the active tab, its remount animated with a spring
 * layout animation (animation.md §LayoutAnimation, create/delete phases).
 * Per-tab `onLayout` origin measurement would let scrollable tabs slide
 * too; deferred as future work.
 *
 * ## Scrollable
 * `scrollable` wraps the row in a horizontal `Scroll`: tabs stop
 * compressing (`flex-1` off, `shrink-0`, `px-4` minimum padding — width
 * follows the content) and can run past the edges. Arrow-key selection
 * still moves the selection while the tablist holds focus (the keymap
 * bindings consume the keys; see below).
 *
 * ## aria-controls (framework limitation)
 * The catalog's a11y note connects each tab to its panel with
 * `aria-controls` (component-catalog.md §Tabs: "Connect tabs to panels
 * with `aria-controls`"). nsh exposes no aria-relationship attributes —
 * ViewProps carries accessibilityLabel/Hint/State/Value/ElementsHidden/
 * Actions/LiveRegion only, no `aria-controls` equivalent — so the
 * tab↔panel link is approximated: pass `panelId` and the tablist's
 * accessibilityLabel records the controlled panel ("Tabs, controls:
 * <panelId>"), keeping the documented tab↔tablist roles for the rest.
 *
 * Press feedback is the MD3 state layer (audit FIX-1b): a `md-primary` tint
 * directly on the tab — hover 8%, focus/pressed 12% (`duration-150` =
 * DURATION.short3), `rounded-md-full` per the fix spec — replacing the
 * `active:bg-md-primary/10` approximation. Android: native ripple via
 * `android.ripple` (./tokens `rippleColor` — the `md-primary` content color
 * at the 12% pressed state-layer alpha); non-Android platforms ignore the
 * `android` bag and keep the state layers.
 * The container has `role="tablist"`, tabs `role="tab"` reporting
 * `selected`.
 *
 * ## Keyboard (desktop/web — arrow-key tab switching)
 * The tablist is the single keyboard focus stop, per the ARIA tabs
 * pattern: the container takes presses (a no-op `onPress`) so the
 * framework treats it as a Tab stop — types.d.ts defines focus stops as
 * "views that take presses" (`focusable` defaults to true for them and
 * only opts OUT) — and the individual tabs are `focusable={false}`
 * (pointer-only, like a backdrop). onFocus/onBlur track whether the
 * tablist holds the keyboard focus; while it does, `keymap` bindings move
 * the selection (keystroke names per nsh's `Keymap` docs: `left`,
 * `right`, `home`, `end`):
 * - `left` / `right`: previous / next tab. No skipping — `TabItem` has no
 *   disabled state today, so every tab is a stop of the arrow walk.
 * - `home` / `end`: first / last tab.
 * Movement clamps at the ends (no wrap). Selection follows focus
 * ("automatic activation"), so Return/Space need no role here — they
 * would only press the container's no-op handler. The bindings use
 * keymap's default `when`, so they can never steal the arrows from a
 * focused text input (an editing input consumes caret keys itself,
 * `KeyBindingOptions` doc) — and an editing input would have taken the
 * focus, blurring the tablist and unbinding anyway.
 *
 * Arrow keys work wherever keymap shortcuts do (desktops, the web, and
 * iOS/Android with a hardware keyboard), once Tab has moved the focus to
 * the tablist — on platforms that move focus between pressables (macOS,
 * the web). With no binding active, arrows keep the framework behavior
 * (scrolling), and Tab/Shift+Tab/Return/Space are untouched.
 */

import { cleanup, createAnimatedValue, effect, keymap, LayoutAnimation, signal, token } from "nsh";
import { Scroll, Text, View } from "nsh";
import { Icon } from "./icon";
import type { IconName } from "./icon";
import { SPRING_FAST_SPATIAL } from "./motion";
import { rippleColor } from "./tokens";
import { TYPESCALE, typeStyle } from "./typography";

export interface TabItem {
  id: string;
  label: string;
  /** Optional icon name drawn at 24px above the label (primary tabs only;
   * secondary tabs are text-only and ignore it). */
  icon?: IconName;
}

/** Which tab design the row uses. */
export type TabsVariant = "primary" | "secondary";

export interface TabsProps {
  /** The tabs, in order. */
  items: TabItem[];
  /** The selected tab's id. */
  value: string;
  /** Called with the pressed (or arrow-moved-to) tab's id. */
  onChange?: (id: string) => void;
  /** `"primary"` (default: icons, title-sm labels, 3px indicator, h-16) or
   * `"secondary"` (text-only label-lg tabs, 2px indicator, h-12). */
  variant?: TabsVariant;
  /** Wraps the row in a horizontal `Scroll` whose tabs size to their
   * content (no `flex-1` compression) and may run past the edges
   * (catalog §Tabs md-tabs usage; the indicator degrades to the inline
   * per-tab bar — see "Sliding indicator" above). */
  scrollable?: boolean;
  /** The id of the tab panel this tablist controls, recorded in the
   * tablist's accessibilityLabel ("Tabs, controls: …") — nsh has no
   * aria-controls attribute (see "aria-controls" above). */
  panelId?: string;
  /** Extra classes, merged after the component's own (can override). */
  class?: string;
  /** Extra style, merged over the component's own. */
  style?: any;
  /** Test id of the tab row; each tab gets `<testID>-<id>`. */
  testID?: string;
}

/** Indicator bar width for the slide math (points; the class below spells
 * it `w-16`). A layout constant mirroring the class, not an animation
 * value. */
const INDICATOR_WIDTH = 64;

/** A row of tabs with the rounded bottom indicator on the active one. */
export function Tabs(props: TabsProps) {
  const secondary = () => props.variant === "secondary";
  // Scrollable is mount-time configuration (structural, not reactive).
  const scrollable = () => props.scrollable ?? false;
  // Whether the tablist holds the keyboard focus (drives the arrow
  // bindings below; the framework's Tab cycling delivers onFocus/onBlur
  // to press-taking views on macOS and the web).
  const focused = signal(false);
  // Measured row width (onLayout); 0 until the first layout — headless
  // tests never measure. Drives the sliding indicator and its fallback.
  const rowWidth = signal(0);
  // The one indicator's x offset, animated on the UI thread.
  const x = createAnimatedValue(0);
  // Spring only after the first placement (no slide-in on mount).
  let placed = false;

  // Slide the indicator to the selected tab: equal-width flex-1 slots, so
  // target = index × slot + (slot − indicator) / 2 centers the 64-wide bar
  // in the slot. Scrollable tabs skip this (inline indicators — their
  // slots are content-width).
  effect(() => {
    if (scrollable()) return;
    const width = rowWidth();
    const count = props.items.length;
    if (width <= 0 || count === 0) return;
    const index = Math.max(0, props.items.findIndex((tab) => tab.id === props.value));
    const slot = width / count;
    const target = index * slot + (slot - INDICATOR_WIDTH) / 2;
    if (placed) {
      x.spring(target, SPRING_FAST_SPATIAL); // interrupts the running spring, keeping its velocity
    } else {
      placed = true;
      x.set(target);
    }
  });

  // Selection from a press or an arrow key. In the inline-indicator modes
  // (unmeasured or scrollable) the bar remounts inside the active tab —
  // animate the remount with a spring (animation.md §LayoutAnimation);
  // the sliding layer doesn't need it.
  const select = (id: string) => {
    if (scrollable() || rowWidth() <= 0) LayoutAnimation.spring();
    props.onChange?.(id);
  };

  // Arrow-key selection while the tablist has keyboard focus. Bindings are
  // app-global, so they exist only while focused (effect + cleanup); a
  // component-scoped binding made during render would die with the
  // component, not with the focus — the effect keyed on `focused()` is the
  // precise scope. Handlers read `props` at call time, so the effect never
  // rebinds on mere value changes.
  effect(() => {
    if (!focused()) return;
    const move = (delta: number) => {
      const items = props.items;
      if (items.length === 0) return;
      const index = items.findIndex((t) => t.id === props.value);
      const next = Math.min(items.length - 1, Math.max(0, (index < 0 ? 0 : index) + delta));
      select(items[next].id);
    };
    const unbind = keymap.bind({
      left: () => move(-1),
      right: () => move(1),
      home: () => {
        if (props.items.length > 0) select(props.items[0].id);
      },
      end: () => {
        const last = props.items[props.items.length - 1];
        if (last) select(last.id);
      },
    });
    cleanup(unbind);
  });

  const tablist = (
    <View
      role="tablist"
      testID={props.testID}
      // The no-op press makes the container a "view that takes presses",
      // i.e. a keyboard focus stop (types.d.ts `focusable`); the tabs
      // themselves opt out below so the tablist is the one Tab stop.
      onPress={() => {}}
      onFocus={() => focused.set(true)}
      onBlur={() => focused.set(false)}
      // aria-controls approximation: the controlled panel recorded on the
      // tablist's label (framework has no aria-relationship attribute).
      accessibilityLabel={props.panelId ? `Tabs, controls: ${props.panelId}` : undefined}
      class={`relative ${secondary() ? "h-12" : "h-16"} flex-row bg-md-surface ${props.class ?? ""}`}
      style={props.style}
      onLayout={(bounds) => rowWidth.set(bounds.size.width)}
    >
      {/* The single sliding indicator (audit P1). First child → under the
          tabs; bottom-0 keeps it on the row's bottom edge. */}
      <If when={!scrollable() && rowWidth() > 0}>
        <View
          pointerEvents="none"
          class={`absolute bottom-0 left-0 w-16 rounded-md-full bg-md-primary ${
            secondary() ? "h-[2px]" : "h-[3px]"
          }`}
          style={{ transform: [{ translateX: x }] }}
        />
      </If>
      <Each of={props.items} key={(tab) => tab.id}>
        {(tab) => {
          const active = () => props.value === tab().id;
          // Inline indicator modes: unmeasured rows and scrollable rows
          // (content-width slots — see "Sliding indicator" above).
          const inlineIndicator = () => scrollable() || rowWidth() <= 0;
          return (
            <View
              role="tab"
              accessibilityLabel={tab().label}
              accessibilityState={{ selected: active() }}
              testID={props.testID ? `${props.testID}-${tab().id}` : tab().id}
              onPress={() => select(tab().id)}
              focusable={false}
              // Scrollable tabs size to their content (no compression);
              // fixed rows take equal flex-1 slots (slide math above).
              class={`relative items-center justify-center gap-1 rounded-md-full hover:bg-md-primary/8 focus:bg-md-primary/12 active:bg-md-primary/12 ${
                scrollable() ? "shrink-0 px-4" : "flex-1"
              }`}
              android={{ ripple: { color: rippleColor("md-primary"), foreground: true } }}
            >
              <If when={!secondary() ? tab().icon : undefined}>
                {(icon) => (
                  <Icon
                    name={icon()}
                    size={24}
                    color={active() ? token("md-primary") : token("md-on-surface-variant")}
                  />
                )}
              </If>
              <Text
                class={`${secondary() ? "text-md-label-lg" : "text-md-title-sm"} ${
                  active() ? "text-md-primary" : "text-md-on-surface-variant"
                }`}
                style={typeStyle(secondary() ? TYPESCALE.labelLg : TYPESCALE.titleSm)}
              >
                {tab().label}
              </Text>
              <If when={inlineIndicator() && active()}>
                <View
                  pointerEvents="none"
                  class="absolute bottom-0 left-0 right-0 flex-row justify-center"
                >
                  <View
                    class={`${secondary() ? "h-[2px]" : "h-[3px]"} w-16 rounded-md-full bg-md-primary`}
                  />
                </View>
              </If>
            </View>
          );
        }}
      </Each>
    </View>
  );

  // Scrollable: the row rides in a horizontal Scroll (the Scroll shows no
  // bar of its own; arrows stay bound to selection while the tablist holds
  // focus). scrollable is read once — mount-time configuration.
  return scrollable() ? (
    <Scroll horizontal scrollbar={false}>
      {tablist}
    </Scroll>
  ) : (
    tablist
  );
}
