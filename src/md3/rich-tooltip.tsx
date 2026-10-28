/**
 * MD3 rich tooltip for nsh: `RichTooltip` — the multi-line tooltip with an
 * optional headline and an optional, PRESSABLE action (matrix §RichTooltip;
 * extends `tooltip.tsx`, which stays the plain variant).
 *
 * Official Compose counterpart (fetched live from the androidx source,
 * compose/material3/src/commonMain/kotlin/androidx/compose/material3/Tooltip.kt):
 *
 *   @ExperimentalMaterial3Api fun TooltipScope.RichTooltip(
 *       modifier, title: (() -> Unit)? = null, action: (() -> Unit)? = null,
 *       caretShape: (Shape)? = null, maxWidth: Dp = TooltipDefaults.richTooltipMaxWidth,
 *       shape = TooltipDefaults.richTooltipContainerShape,
 *       colors: RichTooltipColors = TooltipDefaults.richTooltipColors(),
 *       tonalElevation, shadowElevation = RichTooltipTokens.ContainerElevation,
 *       text: @Composable () -> Unit)
 *
 * The official layout is a column — title (subhead font, title content
 * color) → text (supporting font) → action (action-label font, min height
 * 36 dp, 8 dp bottom padding) — on an inverse-surface surface (the M3
 * tokens behind `richTooltipColors()`), max width 320 dp, horizontal
 * padding 16 dp, 4 dp between tooltip and anchor. All mirrored here:
 * `md-inverse-surface` container `rounded-md-md` `w-[280px]` `px-4`,
 * `text-md-title-sm` headline and `text-md-body-sm` body in
 * `md-inverse-on-surface`, action as a text button in `md-inverse-primary`
 * (`min-h-9` = the official 36 dp action-label minimum, `rounded-md-full`,
 * inverse-primary state layer: hover 8%, focus/pressed 12% — audit FIX-1b
 * completed the pressed-only tint to the full tri-state), `mb-1` anchor
 * spacing. Vertical rhythm between the slots is approximated with 4 pt
 * margins (Compose uses `paddingFromBaseline` offsets).
 *
 * Elevation (audit elevation fix, mapping table §276, L2 row "rich
 * tooltips"): the pill rests at M3 Level 2 — the dual key+ambient
 * `ELEVATION.L2` shadow (./tokens), applied as a `boxShadow` style,
 * replacing the old `shadow-md` approximation.
 *
 * THE POINT OF THIS COMPONENT — the action is clickable while shown:
 * unlike `tooltip.tsx` (whose pill takes no touches), the rich tooltip's
 * pill is a normal hit target and the action row is a `role="button"` view.
 * Never set `pointerEvents="none"` on it.
 *
 * Behavior:
 * - `trigger: "longpress"` (default) — a long press on the wrapper reveals
 *   the tooltip. Persistence follows the OFFICIAL rule: an actionable
 *   tooltip is PERSISTENT — with an action and no explicit `autoHideMs`
 *   no auto-hide timer runs at all, and dismissal is the action press or
 *   Escape (the official state is `rememberTooltipState(isPersistent =
 *   true)` — "Ideally, this should be set to true when there is actionable
 *   content" — and a 3 s timer under an action the user is reaching for
 *   makes the reveal self-canceling). The full policy matrix:
 *
 *     action    autoHideMs   behavior
 *     present   omitted      persistent — no timer, Escape/action dismiss
 *     present   given        hides after the given ms (explicit choice)
 *     absent    omitted      hides after 3000 ms (the plain tooltip)
 *     absent    given        hides after the given ms
 *
 *   A press that reaches the wrapper: hides the PLAIN tooltip (no action —
 *   the old convenience; a pressable child, e.g. an `IconButton`, consumes
 *   its own presses, exactly as in `tooltip.tsx`) but deliberately does
 *   NOT hide an actionable one — an accidental tap on the anchor while
 *   moving toward the tooltip must not dismiss it mid-action-click.
 * - `trigger: "controlled"` — the caller owns visibility via `open`;
 *   `onDismiss` reports every hide request (Escape, action press). No
 *   auto-hide timer runs in this mode.
 * - Escape hides while shown — a `keymap` binding on `"escape"` scoped to
 *   the shown state (effect + cleanup) with `when: "always"`, the
 *   menu.tsx/dialog.tsx pattern: the engine treats every non-typing key
 *   as one the focused input may use (keymap.rs `edits_text`'s catch-all),
 *   so the default `when` would drop Escape whenever any input holds the
 *   keyboard focus. The close path matches dialog.tsx's: `Keyboard.dismiss()`
 *   first (an open software keyboard must not linger over the gone
 *   tooltip), then hide (+ `onDismiss`). The binding never fights the
 *   framework's own Escape semantics (web.md §Keyboard) because this pill
 *   is an in-tree `View` on no dialog stack.
 * - Pressing the action runs `action.onPress` and then hides the tooltip.
 * - Event ordering — the long-press reveal is not self-canceling: in nsh a
 *   completed long press never synthesizes the follow-up press
 *   (touch-and-gestures.md, `onLongPress`: "The press handler does not
 *   follow"), so the finger lift that ends the reveal gesture cannot fire
 *   the wrapper's `onPress`, and no reveal-timestamp guard is needed; and
 *   while an actionable tooltip shows, the wrapper's `onPress` is a no-op
 *   (above), so not even the NEXT tap can dismiss it before the action.
 * - Timers are cleared on hide and unmount (effect cleanup).
 * - The persistence policy is REACTIVE (reactivity.md §What runs, and
 *   when — the component body runs once, so `action`/`autoHideMs` are
 *   read inside the timer effect, never captured at creation): while the
 *   tooltip is shown, giving it an action (with no explicit autoHideMs)
 *   clears a running auto-hide timer and goes persistent, taking the
 *   action away starts the plain 3 s timer, and setting/explicitly
 *   changing `autoHideMs` restarts the timer at the new delay.
 *   The action pill's own presence in the JSX is a reactive binding and
 *   follows `action` the same way.
 *
 * Approximations (documented): no caret, no `TooltipBox`/`TooltipState`/`MutatorMutex` plumbing
 * (one tooltip per wrapper, no global single-tooltip mutex). The pill is a
 * FIXED `w-[280px]`: nsh measures absolutely-positioned children against
 * the anchor's box, so an auto-width pill collapses to the wrapper's width
 * and wraps its body one word per line (`max-w` only caps, it cannot
 * widen). The official intrinsic behavior — content-sized up to
 * `TooltipDefaults.richTooltipMaxWidth` (320 dp) — is therefore
 * approximated with a fixed 280 pt width (under the 320 cap with margin,
 * and it fits narrow phones inside the preview boxes). Cost: an anchor
 * near the screen's right edge can push the left-anchored pill past the
 * edge (no flip/clamp logic, like the other anchored popovers here).
 * Tapping the pill's body (not the action) does nothing.
 *
 * Motion (audit overlay-exit fix): the pill fades in at motion.ts's
 * transient pairing (emphasized decelerate + 150 ms) and fades out at the
 * overlay exit pairing (emphasized accelerate + 200 ms — typography-
 * and-shape.md §338); the unmount waits for the fade. The pill lives in
 * `RichTooltipPill`, mounted fresh per show (`createMotion({ enter })`
 * plays at motion creation, so the fade-in replays every time); a re-show
 * while a fade-out is still playing replays the fade-in, interrupting it.
 * EVERY hide path (auto-hide timer, Escape, the action press, a wrapper
 * tap of a plain tooltip, the controlled `open` flip) funnels through the
 * same `shown` flip, so all of them play the exit. Motions follow the
 * system reduced-motion setting natively (animation.md).
 */

import type { JSX } from "nsh";
import { cleanup, createMotion, effect, Keyboard, keymap, signal, Text, View } from "nsh";
import { ENTER_TRANSIENT, EXIT_OVERLAY } from "./motion";
import { ELEVATION, rippleColor } from "./tokens";
import { TYPESCALE, typeStyle } from "./typography";

/** Plain tooltip's default long-press auto-hide (the brief's 3 s). With an
 * action and no explicit `autoHideMs` the tooltip is persistent instead —
 * see the persistence matrix in the header. */
const DEFAULT_AUTO_HIDE_MS = 3000;

/** The rich tooltip's optional action: pressed while the tooltip shows. */
export interface RichTooltipAction {
  /** The action button's label (text-button style, `md-inverse-primary`). */
  label: string;
  /** Called when the action is pressed; the tooltip hides afterwards. */
  onPress: () => void;
}

export interface RichTooltipProps {
  /** Optional headline line (`text-md-title-sm`, official `title` slot). */
  headline?: string;
  /** The tooltip's body text (required; official `text` slot). */
  text: string;
  /** Optional pressable action (official `action` slot). */
  action?: RichTooltipAction;
  /** `"longpress"` (default) reveals on long press with an auto-hide;
   * `"controlled"` shows while `open` is true and reports `onDismiss`. */
  trigger?: "longpress" | "controlled";
  /** Controlled visibility (read only when `trigger` is `"controlled"`). */
  open?: boolean;
  /** Called on every hide request: Escape, the action press, and (in
   * controlled mode) the caller's own dismissal path. */
  onDismiss?: () => void;
  /** Long-press mode's auto-hide delay in ms. Default 3000 for the plain
   * tooltip; with an action the tooltip is PERSISTENT unless this is set
   * explicitly (the caller's explicit choice to time it) — see the
   * persistence matrix in the header. */
  autoHideMs?: number;
  /** The content the tooltip describes and attaches to. */
  children?: JSX.Element;
  testID?: string;
  /** Extra classes for the wrapper, merged after the component's own. */
  class?: string;
  /** Style passthrough for the wrapper. */
  style?: any;
}

/** A rich tooltip anchored above wrapped content, with an optional
 * headline and a pressable action (see the header for the official
 * counterpart and the approximations). */
export function RichTooltip(props: RichTooltipProps) {
  const visible = signal(false);
  // Controlled mode takes its visibility from the caller's `open`; the
  // internal signal only drives long-press mode.
  const shown = () => (props.trigger === "controlled" ? props.open === true : visible());
  // The pill mounts when shown and STAYS mounted until its fade-out
  // finishes (RichTooltipPill reports back via `onExited`).
  const mounted = signal(false);
  effect(() => {
    if (shown()) mounted.set(true);
  });

  /** Every hide path funnels through here. */
  const dismiss = () => {
    visible.set(false);
    props.onDismiss?.();
  };

  // Persistence: an action with no explicit autoHideMs is the official
  // persistent actionable tooltip — NO timer at all (header matrix). An
  // explicit autoHideMs wins even with an action: the caller chose timing.
  // A CLOSURE, not a body capture: the body runs once (reactivity.md), so
  // `props.action != null && props.autoHideMs == null` here would freeze
  // the policy at creation and dynamic updates would never respond. The
  // reads happen when the closure runs — inside the timer effect (tracked
  // scope) the effect therefore re-runs on action/autoHideMs changes.
  const persistent = () => props.action != null && props.autoHideMs == null;

  // Auto-hide while shown in long-press mode — plain tooltips (default 3 s)
  // and any explicitly timed one; never when persistent or controlled. The
  // effect's cleanup clears the timer on hide and unmount (tooltip.tsx's
  // pattern) — and on RE-RUN, which is what makes mid-show flips behave:
  // all four reads (`trigger`, `visible`, `action`, `autoHideMs` — the
  // last also inside the synchronous `setTimeout` argument) happen while
  // the effect body runs, so e.g. an action arriving mid-show re-runs the
  // effect, the cleanup kills the pending plain timer, and the persistent
  // early-return leaves it dead; losing the action re-runs and starts the
  // 3 s timer; a new autoHideMs restarts it at the new delay. Nothing is
  // read asynchronously (reactivity.md §Common mistakes) — the delay is
  // read before `setTimeout` is called.
  effect(() => {
    if (props.trigger === "controlled" || !visible() || persistent()) return;
    const id = setTimeout(dismiss, props.autoHideMs ?? DEFAULT_AUTO_HIDE_MS);
    cleanup(() => clearTimeout(id));
  });

  // Escape hides while shown — binding scoped to the shown state (effect +
  // cleanup) with when:"always" and dialog.tsx's close path
  // (Keyboard.dismiss() then hide): the default `when` would drop Escape
  // while any input holds the keyboard focus — keymap.rs `edits_text`
  // treats every non-typing key as one it may use (header note §Keyboard).
  effect(() => {
    if (!shown()) return;
    const unbind = keymap.bind(
      "escape",
      () => {
        Keyboard.dismiss();
        dismiss();
      },
      { when: "always" },
    );
    cleanup(unbind);
  });

  return (
    <View
      testID={props.testID}
      class={`relative ${props.class ?? ""}`}
      style={props.style}
      onLongPress={
        props.trigger === "controlled" ? undefined : () => visible.set(true)
      }
      onPress={
        props.trigger === "controlled" ? undefined : () => {
          // Wrapper-tap policy (header matrix): a tap hides the PLAIN
          // tooltip only. An actionable (persistent) tooltip ignores
          // wrapper taps so an accidental anchor press can never dismiss
          // it mid-action-click; Escape and the action are its paths out.
          // Event handlers run untracked (reactivity.md), so the closure
          // reads the CURRENT action/autoHideMs at press time.
          if (visible() && !persistent()) dismiss();
        }
      }
    >
      {props.children}
      <If when={mounted()}>
        <RichTooltipPill
          {...props}
          shown={shown()}
          onHide={dismiss}
          onExited={() => mounted.set(false)}
        />
      </If>
    </View>
  );
}

/** Props of the mounted pill: the rich tooltip's own plus the shown state
 * (a getter — `shown={shown()}` stays reactive), the outer hide path (the
 * action press funnels through it — every hide ends in the same `shown`
 * flip that drives the exit) and the unmount report. */
type RichTooltipPillProps = RichTooltipProps & {
  shown: boolean;
  onHide: () => void;
  onExited: () => void;
};

/** The pill (headline → text → action). Mounted fresh per show
 * (RichTooltip's `<If>` re-creates it), so the `enter` fade — which plays
 * when `createMotion` runs, i.e. when this body runs — animates every
 * appearance. */
function RichTooltipPill(props: RichTooltipPillProps) {
  const pill = createMotion({
    enter: "fadeIn",
    duration: ENTER_TRANSIENT.duration,
    easing: ENTER_TRANSIENT.easing,
  });

  // Exit bookkeeping (dialog.tsx's): `exiting` marks a fade-out in flight
  // (a re-show then replays the fade-in); `seq` invalidates stale fades —
  // only the LATEST may report the unmount.
  let exiting = false;
  const seq = { n: 0 };
  effect(() => {
    if (props.shown) {
      seq.n++;
      if (exiting) {
        exiting = false;
        void pill.play("fadeIn", {
          duration: ENTER_TRANSIENT.duration,
          easing: ENTER_TRANSIENT.easing,
        });
      }
      return;
    }
    exiting = true;
    const s = seq.n;
    void (async () => {
      await pill.play("fadeOut", {
        duration: EXIT_OVERLAY.duration,
        easing: EXIT_OVERLAY.easing,
      });
      // Only the latest fade unmounts, and only while still hidden.
      if (s === seq.n && !props.shown) props.onExited();
    })();
  });

  return (
    <View
      testID={props.testID ? `${props.testID}-tooltip` : undefined}
      // Explicit `w-[280px]`, not the official max-width-320 intrinsic
      // sizing — see "Approximations" in the header: an absolute pill's
      // auto width collapses to the anchor's box, and a definite width
      // is what makes the body wrap at the panel's own content width
      // (280 − 32 padding). `left-0` keeps the anchor at the wrapper's
      // leading edge; no `h-*`/`inset-*` that could stretch the height —
      // the pill must hug its wrapped content. Elevation (mapping table
      // §276, L2 row "rich tooltips"): rest = M3 Level 2 — the dual
      // key+ambient ELEVATION.L2 shadow (./tokens), applied as a style,
      // replacing the old `shadow-md` class.
      class="absolute bottom-full left-0 z-50 mb-1 w-[280px] rounded-md-md bg-md-inverse-surface px-4 pt-3 pb-2"
      style={[{ boxShadow: ELEVATION.L2 }, pill.style]}
    >
          {props.headline != null ? (
            <Text class="text-md-title-sm text-md-inverse-on-surface" style={typeStyle(TYPESCALE.titleSm)}>
              {props.headline}
            </Text>
          ) : null}
          <Text
            class={`text-md-body-sm text-md-inverse-on-surface ${
              props.headline != null ? "mt-1" : ""
            }`}
            style={typeStyle(TYPESCALE.bodySm)}
          >
            {props.text}
          </Text>
          {props.action != null ? (
            <View
              role="button"
              accessibilityLabel={props.action.label}
              testID={props.testID ? `${props.testID}-action` : undefined}
              onPress={() => {
                props.action?.onPress();
                props.onHide();
              }}
              class="mt-1 min-h-9 self-start flex-row items-center justify-center rounded-md-full px-3 hover:bg-md-inverse-primary/8 focus:bg-md-inverse-primary/12 active:bg-md-inverse-primary/12"
              android={{ ripple: { color: rippleColor("md-inverse-primary"), foreground: true } }}
            >
              <Text class="text-md-label-lg text-md-inverse-primary" style={typeStyle(TYPESCALE.labelLg)}>
                {props.action.label}
              </Text>
            </View>
          ) : null}
    </View>
  );
}
