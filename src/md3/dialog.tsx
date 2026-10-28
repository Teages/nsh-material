/**
 * MD3 dialog for nsh, rebuilt on the token-data architecture (L1
 * ./tokens/dialog.json + sys.json → L2 ./theme.ts → this renderer;
 * ./button.tsx is the reference layering, navigation-drawer.tsx (R9a) the
 * overlay/scrim/exit-bookkeeping precedent). Sources: the hub
 * docs/components/dialogs/* (token set md.comp.dialog — basic dialogs —
 * applied; md.comp.full-screen-dialog transcribed-not-applied in the
 * JSON) + androidx AlertDialog.kt / tokens/DialogTokens.kt (v0_210) /
 * Scrim.kt. Every value's source is cited in the JSON; the notes below
 * carry only the renderer's own decisions.
 *
 * ── Anatomy (hub specs + measurements) ─────────────────────────────────
 * A centered card (surface-container-high, extra-large 28 corners, level-3
 * elevation shadow, 24dp padding, 280dp min / 560dp max width) over a
 * 32%-scrim overlay, holding: optional icon (24dp, secondary, centered —
 * a NAME renders at the token size/color, an element escapes), optional
 * headline (headline-small on-surface — CENTER-aligned when an icon is
 * present, start-aligned otherwise), the supporting text (body-medium
 * on-surface-variant), the legacy `form` slot (block content between the
 * body and the actions — the M3 text-field dialog pattern) and the action
 * row: up to two TEXT buttons (label-large primary — hosted as Button
 * variant "text" size "sm", so the ink/state-layer machinery is the
 * button's own), the confirm action rightmost (closest to the trailing
 * edge), the dismiss action to its left. An optional divider (1dp
 * outline-variant per the deprecated rows' md.comp.divider redirect) may
 * sit above the actions (`divider` prop).
 *
 * ── Interaction & dismissal ────────────────────────────────────────────
 * The dialog's own surfaces draw NO ripple (the hub set defines state
 * layers for the actions only, which the text Buttons carry): the scrim
 * is a plain dismiss tapper (androidx Scrim.kt dismisses through
 * detectTapGestures — no indication) and the card is a non-interactive
 * container that swallows presses so they never reach the scrim. The
 * scrim tap and Escape (a when:"always" keymap binding while open — the
 * default drops Escape while a focused input holds the keyboard; nsh runs
 * only the newest binding per Escape, so nested dialogs close topmost
 * first) both walk onDismiss after Keyboard.dismiss(); action presses
 * call the action's handler — the caller closes by flipping `open`.
 * DialogAction.disabled disables a confirming action (hub guidelines:
 * confirmations may disable until a choice is made; dismissive never).
 *
 * ── Motion ─────────────────────────────────────────────────────────────
 * While `open` the overlay stays mounted; a close fades the scrim and
 * scales/fades the card out on the ./motion overlay pairings (enter:
 * emphasized decelerate 400ms, exit: emphasized accelerate 200ms) and
 * unmounts only when both finish. The surface lives in DialogOverlay,
 * mounted fresh per open, so the entrances replay on every open; the
 * exit bookkeeping (exiting flag + seq counter) lets a re-open interrupt
 * an exit and lets only the LATEST exit unmount. Neither source tokenizes
 * dialog motion — the 0.8→1 enter / 1→0.9 exit scale factors are the
 * legacy build's documented approximations of the M3 dialog scale-in.
 *
 * The body (`children`) renders inside a body-medium `<Text>`, so strings
 * and `<Text>` spans both pick the supporting-text style; deeper views in
 * `children` are not supported (block content goes in `form`, rendered as
 * a plain view — a view inside text lays out inline on the text baseline).
 *
 * Compatibility: the public API is a backward-compatible superset of the
 * pre-rebuild one (open/onDismiss/icon/headline/children/form/confirm/
 * dismiss/testID/class/style — fixture.tsx, components.test.tsx,
 * visual-check.tsx and the overlays showcase keep compiling; the
 * `<testID>`/-scrim/-confirm/-dismiss ids are unchanged). Additions:
 * `divider?: boolean`, `DialogAction.disabled?`, icon-name slots,
 * headline optional (the hub marks it optional), `-icon`/`-headline`/
 * `-divider` testIDs, and the spec-forced visual changes recorded in the
 * JSON's legacyDelta (headline centers under an icon; 280–560 content
 * width). Reactivity: component bodies run once per mount — every
 * reactive read (role(), signals) lives inside a JSX expression or the
 * accessor it calls.
 */

import type { JSX } from "nsh";
import { cleanup, createMotion, effect, keymap, signal, Keyboard, Text, View } from "nsh";

import { Icon, type IconName } from "./icon";
import { Button } from "./button";
import { ENTER_OVERLAY, EXIT_OVERLAY } from "./motion";
import {
  type CornerToken,
  type ElevationLevel,
  type RoleName,
  type TypeRole,
  cornerRadius,
  elevationStyle,
  role,
  typeStyle,
  withAlpha,
} from "./theme";
import data from "./tokens/dialog.json";

/** An icon slot: a name from ./icon (rendered by the dialog at the 24dp
 * token size in the secondary token color — the spec-true path) or a
 * caller-built element (caller owns its size and color). */
export type DialogIcon = IconName | JSX.Element;

/** A dialog action button, rendered as a text button. */
export interface DialogAction {
  /** The action's label. */
  label: string;
  /** Called when the action is pressed (close the dialog yourself). */
  onPress: () => void;
  /** Ignores presses (hub guidelines: confirming actions may disable
   * until a choice is made — dismissive actions are never disabled). */
  disabled?: boolean;
}

export interface DialogProps {
  /** Whether the dialog shows. */
  open: boolean;
  /** Called when the scrim is tapped or Escape pressed (both dismiss the
   * keyboard first). */
  onDismiss?: () => void;
  /** Leading icon above the headline (centered): an icon NAME (24dp in
   * the secondary token color) or an element. */
  icon?: DialogIcon;
  /** The dialog's title (headline-small; the hub marks it optional — it
   * also labels the dialog for assistive technology). */
  headline?: string;
  /** Body content, rendered inside the supporting-text-styled `<Text>`. */
  children?: JSX.Element;
  /** Block content between the body text and the actions — a form: text
   * fields, switches and the like (the M3 text-field dialog pattern).
   * Rendered as a plain view, NOT inside the body `<Text>` (a view in
   * text lays out inline on the text baseline). */
  form?: JSX.Element;
  /** The hub anatomy's optional divider above the actions (1dp,
   * outline-variant per the deprecated rows' md.comp.divider redirect).
   * Rendered only when actions exist. */
  divider?: boolean;
  /** The primary action (rightmost — closest to the trailing edge). */
  confirm?: DialogAction;
  /** The cancel action, left of `confirm`. */
  dismiss?: DialogAction;
  testID?: string;
  /** Extra classes for the card, merged after the component's own. */
  class?: string;
  /** Style passthrough for the card. */
  style?: any;
}

/** Typed view over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests). */
interface DialogData {
  container: {
    color: RoleName;
    elevation: ElevationLevel;
    shape: CornerToken;
    minWidth: number;
    maxWidth: number;
    padding: number;
    sideInset: number;
  };
  headline: {
    color: RoleName;
    typeRole: TypeRole;
    spaceBelow: number;
    alignWithIcon: "center" | "start";
    alignWithoutIcon: "center" | "start";
  };
  icon: { size: number; color: RoleName; spaceBelow: number };
  supportingText: { color: RoleName; typeRole: TypeRole; spaceBelow: number };
  action: { color: RoleName; typeRole: TypeRole; spaceBetween: number; extraSpaceAbove: number };
  divider: { height: number; color: RoleName };
  scrim: { color: RoleName; opacity: number };
}

const D = data as unknown as DialogData;

/** The resolved colors + scrim composite of the dialog, through the theme
 * roles. Exported because the headless tests can only read TEXT spans
 * (spanStyle) — the card and the scrim draw on Views — so the fixture
 * binds probe Texts to this same resolver; the CDP probe is the visual
 * cross-check (docs/tokens.md verification status). Pure data resolution:
 * call it inside JSX/computed when it must be reactive. */
export function dialogColors(): {
  container: string;
  scrim: string;
  icon: string;
  headline: string;
  supporting: string;
  action: string;
} {
  return {
    container: role(D.container.color),
    scrim: withAlpha(role(D.scrim.color), D.scrim.opacity),
    icon: role(D.icon.color),
    headline: role(D.headline.color),
    supporting: role(D.supportingText.color),
    action: role(D.action.color),
  };
}

/** "start" alignment → the engine's flex-start (the JSON quotes the hub's
 * measurement vocabulary: 'Center-aligned' / 'Start-aligned'). */
function toAlign(a: "center" | "start"): "center" | "flex-start" {
  return a === "center" ? "center" : "flex-start";
}

/** Renders an icon slot per the icon contract (name → sized + colored Icon;
 * element → untouched). */
function renderIconSlot(spec: DialogIcon): JSX.Element {
  return typeof spec === "string" ? (
    <Icon name={spec as IconName} size={D.icon.size} color={role(D.icon.color)} />
  ) : (
    spec
  );
}

/** The card's enter: fades in while growing from 80% (the M3 dialog
 * scale-in — ./tokens/dialog.json motion.scaleNote: an approximation, no
 * numeric spec in either source), with the enter pairing's timing. */
const CARD_ENTER: import("nsh").MotionSpec = {
  duration: ENTER_OVERLAY.duration,
  easing: ENTER_OVERLAY.easing,
  keyframes: { opacity: [0, 1], scale: [0.8, 1] },
};

/** The card's exit: the mirror image — shrinks to 90% while fading out
 * (the exit never returns to the enter scale's 80%), with the exit
 * pairing's timing. */
const CARD_EXIT: import("nsh").MotionSpec = {
  duration: EXIT_OVERLAY.duration,
  easing: EXIT_OVERLAY.easing,
  keyframes: { opacity: [1, 0], scale: [1, 0.9] },
};

export function Dialog(props: DialogProps) {
  // The overlay mounts when opened and STAYS mounted until its surface's
  // exit animation finishes (DialogOverlay reports back via `onExited`):
  // the unmount decision lives with the motions, so a close always
  // animates out.
  const mounted = signal(false);
  effect(() => {
    if (props.open) mounted.set(true);
  });

  // Escape closes while open — the same path as the scrim tap. The binding
  // is scoped to `open` (effect + cleanup unbind on close and on unmount).
  // when:"always": the DEFAULT would drop Escape while a form field in the
  // dialog holds the keyboard focus — keymap.rs `edits_text` treats every
  // non-typing key, Escape included, as one the focused input may use, and
  // Escape-while-typing is exactly when the dialog must close. Nested
  // dialogs stack bindings; nsh runs only the newest per Escape (the
  // fixture.tsx nested-dialogs precedent), so the topmost closes first.
  effect(() => {
    if (!props.open) return;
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

  return (
    <If when={mounted()}>
      <DialogOverlay {...props} onExited={() => mounted.set(false)} />
    </If>
  );
}

/** Props of the mounted dialog surface: the dialog's own plus the
 * unmount report. `{...props}` keeps every prop a getter, so the surface
 * follows `open` reactively (jsx-and-components.md §Spreading props). */
type DialogOverlayProps = DialogProps & { onExited: () => void };

/** The dialog surface: scrim + card, each with its own motion. Mounted
 * fresh per open (Dialog's `<If>` re-creates it), so the `enter` motions
 * — which play when `createMotion` runs, i.e. when this body runs —
 * animate every opening. */
function DialogOverlay(props: DialogOverlayProps) {
  // Scrim: fade in/out at the overlay pairings' timing.
  const scrim = createMotion({
    enter: "fadeIn",
    duration: ENTER_OVERLAY.duration,
    easing: ENTER_OVERLAY.easing,
  });
  const card = createMotion({ enter: CARD_ENTER });

  // Exit bookkeeping: `exiting` marks an exit in flight (a re-open then
  // replays the entrances, interrupting it); `seq` invalidates stale exits —
  // only the LATEST exit may report the unmount, so a late-resolving
  // interrupted exit (superseded by a re-open → close) can never unmount a
  // newly-playing one.
  let exiting = false;
  const seq = { n: 0 };
  effect(() => {
    if (props.open) {
      seq.n++;
      if (exiting) {
        exiting = false;
        void scrim.play("fadeIn", {
          duration: ENTER_OVERLAY.duration,
          easing: ENTER_OVERLAY.easing,
        });
        void card.play(CARD_ENTER);
      }
      return;
    }
    exiting = true;
    const s = seq.n;
    void (async () => {
      await Promise.all([
        scrim.play("fadeOut", {
          duration: EXIT_OVERLAY.duration,
          easing: EXIT_OVERLAY.easing,
        }),
        card.play(CARD_EXIT),
      ]);
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open) props.onExited();
    })();
  });

  // The action row rides 16dp under the body/form and adds the derived 8dp
  // (24 = 16+8, the body→actions measurement) only when a body or form sits
  // directly above it — without the divider (JSON action.extraSpaceAbove).
  // The condition reads INSIDE the JSX expression, so a content change on
  // the mounted overlay re-derives it (reactivity rule).

  return (
    <View
      /* The scrim: md.sys.color.scrim @ 32% — androidx ScrimDefaults
         (ScrimTokens.ContainerOpacity = 0.32f); the md.comp.dialog set
         defines no scrim rows (JSON scrim). */
      testID={props.testID ? `${props.testID}-scrim` : undefined}
      accessibilityLabel={props.headline}
      role="alert"
      style={[
        {
          position: "absolute",
          left: 0,
          top: 0,
          right: 0,
          bottom: 0,
          zIndex: 50,
          justifyContent: "center",
          // sideInset: an engineering constant keeping a content-wide
          // (up to 560dp) card off a narrow screen's edges (JSON
          // container.sideInsetSource).
          paddingLeft: D.container.sideInset,
          paddingRight: D.container.sideInset,
          backgroundColor: withAlpha(role(D.scrim.color), D.scrim.opacity),
        },
        scrim.style,
      ]}
      onPress={() => {
        Keyboard.dismiss();
        props.onDismiss?.();
      }}
    >
      <View
        testID={props.testID}
        onPress={() => {}}
        focusable={false}
        class={props.class}
        style={[
          {
            alignSelf: "center",
            minWidth: D.container.minWidth,
            maxWidth: D.container.maxWidth,
            flexDirection: "column",
            paddingTop: D.container.padding,
            paddingLeft: D.container.padding,
            paddingRight: D.container.padding,
            paddingBottom: D.container.padding,
            borderRadius: cornerRadius(D.container.shape, D.container.minWidth),
            backgroundColor: role(D.container.color),
            ...elevationStyle(D.container.elevation),
            rowGap: 16,
          },
          card.style,
          props.style,
        ]}
      >
        {props.icon != null ? (
          <View
            testID={props.testID ? `${props.testID}-icon` : undefined}
            style={{
              alignSelf: "center",
              paddingBottom: D.icon.spaceBelow,
            }}
          >
            {renderIconSlot(props.icon)}
          </View>
        ) : null}
        {props.headline != null ? (
          <View
            testID={props.testID ? `${props.testID}-headline` : undefined}
            style={{
              alignSelf: toAlign(
                props.icon != null ? D.headline.alignWithIcon : D.headline.alignWithoutIcon,
              ),
              paddingBottom: D.headline.spaceBelow,
            }}
          >
            <Text
              style={[typeStyle(D.headline.typeRole), { color: role(D.headline.color) }]}
            >
              {props.headline}
            </Text>
          </View>
        ) : null}
        {props.children != null ? (
          <View style={{ alignSelf: "stretch", paddingBottom: D.supportingText.spaceBelow }}>
            <Text
              style={[
                typeStyle(D.supportingText.typeRole),
                { color: role(D.supportingText.color) },
              ]}
            >
              {props.children}
            </Text>
          </View>
        ) : null}
        {props.form != null ? (
          <View style={{ alignSelf: "stretch", paddingBottom: D.supportingText.spaceBelow }}>
            {props.form}
          </View>
        ) : null}
        {props.divider && (props.dismiss != null || props.confirm != null) ? (
          <View
            testID={props.testID ? `${props.testID}-divider` : undefined}
            style={{
              height: D.divider.height,
              alignSelf: "stretch",
              backgroundColor: role(D.divider.color),
            }}
          />
        ) : null}
        {props.dismiss != null || props.confirm != null ? (
          <View
            style={{
              flexDirection: "row",
              justifyContent: "flex-end",
              columnGap: D.action.spaceBetween,
              paddingTop:
                !props.divider && (props.children != null || props.form != null)
                  ? D.action.extraSpaceAbove
                  : 0,
            }}
          >
            {props.dismiss != null ? (
              <Button
                variant="text"
                size="sm"
                label={props.dismiss.label}
                disabled={props.dismiss.disabled}
                onPress={() => {
                  Keyboard.dismiss();
                  props.dismiss?.onPress();
                }}
                testID={props.testID ? `${props.testID}-dismiss` : undefined}
              />
            ) : null}
            {props.confirm != null ? (
              <Button
                variant="text"
                size="sm"
                label={props.confirm.label}
                disabled={props.confirm.disabled}
                onPress={() => {
                  Keyboard.dismiss();
                  props.confirm?.onPress();
                }}
                testID={props.testID ? `${props.testID}-confirm` : undefined}
              />
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}
