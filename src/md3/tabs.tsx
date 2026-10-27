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
 * Press feedback is a `md-primary` 10% state layer on the tab (`active:`).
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

import { cleanup, effect, keymap, signal, token } from "nsh";
import { Text, View } from "nsh";
import { Icon } from "./icon";
import type { IconName } from "./icon";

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
  /** Extra classes, merged after the component's own (can override). */
  class?: string;
  /** Extra style, merged over the component's own. */
  style?: any;
  /** Test id of the tab row; each tab gets `<testID>-<id>`. */
  testID?: string;
}

/** A row of tabs with the rounded bottom indicator on the active one. */
export function Tabs(props: TabsProps) {
  const secondary = () => props.variant === "secondary";
  // Whether the tablist holds the keyboard focus (drives the arrow
  // bindings below; the framework's Tab cycling delivers onFocus/onBlur
  // to press-taking views on macOS and the web).
  const focused = signal(false);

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
      props.onChange?.(items[next].id);
    };
    const unbind = keymap.bind({
      left: () => move(-1),
      right: () => move(1),
      home: () => {
        if (props.items.length > 0) props.onChange?.(props.items[0].id);
      },
      end: () => {
        const last = props.items[props.items.length - 1];
        if (last) props.onChange?.(last.id);
      },
    });
    cleanup(unbind);
  });

  return (
    <View
      role="tablist"
      testID={props.testID}
      // The no-op press makes the container a "view that takes presses",
      // i.e. a keyboard focus stop (types.d.ts `focusable`); the tabs
      // themselves opt out below so the tablist is the one Tab stop.
      onPress={() => {}}
      onFocus={() => focused.set(true)}
      onBlur={() => focused.set(false)}
      class={`${secondary() ? "h-12" : "h-16"} flex-row bg-md-surface ${props.class ?? ""}`}
      style={props.style}
    >
      <Each of={props.items} key={(tab) => tab.id}>
        {(tab) => {
          const active = () => props.value === tab().id;
          return (
            <View
              role="tab"
              accessibilityLabel={tab().label}
              accessibilityState={{ selected: active() }}
              testID={props.testID ? `${props.testID}-${tab().id}` : tab().id}
              onPress={() => props.onChange?.(tab().id)}
              focusable={false}
              class="relative flex-1 items-center justify-center gap-1 active:bg-md-primary/10"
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
              >
                {tab().label}
              </Text>
              <If when={active()}>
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
}
