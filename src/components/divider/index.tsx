/**
 * MD3 Divider for nsh, rebuilt on the token-data architecture (L1
 * ./tokens.json's divider rows + sys.json → L2 ./theme.ts → this
 * renderer; ./button.tsx is the reference implementation this follows).
 * The divider's COLOR is the component token ./divider-tokens
 * (md.comp.divider.color = md.sys.color.outline-variant); thickness and
 * inset geometry stay in ./tokens.json.
 *
 * ── Where every value comes from ───────────────────────────────────────
 * md.comp.divider is exactly TWO tokens — thickness 1dp and
 * md.sys.color.outline-variant (androidx DividerTokens v0_117 agrees:
 * Thickness = 1.dp, Color = OutlineVariant). androidx draws the rule as
 * a Canvas stroke and supports Dp.Hairline (1 physical pixel); nsh has
 * no hairline unit, so the 1dp renders as 1 logical point (recorded
 * deviation, geometry.dividerThickness).
 *
 * ── Inset semantics (hub measurements table) ──────────────────────────
 * The hub gives the M3 inset geometry: full-width 100%; "inset" left
 * margin 16dp / right 0; "middle-inset" 16/16; the 8dp page margins and
 * the 4dp supporting-text gap are parent-layout guidance (recorded
 * under notExposed.dividerPageMargins). The API's inset union maps:
 * "start" = hub inset (16/0), "both" = hub middle-inset (16/16), "end" =
 * the mirror (0/16 — no explicit hub row). The pre-rebuild 72pt indent
 * was the M2-era alignment value — superseded by the hub's 16dp
 * (card.json divider.inset.legacyDelta); API compatibility does not
 * lock wrong visuals.
 *
 * ── Orientation (hub overview/guidelines + androidx Divider.kt) ───────
 * The hub's token set is orientation-free — the same two tokens draw
 * both rules — but the overview's configuration list is "Ability to have
 * vertical dividers" and the guidelines carry a Vertical divider
 * section; androidx splits the API into HorizontalDivider/VerticalDivider
 * and the vertical variant is `fillMaxHeight().width(thickness)` on the
 * SAME DividerTokens. nsh maps that onto one `orientation` prop:
 * vertical = fixed 1pt width + alignSelf "stretch" (nsh's spelling of
 * fillMaxHeight — a row parent's cross size; Compose needs bounded
 * height constraints the same way, so in a height-definite column the
 * caller gives the rule its height), and the inset union stays
 * horizontal-rule geometry (the hub margins are left/right; androidx's
 * VerticalDivider has no inset parameter) — ignored while vertical. No
 * hairline unit exists in nsh, so the vertical rule is 1 logical point
 * like the horizontal one (same recorded deviation,
 * geometry.dividerThickness). card.json records the exposure
 * (apiMapping.divider.orientation; the notExposed.dividerVertical row
 * is retired 2026-10-30) — this prop is the exposure.
 *
 * Reactivity note: the color read sits inside the JSX style expression,
 * so theme and appearance switches re-resolve (component bodies run
 * once per mount).
 */

import type { ViewStyle } from "nsh";
import { View } from "nsh";

import { useCompTokens } from "../../foundation/component-tokens";
import type { AnimatedColor } from "../../foundation/component-tokens";
import { DIVIDER_TOKENS, type DividerTokenTree } from "./tokens";
import data from "./tokens.json";

import type { DividerTokenContract } from "./tokens";

export * from "./tokens";

export type DividerInset = "none" | "start" | "end" | "both";

export type DividerOrientation = "horizontal" | "vertical";

export type DividerProps = {
  /** Which sides inset the rule (default "none", full width): "start" =
   * the hub's inset (16 left / 0 right), "both" = hub middle-inset
   * (16/16), "end" = the mirror (0/16). Horizontal-rule geometry —
   * ignored while `orientation` is "vertical" (androidx's
   * VerticalDivider has no inset parameter; the hub margins are
   * left/right). */
  inset?: DividerInset;
  /** "horizontal" (default — the full rule set above) or "vertical":
   * the same two tokens drawn as a fixed-width rule that stretches with
   * the parent row (androidx VerticalDivider; hub overview "Ability to
   * have vertical dividers"). */
  orientation?: DividerOrientation;
  /** Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles). */
  class?: string;
  /** Extra style, merged over the component's own (wins). */
  style?: any;
  testID?: string;
};

/** Typed view over the non-color JSON divider rows (the color lives in
 * ./divider-tokens). */
interface DividerData {
  thickness: number;
  inset: { start: number; middle: number };
}

const DIVIDER = data.divider as unknown as DividerData;

/** The divider's rule color, read from the component token tree
 * (md.comp.divider.color). Exported because headless tests can only read
 * TEXT spans (the rule is a View; the fixture binds probe Texts to this
 * resolver, verifying the RESOLVER + data, not the rendered visuals). Pure
 * data resolution: call it inside JSX when it must be reactive (the token
 * read is tracked). */
export function dividerColors(tokens: DividerTokenTree): {
  color: AnimatedColor;
  thickness: number;
} {
  return { color: tokens.color(), thickness: DIVIDER.thickness };
}

/** The inset margins for an inset mode, straight from the hub
 * measurements: "start" = (16, 0), "end" = (0, 16) mirror, "both" =
 * (16, 16) middle-inset, otherwise (0, 0). Pure data (no theme reads) —
 * safe to call from tests. */
export function dividerInsetMargins(inset: DividerInset | undefined): {
  marginLeft: number;
  marginRight: number;
} {
  switch (inset) {
    case "start":
      return { marginLeft: DIVIDER.inset.start, marginRight: 0 };
    case "end":
      return { marginLeft: 0, marginRight: DIVIDER.inset.start };
    case "both":
      return { marginLeft: DIVIDER.inset.middle, marginRight: DIVIDER.inset.middle };
    default:
      return { marginLeft: 0, marginRight: 0 };
  }
}

/** The thickness-axis layout of one orientation, straight from the
 * sources: horizontal = fixed height (the hub's 1dp thickness; the
 * stretch is the width — the hub's "Divider full-width 100%"), vertical
 * = fixed width + alignSelf "stretch" (androidx VerticalDivider:
 * `fillMaxHeight().width(thickness)` on the same DividerTokens). Pure
 * data (no theme reads) — safe to call from tests. */
export function dividerOrientationStyle(orientation: DividerOrientation | undefined): ViewStyle {
  return orientation === "vertical"
    ? { width: DIVIDER.thickness, alignSelf: "stretch" }
    : { height: DIVIDER.thickness };
}

/** A thin 1dp outline-variant rule that groups content in lists and
 * layouts, horizontal (default) or vertical. No interaction states —
 * the hub set has none. */
export function Divider(props: DividerProps) {
  /** The Divider's own component token (md.comp.divider.color), bound to the
   * nearest theme; the defaults live in the definition, so an unregistered
   * divider still renders. */
  const tokens = useCompTokens<DividerTokenContract>(DIVIDER_TOKENS, "divider");
  // The hub's inset margins are horizontal-rule geometry (left/right);
  // androidx's VerticalDivider takes no insets — vertical zeroes them.
  const vertical = props.orientation === "vertical";
  const margins = vertical ? { marginLeft: 0, marginRight: 0 } : dividerInsetMargins(props.inset);
  const full = margins.marginLeft === 0 && margins.marginRight === 0;
  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          ...dividerOrientationStyle(props.orientation),
          flexShrink: 0,
          backgroundColor: dividerColors(tokens).color,
          marginLeft: margins.marginLeft,
          marginRight: margins.marginRight,
          // Horizontal full-width mode keeps the legacy w-full (a fixed
          // 100% width would overflow past inset margins, so inset modes
          // let the margins carve the rule out of the stretched width);
          // vertical stretches through alignSelf instead — its width IS
          // the thickness.
          ...(vertical || !full ? {} : { width: "100%" }),
        },
        props.style,
      ]}
    />
  );
}
