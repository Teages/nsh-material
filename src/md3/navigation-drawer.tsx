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
 * panel (`md-surface-container-low`, 16px-rounded end edge) docked to
 * the left edge. The panel slides in from `-width` at motion.ts's overlay
 * enter pairing (emphasized decelerate + 400 ms; typography-and-shape.md
 * §338) while the scrim fades in, and leaves the same way reversed at the
 * exit pairing (emphasized accelerate + 200 ms) — the unmount waits for
 * the exit (audit overlay-exit fix). The slide distance is the drawer's
 * own width, written as keyframes: the presets' fixed 24/64pt distances
 * would not clear a 300pt panel (animation.md: "for larger views, scale a
 * motion's values or write your own keyframes"). The overlay lives in
 * `DrawerOverlay`, mounted fresh per open (`createMotion({ enter })` plays
 * at motion creation, so the entrance replays every time); a re-open while
 * an exit is still playing replays the entrance, interrupting the exit.
 * Motions follow the system reduced-motion setting natively
 * (animation.md). Drag-to-close (M3: a modal drawer closes on a drag
 * toward its docked edge — material-catalog §Navigation drawer; the
 * Compose `ModalNavigationDrawer` sheet is swipeable): the panel's
 * translateX — the very motion channel the enter/exit slide drives — is
 * pan-bound (`pan={{ x: panel.translateX }}`, touch-and-gestures.md), so
 * a drag follows the finger on the UI thread and the grab stops whatever
 * slide is playing where it is. The drawer opens from the left, so only a
 * LEFTWARD drag — the closing direction — can dismiss: on release, a
 * leftward fling faster than `SWIPE_DISMISS_VELOCITY` or a drag past
 * `SWIPE_DISMISS_DISTANCE` of the panel's width (both ./motion —
 * engineering approximations; the spec sets no numbers) dismisses through
 * the same path as the scrim tap (`Keyboard.dismiss()` then `onDismiss`);
 * the open=false exit then plays its keyframes from the channel's CURRENT
 * value, read at exit time, so a drag part-way off-screen exits from
 * there instead of jumping back to rest first. Anything less — a rightward
 * drag (toward the content: the panel rubber-bands and always returns), a
 * short drag, a system-cancelled gesture — springs back to rest on the
 * default spatial spring, carrying the release velocity. The scrim takes
 * no gesture (a possible follow-up); the dismissible variant stays a
 * static dock. Tapping the scrim calls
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
 * navigation bar/rail selection colors — with the standard MD3 state layer
 * (audit FIX-1b): active rows carry an `md-on-secondary-container` overlay
 * (hover 8%, focus/pressed 12%, `duration-150` = DURATION.short3); inactive
 * rows tint themselves with `md-on-surface` at the same rates. Items report
 * `role="tab"`/`selected` under a `role="tablist"` drawer.
 *
 * ## Approximations vs the official spec (all cosmetic/behavioral deltas)
 * - Gestures: the modal panel drag-closes (see the modal section above);
 *   still missing vs the official drawers: the edge swipe that OPENS a
 *   modal drawer, a draggable scrim, and the dismissible variant's
 *   swipe-hidden state (ours is the always-open half of that toggle).
 *   These build on the touch docs' pan gestures.
 * - The modal slide distance freezes at mount: the enter/exit keyframes
 *   use the width the overlay mounted with, so a mid-session `width` prop
 *   change applies from the NEXT open (width is a layout constant in
 *   practice).
 * - Item metrics follow Compose `NavigationDrawerItem` defaults (56dp rows,
 *   12dp container padding, 4dp item gap) — not extracted from a fetched
 *   spec page, so treat exact paddings as approximate.
 * - Android: native ripple via `android.ripple` (./tokens `rippleColor` —
 *   the item's content color at the 12% pressed state-layer alpha,
 *   on-secondary-container active / on-surface inactive); non-Android
 *   platforms ignore the `android` bag and keep the state layers.
 * - `width` (default 300) approximates the official 360dp modal drawer
 *   sheet width; it is a prop so callers can match the spec.
 */

import { keymap, cleanup, createMotion, signal, token } from "nsh";
import type { JSX } from "nsh";
import { effect, Keyboard, Text, View } from "nsh";
import type { NavigationBarItem } from "./navigation-bar";
import { Icon } from "./icon";
import { ENTER_OVERLAY, EXIT_OVERLAY, SPRING_DEFAULT_SPATIAL, SWIPE_DISMISS_DISTANCE, SWIPE_DISMISS_VELOCITY } from "./motion";
import { rippleColor } from "./tokens";
import { TYPESCALE, typeStyle } from "./typography";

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

/** The panel's enter (at mount): slides from its full width to the left of
 * the leading edge, at the enter pairing's timing. */
const panelEnter = (width: number): import("nsh").MotionSpec => ({
  duration: ENTER_OVERLAY.duration,
  easing: ENTER_OVERLAY.easing,
  keyframes: { translateX: [offscreen(width), 0] },
});

/** The panel's exit: back out to the off-screen park, at the exit
 * pairing's timing. `from` is the translateX value to start from — a
 * drag-to-close may have left the channel part-way (0 = the resting
 * panel, the plain-close case). */
const panelExit = (width: number, from = 0): import("nsh").MotionSpec => ({
  duration: EXIT_OVERLAY.duration,
  easing: EXIT_OVERLAY.easing,
  keyframes: { translateX: [from, offscreen(width)] },
});

export function NavigationDrawer(props: NavigationDrawerProps) {
  const width = () => props.width ?? 300;
  const modal = () => (props.variant ?? "modal") === "modal";

  // The modal overlay mounts when opened and STAYS mounted until its
  // exit animation finishes (DrawerOverlay reports back via `onExited`).
  const mounted = signal(false);
  effect(() => {
    if (modal() && props.open) mounted.set(true);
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
            class={`group relative h-14 flex-row items-center gap-3 rounded-md-full px-4 ${
              active()
                ? "bg-md-secondary-container"
                : "hover:bg-md-on-surface/8 focus:bg-md-on-surface/12 active:bg-md-on-surface/12"
            }`}
            android={{
              ripple: {
                color: rippleColor(active() ? "md-on-secondary-container" : "md-on-surface"),
                foreground: true,
              },
            }}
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
                active() ? token("md-on-secondary-container") : token("md-on-surface-variant")
              }
            />
            <Text
              class={`flex-1 text-md-label-lg ${
                active() ? "text-md-on-secondary-container" : "text-md-on-surface-variant"
              }`}
              style={typeStyle(TYPESCALE.labelLg)}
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
      <If when={mounted()}>
        <DrawerOverlay {...props} onExited={() => mounted.set(false)}>{body()}</DrawerOverlay>
      </If>
    </If>
  );
}

/** Props of the mounted modal overlay: the drawer's own (its `body()`
 * content arrives as `children`) plus the unmount report. `{...props}`
 * keeps every prop a getter. */
type DrawerOverlayProps = NavigationDrawerProps & {
  children?: JSX.Element;
  onExited: () => void;
};

/** The modal drawer overlay: scrim + docked panel. Mounted fresh per open
 * (the drawer's `<If>` re-creates it), so the enter motions — which play
 * when `createMotion` runs, i.e. when this body runs — animate every
 * opening. The slide distance freezes at the width mounted with (see the
 * header's approximations). */
function DrawerOverlay(props: DrawerOverlayProps) {
  const w = props.width ?? 300;
  const scrim = createMotion({
    enter: "fadeIn",
    duration: ENTER_OVERLAY.duration,
    easing: ENTER_OVERLAY.easing,
  });
  const panel = createMotion({ enter: panelEnter(w) });

  // Release of a drag-to-close (header, modal section): thresholds are
  // engineering approximations (./motion — the spec sets no numbers). The
  // drawer opens from the left, so only the CLOSING direction (leftward,
  // negative) can dismiss: a leftward fling past SWIPE_DISMISS_VELOCITY
  // (points/second) or a drag past SWIPE_DISMISS_DISTANCE of the panel
  // width walks the scrim-tap path (Keyboard.dismiss() + onDismiss); the
  // open=false exit below starts its keyframes from the channel's current
  // value, so the gesture starts no second animation here (a decay or an
  // extra timing would double-drive the channel against that exit).
  // Anything less — a rightward drag (the panel rubber-bands over the
  // content and always returns), a short drag, a system-cancelled gesture
  // — springs back to rest on the default spatial spring with the release
  // velocity.
  const panEnd = (e: import("nsh").PanEvent) => {
    const settle = () =>
      panel.translateX.spring(0, { ...SPRING_DEFAULT_SPATIAL, velocity: e.velocityX });
    if (e.cancelled) return settle();
    const dragged = (e.valueX ?? 0) < -w * SWIPE_DISMISS_DISTANCE;
    if (dragged || e.velocityX < -SWIPE_DISMISS_VELOCITY) {
      Keyboard.dismiss();
      props.onDismiss?.();
      return;
    }
    settle();
  };

  // Exit bookkeeping (dialog.tsx's): `exiting` marks an exit in flight (a
  // re-open then replays the entrances); `seq` invalidates stale exits —
  // only the LATEST exit may report the unmount.
  let exiting = false;
  const seq = { n: 0 };
  effect(() => {
    if (props.open) {
      seq.n++;
      if (exiting) {
        exiting = false;
        void panel.play(panelEnter(w));
        void scrim.play("fadeIn", {
          duration: ENTER_OVERLAY.duration,
          easing: ENTER_OVERLAY.easing,
        });
      }
      return;
    }
    exiting = true;
    const s = seq.n;
    void (async () => {
      // Start the exit where the channel really is: a drag-to-close may
      // have left translateX part-way, and the keyframes would otherwise
      // jump it back to rest before sliding out. A plain close reads 0 —
      // exactly the old behavior.
      const from = await panel.translateX.getValue();
      await Promise.all([
        panel.play(panelExit(w, from)),
        scrim.play("fadeOut", {
          duration: EXIT_OVERLAY.duration,
          easing: EXIT_OVERLAY.easing,
        }),
      ]);
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open) props.onExited();
    })();
  });

  return (
    <>
      <View
        /* M3 scrim: black @ 32% opacity — androidx material3 ScrimTokens.ContainerOpacity = 0.32f (Scrim.kt ScrimDefaults.color). */
        class="absolute inset-0 z-50 bg-md-scrim/32"
        style={scrim.style}
        onPress={() => {
          Keyboard.dismiss();
          props.onDismiss?.();
        }}
        testID={props.testID ? `${props.testID}-scrim` : undefined}
      />
      <View
        role="tablist"
        testID={props.testID}
        // Drag-to-close (header, modal section): pan bound to the motion's
        // own translateX channel — the value the enter/exit slide drives —
        // so a grab mid-slide takes over from where the slide is. Item
        // presses inside coexist with the pan natively (a tap never
        // activates the drag).
        pan={{ x: panel.translateX }}
        onPanEnd={panEnd}
        // Shape (audit P1-7): the sheet rounds its END corners at `large`
        // (16) — verified against Compose (androidx-main):
        // NavigationDrawer.kt L1062-1064 DrawerDefaults.shape →
        // NavigationDrawerTokens.ContainerShape (tokens/NavigationDrawerTokens.kt
        // L64-65) → ShapeKeyTokens.CornerLargeEnd → tokens/ShapeTokens.kt
        // L48-54 RoundedCornerShape(topEnd/bottomEnd = 16dp, start = 0).
        // Matches the mapping table's "Navigation drawer → large (end
        // corners)" (typography-and-shape.md §193). Previously extra-large
        // (28) — the mapping-table 16 is the Compose value after all.
        class={`absolute bottom-0 left-0 top-0 z-50 flex-col rounded-r-md-lg bg-md-surface-container-low ${props.class ?? ""}`}
        style={[panel.style, { width: w }, props.style]}
      >
        {props.children}
      </View>
    </>
  );
}
