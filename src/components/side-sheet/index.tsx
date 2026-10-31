/**
 * MD3 side sheets for nsh, rebuilt on the token-data architecture (L1
 * component tokens ./side-sheet/tokens.ts + ./tokens.json +
 * sys.json → L2 ./theme.ts → this renderer); button.tsx is the reference
 * layering, navigation-drawer.tsx (R9a) the overlay/scrim/exit-bookkeeping
 * precedent this file follows.
 *
 * ── Where every value comes from (colors in ./side-sheet/tokens.ts,
 *    non-color data in ./tokens.json; sources cited there) ───
 * - One hub set covers both variants (md.comp.sheet.side, 31 rows):
 *   standard dock = surface @ level0, corner none; modal = surface-container-low
 *   @ level1 with 16dp on the sheet's leading/start edge; both are 256dp
 *   wide, capped at 400dp, full height, with a title-large
 *   on-surface-variant headline, 24dp start/end padding (16dp start when
 *   a leading icon is present), 16dp above / 24dp below the bottom action
 *   row, and primary action state rows hosted by the Button component.
 * - The hub set defines NO scrim rows. The modal scrim therefore applies
 *   the repository's androidx ScrimDefaults convention already used by
 *   dialog/bottom-sheet/navigation-drawer: md.sys.color.scrim @ 32%.
 * - The deprecated docked.container.color and surface-tint rows are
 *   transcribed-not-applied (JSON deprecated).
 *
 * ── Variants ─────────────────────────────────────────────────────────────
 * - "standard" (inline dock): gated by `open` (default true), permanently
 *   in flow beside the caller's content. No scrim, no Escape, no slide.
 *   The always-present close icon calls onDismiss so the caller can hide it.
 * - "modal" (overlay dock): a 32% scrim with a sheet docked to the
 *   trailing/end edge (the hub guidelines' "usually on the right side to
 *   avoid interference with any navigational components on the left
 *   edge"), sliding in on the overlay enter timing. Scrim tap, Escape
 *   (a when:"always" keymap binding while open), and the close icon all
 *   walk Keyboard.dismiss() → onDismiss. The panel carries role="alert"
 *   (the repository's dialog role, accessibleLabel = headline) and the
 *   scrim is a labeled dismiss target.
 *
 * ── Anatomy & behavior ───────────────────────────────────────────────────
 * Header: optional leading icon slot (name or element), headline,
 * always-present close IconButton (accessibility.md: "Material requires
 * that a close affordance ... is always present"). Body: caller children
 * in an independent vertical Scroll (guidelines: side sheets scroll
 * vertically, never horizontally). Actions: the hub's optional bottom
 * action buttons, rendered as text Buttons with their own ink, hover,
 * focus and disabled semantics, left-aligned with the measurements'
 * top/bottom padding. The close action is the LAST header slot so the
 * focus order starts at the headline/close area (accessibility.md's
 * headline → close → cancel → save diagram).
 *
 * ── Approximations / evidence boundaries ─────────────────────────────────
 * - RTL mirroring is a framework gap (no direction signal reaches a
 *   component — navigation-drawer precedent); the dock assumes LTR.
 * - The hub publishes no focus-indicator thickness/offset values, so
 *   keyboard focus rides the Button/IconButton focus styles (JSON
 *   androidxDelta.focusIndicator).
 * - Geometry (width, paddings, corner radii) is token data asserted by
 *   the focused suite through the resolver and span probes; real bounds
 *   are not readable headlessly (CONVENTIONS engine ruling 3).
 *
 * Reactivity: the component body runs once per mount. `open`, `variant`,
 * the headline/actions and every component-token/system-role read live in
 * JSX expressions or the accessors they call, so live state and theme
 * switches re-resolve.
 */

import type { JSX } from "nsh";
import { cleanup, createMotion, effect, keymap, signal, Keyboard, Scroll, Text, View } from "nsh";

import { Button, IconButton } from "../button";
import { useCompTokens } from "../../foundation/component-tokens";
import type { AnimatedColor } from "../../foundation/component-tokens";
import { Icon, type IconName } from "../../foundation/icon";
import { createSpringFade, ENTER_OVERLAY, EXIT_OVERLAY } from "../../foundation/motion";
import { SIDE_SHEET_TOKENS, type SideSheetTokenTree } from "./tokens";
import {
  type CornerToken,
  type ElevationLevel,
  type TypeRole,
  cornerRadius,
  elevationStyle,
  typeStyle,
} from "../../foundation/theme";
import data from "./tokens.json";

import type { SideSheetTokenContract } from "./tokens";

export * from "./tokens";

/** An icon slot: a name from ./icon (sized + colored by the sheet) or a
 * caller-built element (escape hatch, owns its size and color). */
export type SideSheetIcon = IconName | JSX.Element;

/** A bottom action button, rendered as a text button. */
export interface SideSheetAction {
  label: string;
  onPress: () => void;
  /** Ignores presses and applies the Button disabled tokens. */
  disabled?: boolean;
}

export type SideSheetVariant = "standard" | "modal";

export interface SideSheetProps {
  /** Whether the sheet shows (standard: gates the inline dock, default
   * true; modal: gates the overlay). */
  open?: boolean;
  /** "standard" (inline dock) or "modal" (scrim overlay + slide-in). */
  variant: SideSheetVariant;
  /** Called by the scrim tap, Escape, or the always-present close icon. */
  onDismiss?: () => void;
  /** The hub headline row (title-large, on-surface-variant). */
  headline?: string;
  /** Optional leading icon in the header (a name or element). */
  leadingIcon?: SideSheetIcon;
  /** Optional bottom action buttons (left-aligned, text buttons). */
  actions?: SideSheetAction[];
  /** Requested width in points (default 256, capped at 400 per the hub). */
  width?: number;
  /** Sheet body; place your own Scroll inside for long content if needed
   * (a Scroll is already provided). */
  children?: JSX.Element;
  /** Test id; the modal scrim gets `<testID>-scrim`, the close button
   * `<testID>-close`, actions `<testID>-action-<index>`. */
  testID?: string;
  /** Measurement hook: reports the header content row's frame after each
   * layout that changes it. The row begins at the header's reactive start
   * padding (24dp, or 16dp while a leading icon is present), so headless
   * tests can observe the icon-insert/remove padding shift (no bounds reads
   * exist in nsh/test — CONVENTIONS engine ruling 3). */
  onHeaderLayout?: (frame: {
    origin: { x: number; y: number };
    size: { width: number; height: number };
  }) => void;
  /** Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles). */
  class?: string;
  /** Extra style, merged over the component's own (wins). */
  style?: any;
}

/** Typed view over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests). */
interface SideSheetData {
  container: {
    width: number;
    maxWidth: number;
    standardElevation: ElevationLevel;
    modalElevation: ElevationLevel;
    standardShape: CornerToken;
    modalShape: CornerToken;
  };
  headline: { typeRole: TypeRole; spaceBelow: number };
  icon: { size: number };
  padding: {
    horizontal: number;
    horizontalWithIconStart: number;
    betweenTopElements: number;
    actionsTop: number;
    actionsBottom: number;
  };
  action: { typeRole: TypeRole; gap: number };
  divider: { height: number };
}

const D = data as unknown as SideSheetData;

/** The resolved colors of the side sheet, read from the component token
 * tree (md.comp.side-sheet.*). Exported because the headless tests can only
 * read TEXT spans (spanStyle) — the dock and the scrim draw on Views — so
 * fixtures bind probe Texts to this same resolver; the CDP probe is the
 * visual cross-check (docs/tokens.md verification status). `tokens` is the
 * tree the component bound in its body (never a hidden context read): pure
 * data, so call it inside JSX/computed when it must be reactive. */
export function sideSheetColors(
  variant: SideSheetVariant,
  tokens: SideSheetTokenTree,
): {
  /** ANIMATED: the dock View's `backgroundColor` is the only consumer. */
  container: AnimatedColor;
  /** ANIMATED: the headline Text's `color`. */
  headline: AnimatedColor;
  /** STATIC: the Icon's Canvas color (leading slot + close glyph). */
  icon: string;
  /** STATIC: no applied consumer (the actions' ink is the Button's own). */
  action: string;
  /** The modal scrim (a withAlpha derivation) or null on standard. */
  scrim: string | null;
} {
  return {
    container:
      variant === "modal" ? tokens.container.modal() : tokens.container.standard(),
    headline: tokens.headline(),
    icon: tokens.icon(),
    action: tokens.action(),
    scrim: variant === "modal" ? tokens.container.scrim() : null,
  };
}

/** The applied width: the requested/default 256, capped at the hub's
 * 400dp max. Pure data, safe inside JSX. */
export function sideSheetWidth(requested?: number): number {
  return Math.min(requested ?? D.container.width, D.container.maxWidth);
}

/** Renders an icon slot per the icon contract (name → sized + colored
 * Icon; element → untouched). */
function renderIconSlot(spec: SideSheetIcon, size: number, color: string): JSX.Element {
  return typeof spec === "string" ? <Icon name={spec as IconName} size={size} color={color} /> : spec;
}

/** The physical leading-corner rounding of the trailing-edge modal dock
 * (hub: corner.large.start = 16dp on the sheet's start edge). Per-corner
 * radii per CONVENTIONS engine ruling 4; LTR assumed (JSON behavior.rtl). */
function leadingShape(): { borderTopLeftRadius: number; borderBottomLeftRadius: number } {
  const r = cornerRadius(D.container.modalShape, D.container.width);
  return { borderTopLeftRadius: r, borderBottomLeftRadius: r };
}

/** The width-stable dock shell shared by both variants. `modal` selects
 * the modal container rows + leading-corner shape. */
function SideSheetDock(props: SideSheetProps & { modal: boolean; children?: JSX.Element }) {
  const tokens = useCompTokens<SideSheetTokenContract>(SIDE_SHEET_TOKENS, "side-sheet");
  return (
    <View
      role={props.modal ? "alert" : "none"}
      accessibilityLabel={props.modal ? (props.headline ?? "Side sheet") : undefined}
      testID={props.testID}
      class={props.class}
      style={[
        {
          width: sideSheetWidth(props.width),
          height: "100%",
          alignSelf: "stretch",
          flexDirection: "column",
          backgroundColor: props.modal
            ? tokens.container.modal()
            : tokens.container.standard(),
          ...elevationStyle(
            props.modal ? D.container.modalElevation : D.container.standardElevation,
          ),
          ...(props.modal
            ? leadingShape()
            : { borderRadius: cornerRadius(D.container.standardShape, D.container.width) }),
          overflow: "hidden",
        },
        props.style,
      ]}
    >
      {props.children}
    </View>
  );
}

/** The header + scrollable body + bottom actions shared by both variants. */
function SideSheetContent(props: SideSheetProps) {
  const tokens = useCompTokens<SideSheetTokenContract>(SIDE_SHEET_TOKENS, "side-sheet");
  return (
    <>
      {/* The header must read props.leadingIcon INSIDE JSX: a body-level
          `const hasIcon = ...` freezes on the first render (component
          bodies run once), so a live undefined→icon→undefined toggle would
          neither add/remove the slot nor re-resolve the 16/24 start pad. */}
      <View
        style={{
          paddingLeft:
            props.leadingIcon != null
              ? D.padding.horizontalWithIconStart
              : D.padding.horizontal,
          paddingRight: 8,
          paddingTop: 8,
        }}
      >
        <View
          onLayout={props.onHeaderLayout}
          style={{
            alignSelf: "stretch",
            flexDirection: "row",
            alignItems: "center",
            columnGap: 8,
          }}
        >
          {props.leadingIcon != null ? (
            <View
              testID={props.testID ? `${props.testID}-icon` : undefined}
              style={{ width: D.icon.size, height: D.icon.size, alignItems: "center", justifyContent: "center" }}
            >
              {renderIconSlot(props.leadingIcon, D.icon.size, tokens.icon())}
            </View>
          ) : null}
          {props.headline != null ? (
            <View
              testID={props.testID ? `${props.testID}-headline` : undefined}
              style={{ flex: 1, minWidth: 0, paddingBottom: D.headline.spaceBelow }}
            >
              <Text
                numberOfLines={1}
                style={[typeStyle(D.headline.typeRole), { color: tokens.headline() }]}
              >
                {props.headline}
              </Text>
            </View>
          ) : (
            <View style={{ flex: 1 }} />
          )}
          {/* accessibility.md: a close affordance is ALWAYS present. */}
          <IconButton
            variant="standard"
            size="sm"
            icon={<Icon name="close" size={24} color={tokens.icon()} />}
            accessibilityLabel="Close side sheet"
            onPress={() => {
              Keyboard.dismiss();
              props.onDismiss?.();
            }}
            testID={props.testID ? `${props.testID}-close` : undefined}
          />
        </View>
      </View>
      <Scroll style={{ flex: 1 }}>
        <View
          style={{
            paddingLeft: D.padding.horizontal,
            paddingRight: D.padding.horizontal,
            paddingTop: D.padding.betweenTopElements,
            paddingBottom: D.padding.betweenTopElements,
          }}
        >
          {props.children}
        </View>
      </Scroll>
      {props.actions && props.actions.length > 0 ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            columnGap: D.action.gap,
            paddingLeft: D.padding.horizontal,
            paddingRight: D.padding.horizontal,
            paddingTop: D.padding.actionsTop,
            paddingBottom: D.padding.actionsBottom,
          }}
        >
          {props.actions.map((action, i) => (
            <Button
              variant="text"
              size="sm"
              label={action.label}
              disabled={action.disabled}
              onPress={action.onPress}
              testID={props.testID ? `${props.testID}-action-${i}` : undefined}
            />
          ))}
        </View>
      ) : null}
    </>
  );
}

/** The modal overlay: 32% scrim + the sheet docked to the trailing edge,
 * mounted fresh per open so the entrance replays. Mirrors the drawer's
 * exit bookkeeping (seq-guarded unmount; a re-open mid-exit replays). */
function SideSheetOverlay(props: SideSheetProps & { onExited: () => void }) {
  const tokens = useCompTokens<SideSheetTokenContract>(SIDE_SHEET_TOKENS, "side-sheet");
  const open = () => props.open ?? true;
  // Accessor, not a frozen value: the exit and re-open read the current
  // requested width. The INITIAL entrance distance is necessarily the width
  // mounted with (panelEnter below); a width change mid-open re-lays the
  // dock through SideSheetDock's JSX read and future exits use the new width.
  const w = () => sideSheetWidth(props.width);
  const scrim = createSpringFade("defaultEffects");
  const panel = createMotion({ enter: panelEnter(w()) });

  // Escape: same path as the scrim tap. when:"always" keeps it alive while
  // a focused input holds the keyboard (dialog/drawer precedent).
  effect(() => {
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

  // Exit bookkeeping (dialog/drawer precedent): `exiting` marks an exit in
  // flight (a re-open replays the entrance); `seq` invalidates stale exits
  // so only the LATEST exit may report the unmount.
  let exiting = false;
  const seq = { n: 0 };
  effect(() => {
    if (open()) {
      seq.n++;
      scrim.fadeIn();
      if (exiting) {
        exiting = false;
        void panel.play(panelEnter(w()));
      }
      return;
    }
    exiting = true;
    const s = seq.n;
    void (async () => {
      const from = await panel.translateX.getValue();
      await Promise.all([panel.play(panelExit(w(), from)), scrim.fadeOut()]);
      if (s === seq.n && !open()) props.onExited();
    })();
  });

  return (
    <>
      <View
        role="button"
        accessibilityLabel="Dismiss side sheet"
        testID={props.testID ? `${props.testID}-scrim` : undefined}
        style={[
          {
            position: "absolute",
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
            zIndex: 50,
            backgroundColor: tokens.container.scrim(),
          },
          scrim.style,
        ]}
        onPress={() => {
          Keyboard.dismiss();
          props.onDismiss?.();
        }}
      />
      <View
        style={[
          {
            position: "absolute",
            right: 0,
            top: 0,
            bottom: 0,
            zIndex: 50,
          },
          panel.style,
        ]}
      >
        <SideSheetDock {...props} modal>
          <SideSheetContent {...props} />
        </SideSheetDock>
      </View>
    </>
  );
}

/** Off-screen park for the modal sheet: its full width past the trailing
 * edge (the sheet slides in from the right). */
const offscreen = (width: number) => width;

const panelEnter = (width: number): import("nsh").MotionSpec => ({
  duration: ENTER_OVERLAY.duration,
  easing: ENTER_OVERLAY.easing,
  keyframes: { translateX: [offscreen(width), 0] },
});

const panelExit = (width: number, from = 0): import("nsh").MotionSpec => ({
  duration: EXIT_OVERLAY.duration,
  easing: EXIT_OVERLAY.easing,
  keyframes: { translateX: [from, offscreen(width)] },
});

/**
 * Side sheets: standard inline dock or modal scrim overlay.
 *
 * Reactivity + press feedback follow the drawer/button precedents: colors
 * resolve inside JSX, action presses are the Button's own machinery.
 */
export function SideSheet(props: SideSheetProps) {
  const variant = () => props.variant;
  const open = () => props.open ?? true;
  const modal = () => variant() === "modal";

  // The modal overlay mounts on open and STAYS mounted through its exit
  // (the overlay reports via onExited).
  const mounted = signal(false);
  effect(() => {
    if (modal() && open()) mounted.set(true);
  });

  return (
    <>
      <If when={!modal() && open()}>
        <SideSheetDock {...props} modal={false}>
          <SideSheetContent {...props} />
        </SideSheetDock>
      </If>
      <If when={modal()}>
        <If when={mounted()}>
          <SideSheetOverlay {...props} onExited={() => mounted.set(false)} />
        </If>
      </If>
    </>
  );
}
