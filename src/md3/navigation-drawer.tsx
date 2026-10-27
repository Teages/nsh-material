/**
 * MD3 navigation drawer for nsh — the side destination switcher with the
 * largest destination capacity of the navigation family
 * (component-catalog.md §Navigation Drawer: "modal or persistent").
 *
 * Official counterparts (verified in the Compose Material 3 package summary,
 * see docs/expressive-matrix.md §NavigationDrawer): `ModalNavigationDrawer` +
 * `ModalDrawerSheet` (variant="modal") and `DismissibleNavigationDrawer` +
 * `DismissibleDrawerSheet` (variant="dismissible").
 *
 * ## variant="modal" (default)
 * An overlay: a 50% `md-scrim` over the whole container with the drawer
 * panel (`md-surface-container-low`, 28px-rounded leading edge) docked to
 * the left edge. The panel slides in from `-width` with the default spatial
 * spring, like the bottom sheet's entrance. Tapping the scrim calls
 * `onDismiss` — after `Keyboard.dismiss()`, so an open software keyboard
 * never lingers over a dismissed drawer; the panel is the scrim's sibling,
 * so taps on it never do. While a modal drawer is open, Escape dismisses
 * it through a `keymap` binding on `"escape"` taking the same path as the
 * scrim tap (`Keyboard.dismiss()` then `onDismiss`). The binding passes
 * `when: "always"` — the engine treats every non-typing key as one the
 * focused input may use (keymap.rs `edits_text`'s catch-all), so the
 * DEFAULT would not fire while a focused input holds the keyboard focus.
 * The binding is made in an effect keyed on `modal() && open` and unbound
 * by its cleanup, so
 * the dismissible (static, always-open) variant never binds and a closed
 * modal drawer never binds. It does not fight the framework's own Escape
 * semantics (close the newest nsh/base Dialog, else go back — web.md
 * §Keyboard): this overlay is an in-tree `View`, not an nsh/base Dialog,
 * on no stack, so with no binding active the framework has nothing to
 * close; with the binding active the platform consumes the key (nsh
 * `Keymap` docs). `open` drives visibility and the caller owns the
 * state: per M3, pressing an item does NOT close a modal drawer — handle it
 * in `onChange` (set `open` false) if you want selection to dismiss.
 *
 * ## variant="dismissible"
 * No scrim, no overlay: an always-visible inline column for persistent
 * layouts (`md-surface`, full height via the parent's cross-axis stretch —
 * give it an explicit height when the parent doesn't stretch). The `open`
 * prop is ignored in this variant (the official DismissibleNavigationDrawer
 * toggles between this static dock and a swipe-hidden state; our static dock
 * is the always-open half of that).
 *
 * ## Content (both variants)
 * Optional `header` slot (headline/logo area), then one pill row per item —
 * 56-high full-width rows whose active indicator is the rounded-full pill
 * (`md-secondary-container` with `md-on-secondary-container` icon and
 * label-large label; inactive rows `md-on-surface-variant`), mirroring the
 * navigation bar/rail selection colors — then a `footer` slot pushed to the
 * bottom. Item styling follows navigation-rail.tsx's state-layer approach
 * (`group-active:` tint) for family consistency. Items report
 * `role="tab"`/`selected` under a `role="tablist"` drawer.
 *
 * ## Approximations vs the official spec (all cosmetic/behavioral deltas)
 * - No edge-swipe gesture: the official modal/dismissible drawers close
 *   (respectively open) via an edge swipe; ours is prop-driven with
 *   scrim-tap close only. Gesture support can follow via pan gestures.
 * - No exit animation: the overlay unmounts when `open` turns false (same
 *   as bottom-sheet.tsx); only the entrance springs.
 * - Item metrics follow Compose `NavigationDrawerItem` defaults (56dp rows,
 *   12dp container padding, 4dp item gap) — not extracted from a fetched
 *   spec page, so treat exact paddings as approximate.
 * - `width` (default 300) approximates the official 360dp modal drawer
 *   sheet width; it is a prop so callers can match the spec.
 */

import { token, keymap, cleanup } from "nsh";
import type { JSX } from "nsh";
import { createAnimatedValue, effect, Keyboard, Text, View } from "nsh";
import type { NavigationBarItem } from "./navigation-bar";
import { Icon } from "./icon";
import { SPRING_DEFAULT_SPATIAL } from "./motion";

export type NavigationDrawerVariant = "modal" | "dismissible";

export interface NavigationDrawerProps {
  /**
   * Whether the modal drawer shows. Ignored for variant="dismissible",
   * which renders its static dock unconditionally.
   */
  open: boolean;
  /** "modal" (default): scrim overlay + slide-in sheet. "dismissible": static inline dock. */
  variant?: NavigationDrawerVariant;
  /** The destinations, in order. */
  items: NavigationBarItem[];
  /** The selected destination's id. */
  value: string;
  /**
   * Called with the pressed destination's id. The modal drawer stays open
   * (caller controls `open`); dismiss its overlay in here if wanted.
   */
  onChange?: (id: string) => void;
  /** Slot above the items — logo/headline area. */
  header?: JSX.Element;
  /** Slot at the bottom of the drawer. */
  footer?: JSX.Element;
  /** Modal only: called when the scrim is tapped. */
  onDismiss?: () => void;
  /** Drawer width in points (default 300; official sheet is 360). */
  width?: number;
  testID?: string;
  /** Extra classes, merged after the component's own (can override). */
  class?: string;
  /** Extra style, merged over the component's own. */
  style?: any;
}

/** The drawer's resting off-screen offset for a given width. */
const offscreen = (width: number) => -width;

export function NavigationDrawer(props: NavigationDrawerProps) {
  const width = () => props.width ?? 300;
  const modal = () => (props.variant ?? "modal") === "modal";

  const x = createAnimatedValue(offscreen(width()));
  // The panel enters from the left whenever it opens; while closed it parks
  // off-screen so the next open starts the spring from the edge again
  // (same pattern as bottom-sheet.tsx — no exit animation, documented above).
  effect(() => {
    if (modal() && props.open) {
      x.set(offscreen(width()));
      x.spring(0, SPRING_DEFAULT_SPATIAL);
    } else {
      x.set(offscreen(width()));
    }
  });

  // Escape closes a MODAL drawer while open — the same path as the scrim
  // tap. The binding is scoped to `modal() && props.open` (effect +
  // cleanup), so the dismissible variant (no overlay to dismiss) and a
  // closed drawer never bind; see the header note for why it cannot
  // double-fire with the framework's own Escape behavior. when:"always"
  // (see the header): the default would drop Escape while a focused input
  // holds the keyboard focus — keymap.rs `edits_text` treats every
  // non-typing key, Escape included, as one it may use.
  effect(() => {
    if (!modal() || !props.open) return;
    const unbind = keymap.bind(
      "escape",
      () => {
        Keyboard.dismiss();
        props.onDismiss?.();
      },
      { when: "always" },
    );
    cleanup(unbind);
  });

  const renderItem = () => (
    <Each of={props.items} key={(item) => item.id}>
      {(item) => {
        const active = () => props.value === item().id;
        return (
          <View
            role="tab"
            accessibilityLabel={item().label}
            accessibilityState={{ selected: active() }}
            testID={props.testID ? `${props.testID}-item-${item().id}` : `item-${item().id}`}
            onPress={() => {
              Keyboard.dismiss();
              props.onChange?.(item().id);
            }}
            class={`group h-14 flex-row items-center gap-3 rounded-md-full px-4 ${
              active()
                ? "bg-md-secondary-container group-active:bg-md-secondary-container/80"
                : "group-active:bg-md-on-surface/8"
            }`}
          >
            <Icon
              name={item().icon}
              size={24}
              color={
                active() ? token("md-on-secondary-container") : token("md-on-surface-variant")
              }
            />
            <Text
              class={`flex-1 text-md-label-lg ${
                active() ? "text-md-on-secondary-container" : "text-md-on-surface-variant"
              }`}
            >
              {item().label}
            </Text>
          </View>
        );
      }}
    </Each>
  );

  const body = () => (
    <>
      {props.header ? <View class="px-4 pb-2 pt-4">{props.header}</View> : null}
      <View class="flex-col gap-1 px-3 py-2">{renderItem()}</View>
      <View class="flex-1" />
      {props.footer ? <View class="px-4 pb-4">{props.footer}</View> : null}
    </>
  );

  // Reactive variant pick: <If> swaps the modal overlay for the static dock
  // when a later `variant` change flips `modal()` — a top-level `if (…)`
  // return would keep whichever branch ran first (jsx-and-components.md
  // §Props: branch on props in JSX, not in the body).
  return (
    <If
      when={modal()}
      else={
        <View
          role="tablist"
          testID={props.testID}
          class={`flex-col bg-md-surface ${props.class ?? ""}`}
          style={[{ width: width() }, props.style]}
        >
          {body()}
        </View>
      }
    >
      <If when={props.open}>
        <View
          class="absolute inset-0 z-50 bg-md-scrim/50"
          onPress={() => {
            Keyboard.dismiss();
            props.onDismiss?.();
          }}
          testID={props.testID ? `${props.testID}-scrim` : undefined}
        />
        <View
          role="tablist"
          testID={props.testID}
          class={`absolute bottom-0 left-0 top-0 z-50 flex-col rounded-r-md-xl bg-md-surface-container-low ${props.class ?? ""}`}
          style={[{ width: width() }, { transform: [{ translateX: x }] }, props.style]}
        >
          {body()}
        </View>
      </If>
    </If>
  );
}
