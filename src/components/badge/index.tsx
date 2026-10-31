/**
 * MD3 Badge — the official token set (md.comp.badge.*), rebuilt on the
 * token-data architecture (L1 the badge rows in ./tokens.json +
 * sys.json → L2 ./theme.ts → this renderer). The color rows are component
 * tokens (./tokens.ts, md.comp.badge.*); type and geometry stay in the
 * JSON. Non-interactive by spec: neither the hub nor androidx defines
 * state/disabled rows, so there is no press handling, ripple or state layer.
 *
 * ── Where every value comes from (sources cited in the JSON) ───────────
 * - Two forms: the SMALL badge — a 6dp corner-full error dot (corner.full
 *   of a 6dp box = the measurements' 3dp radius); the LARGE badge — a
 *   16dp-tall corner-full error pill with on-error label-small text and
 *   4dp horizontal padding (androidx Badge defaultMinSize 16 +
 *   BadgeWithContentHorizontalPadding 4).
 * - Placement (wrapped around a child): the hub measurements pin the
 *   badge's bottom-LEADING corner 6dp down / 6dp in from the anchor's
 *   top-trailing corner (small) and 14dp down / 12dp in (large) — the
 *   dot's bounding box lands exactly on the corner (top 0 / right 0);
 *   the 16dp pill lands at top −2 / right −4. androidx BadgedBox pins
 *   the badge's leading edge instead (wider badges grow rightward); the
 *   nsh wrapper pins the trailing edge — delta recorded in the JSON.
 * - The legacy visibility rules are kept (API semantics): `count` 0
 *   hides the badge unless `showZero`; `dot` forces the 6dp dot; counts
 *   above 99 render "99+" (the hub's 4-digit 16×34 max-count anatomy is
 *   recorded, not applied). Badges never take touches
 *   (`pointerEvents="none"`), so a badge on a pressable icon does not
 *   block it.
 */

import { computed, Text, View } from "nsh";
import type { JSX } from "nsh";

import { type CornerToken, cornerRadius, typeStyle } from "../../foundation/theme";
import { useCompTokens } from "../../foundation/component-tokens";
import type { AnimatedColor } from "../../foundation/component-tokens";
import { BADGE_TOKENS, type BadgeTokenTree } from "./tokens";
import data from "./tokens.json";

import type { BadgeTokenContract } from "./tokens";

export * from "./tokens";

export interface BadgeProps {
  /** Count shown in a pill (capped at "99+"); leave out for a dot. */
  count?: number;
  /** Show the pill even when the count is 0. */
  showZero?: boolean;
  /** Force the 6dp dot regardless of `count`. */
  dot?: boolean;
  /** Element the badge sits on; without it the badge stands alone. */
  children?: JSX.Element;
  testID?: string;
  /** Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles). */
  class?: string;
  /** Extra style, merged over the component's own (wins). */
  style?: any;
}

/** Typed view over the badge rows of the shared JSON (the color rows live in
 * ./tokens.ts). */
interface BadgeData {
  type: { role: "labelSmall" };
  geometry: {
    dot: { size: number; shape: CornerToken };
    large: {
      size: number;
      shape: CornerToken;
      horizontalPadding: number;
      oneDigitMinWidth: number;
    };
    offset: { dot: { top: number; right: number }; large: { top: number; right: number } };
  };
}

const BADGE = (data as unknown as { badge: BadgeData }).badge;

/** The colors of a Badge (error container / on-error content — the set's
 * only rows; badges have no states). Both slots are animatable
 * (`AnimatedColor`), so a theme override may carry an `AnimatedNode`.
 * Exported for the headless tests: the dot is View-drawn and unreadable by
 * spanStyle, so the fixture binds probe Texts to this resolver. The token
 * reads are tracked, so call it inside JSX/computed when it must be
 * reactive. */
export function badgeColors(tokens: BadgeTokenTree): {
  container: AnimatedColor;
  content: AnimatedColor;
} {
  return {
    container: tokens.container(),
    content: tokens.content(),
  };
}

/** The MD3 badge: a 6dp error dot or a 16dp error count pill
 * (label-small, on-error), optionally wrapped around a child element it
 * pins to the child's top-trailing corner per the hub measurements. */
export function Badge(props: BadgeProps) {
  /** The badge's own component tokens (md.comp.badge.*), bound to the nearest
   * theme — an UNREGISTERED badge still renders from its definition. */
  const tokens = useCompTokens<BadgeTokenContract>(BADGE_TOKENS, "badge");
  const colors = computed(() => badgeColors(tokens));

  // Once-only decision: wrapping a child vs standing alone.
  const wrapped = props.children !== undefined;
  const isDot = () => props.dot === true || props.count === undefined;
  const visible = () => isDot() || props.showZero === true || (props.count ?? 0) > 0;
  const count = () => Math.max(0, props.count ?? 0);

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={
        [
          // The wrapper sizes itself to the child (no column stretch);
          // absolute badge children anchor to it.
          wrapped ? { alignSelf: "flex-start", position: "relative" } : {},
          props.style,
        ]
      }
    >
      {props.children}
      {visible() ? (
        isDot() ? (
          <View
            pointerEvents="none"
            style={[
              {
                width: BADGE.geometry.dot.size,
                height: BADGE.geometry.dot.size,
                borderRadius: cornerRadius(BADGE.geometry.dot.shape, BADGE.geometry.dot.size),
                backgroundColor: colors().container,
              },
              // The 6x6 measurement pins the dot's box exactly at the
              // anchor's top-trailing corner (top 6-6=0, right 6-6=0).
              wrapped ? { position: "absolute", ...BADGE.geometry.offset.dot } : {},
            ]}
          />
        ) : (
          <View
            pointerEvents="none"
            style={[
              {
                height: BADGE.geometry.large.size,
                minWidth: BADGE.geometry.large.oneDigitMinWidth,
                borderRadius: cornerRadius(BADGE.geometry.large.shape, BADGE.geometry.large.size),
                backgroundColor: colors().container,
                alignItems: "center",
                justifyContent: "center",
                paddingHorizontal: BADGE.geometry.large.horizontalPadding,
              },
              // The 14x12 measurement (bottom-leading corner 14 down /
              // 12 in) resolves to top 14-16=-2, right 12-16=-4 for the
              // 16dp one-digit box; wider caps keep the pin (the androidx
              // leading-edge delta is recorded in the JSON).
              wrapped ? { position: "absolute", ...BADGE.geometry.offset.large } : {},
            ]}
          >
            <Text style={[typeStyle(BADGE.type.role), { color: colors().content }]}>
              {count() > 99 ? "99+" : String(count())}
            </Text>
          </View>
        )
      ) : null}
    </View>
  );
}
