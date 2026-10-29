/**
 * MD3 Divider for nsh, rebuilt on the token-data architecture (L1
 * ./tokens/card.json's divider rows + sys.json → L2 ./theme.ts → this
 * renderer; ./button.tsx is the reference implementation this follows).
 *
 * ── Where every value comes from (card.json's divider rows cite
 * sources) ─────────────────────────────────────────────────────────────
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
 * Reactivity note: the color read sits inside the JSX style expression,
 * so theme and appearance switches re-resolve (component bodies run
 * once per mount).
 */

import { View } from "nsh";

import { role, type RoleName } from "./theme";
import data from "./tokens/card.json";

export type DividerInset = "none" | "start" | "end" | "both";

export type DividerProps = {
  /** Which sides inset the rule (default "none", full width): "start" =
   * the hub's inset (16 left / 0 right), "both" = hub middle-inset
   * (16/16), "end" = the mirror (0/16). */
  inset?: DividerInset;
  /** Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles). */
  class?: string;
  /** Extra style, merged over the component's own (wins). */
  style?: any;
  testID?: string;
};

/** Typed view over the JSON divider rows. */
interface DividerData {
  color: RoleName;
  thickness: number;
  inset: { start: number; middle: number };
}

const DIVIDER = data.divider as unknown as DividerData;

/** The divider's rule color resolved through the theme roles — exported
 * because headless tests can only read TEXT spans (the rule is a View;
 * the fixture binds probe Texts to this resolver, verifying the
 * RESOLVER + data, not the rendered visuals). Pure data resolution:
 * call it inside JSX when it must be reactive. */
export function dividerColors(): { color: string; thickness: number } {
  return { color: role(DIVIDER.color), thickness: DIVIDER.thickness };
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

/** A thin 1dp outline-variant rule that groups content in lists and
 * layouts. No interaction states — the hub set has none. */
export function Divider(props: DividerProps) {
  const margins = dividerInsetMargins(props.inset);
  const full = margins.marginLeft === 0 && margins.marginRight === 0;
  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          height: DIVIDER.thickness,
          flexShrink: 0,
          backgroundColor: dividerColors().color,
          marginLeft: margins.marginLeft,
          marginRight: margins.marginRight,
          // Full-width mode keeps the legacy w-full; inset modes let the
          // margins carve the rule out of the stretched width (a fixed
          // 100% width would overflow past the margins).
          ...(full ? { width: "100%" } : {}),
        },
        props.style,
      ]}
    />
  );
}
