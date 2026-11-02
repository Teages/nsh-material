/**
 * The Badge's component tokens (`md.comp.badge.*`).
 *
 * The DEFINITIONS follow the hub's own row names (multi-word ids camelCased,
 * `label-text` → `labelText`):
 *
 *   md.comp.badge.color
 *   md.comp.badge.shape
 *   md.comp.badge.size
 *   md.comp.badge.large.color
 *   md.comp.badge.large.shape
 *   md.comp.badge.large.size
 *   md.comp.badge.large.label-text.color
 *   md.comp.badge.large.label-text.font
 *   md.comp.badge.large.label-text.line-height
 *   md.comp.badge.large.label-text.size
 *   md.comp.badge.large.label-text.tracking
 *   md.comp.badge.large.label-text.weight
 *   md.comp.badge.large.label-text.type        (the composite TextStyle)
 *
 * All 13 hub rows are published. The label-text COLUMN rows reference the
 * `md.sys.typescale.labelSmall` row scope-aware; the `type` TYPOGRAPHY row is the
 * hub's own aggregate of those columns (`font name: …font, font weight:
 * …weight, …`), so it is COMPOSED from them at read time: a themed override of
 * `labelText.size`/`weight`/`lineHeight`/`tracking`/`font` reaches the exact
 * TextStyle the renderer hands the Text, and a direct override of
 * `labelText.type` still wins (the assignment replaces the derived leaf).
 *
 * ## Where the tables come from
 *
 * Hub `components/badges/specs.md` snapshot 2026-02-05, cross-checked against
 * androidx material3 `tokens/BadgeTokens.kt` (VERSION 0_103) + `Badge.kt`
 * (the hub wins; no delta exists here):
 *
 * - `md.comp.badge.color` / `md.comp.badge.large.color` = `sys.color.error`;
 * - `md.comp.badge.large.label-text.color` = `sys.color.on-error`;
 * - `md.comp.badge.size` = 6dp, `md.comp.badge.large.size` = 16dp, both
 *   corner-full (the measurements' 3dp / 8dp radii);
 * - the label-text type rows = `md.sys.typescale.label-small`.
 *
 * `md.comp.badge.large.label-text.font` has no value in this repo's sys
 * snapshot: `md.sys.typescale` rows carry size / line-height / weight / tracking
 * only (no font family; the host platform's default font is used), so the
 * leaf is `null` and recorded in ./tokens.json's `naming.fallbacks`.
 *
 * Badges are non-interactive — neither the hub nor androidx defines
 * state/disabled rows — so there are no interaction groups here.
 *
 * ## Leaf contracts
 *
 * The two color consumers (the dot/pill View `backgroundColor` and the label
 * Text `color`) are animatable, so `color` leaves are `AnimatedColor`. The
 * label-text type leaves are plain values; `type` is the composite aggregate
 * the renderer passes to the Text style.
 */

import type {
  AnimatedColor,
  ComponentDefaults,
  TypeColumnNodes,
} from "../../foundation/component-tokens";
import { derive, textStyleFromColumns } from "../../foundation/component-tokens";
import { typeStyleFrom } from "../../foundation/theme";
import type { CornerToken, TypeRole } from "../../foundation/theme";
import type { TextStyle } from "nsh";
import data from "./tokens.json";

/** The badge rows of the shared JSON (geometry + the legacy notes). */
interface BadgeData {
  type: { role: TypeRole };
  geometry: {
    dot: { size: number; shape: CornerToken };
    large: { size: number; shape: CornerToken };
  };
}

const BADGE = (data as unknown as { badge: BadgeData }).badge;

/** The hub's `large.label-text.*` rows, each addressable on its own plus the
 * composite `type` the renderer consumes. */
export interface BadgeLabelTextTokenContract {
  color: AnimatedColor;
  /** null: no published family column. */
  font: string | null;
  lineHeight: number;
  size: number;
  tracking: number;
  weight: NonNullable<TextStyle["fontWeight"]>;
  type: TextStyle;
}

/** `md.comp.badge.*` — the Badge's PUBLIC value contract. */
export interface BadgeTokenContract {
  color: AnimatedColor;
  shape: CornerToken;
  size: number;
  large: {
    color: AnimatedColor;
    shape: CornerToken;
    size: number;
    labelText: BadgeLabelTextTokenContract;
  };
}

/** One field of the canonical `md.sys.typescale.labelSmall` row, read in the
 * scope that consumes the badge (so a themed typescale override reaches the
 * leaf). Each is written separately so the derivation's value type stays the
 * leaf's declared type. */
const labelLineHeight = () => derive((md) => md.sys.typescale.labelSmall.lineHeight());
const labelSize = () => derive((md) => md.sys.typescale.labelSmall.size());
const labelTracking = () => derive((md) => md.sys.typescale.labelSmall.tracking());
const labelWeight = () => derive((md) => md.sys.typescale.labelSmall.weight());

/** The five hub columns, read from THIS badge's own resolved tree so the
 * `type` aggregate follows a column override in the same scope. */
const labelColumns = (comp: unknown) =>
  (comp as { large: { labelText: TypeColumnNodes } }).large.labelText;

/** `md.comp.badge.*` — the Badge's token definitions, CHECKED against the
 * contract above. */
export const BADGE_TOKENS: ComponentDefaults<BadgeTokenContract> = {
  color: (md) => md.sys.color.error,
  shape: BADGE.geometry.dot.shape,
  size: BADGE.geometry.dot.size,
  large: {
    color: (md) => md.sys.color.error,
    shape: BADGE.geometry.large.shape,
    size: BADGE.geometry.large.size,
    labelText: {
      color: (md) => md.sys.color.onError,
      // No published family column; the aggregate's base carries the ref slot.
      font: null,
      lineHeight: labelLineHeight(),
      size: labelSize(),
      tracking: labelTracking(),
      weight: labelWeight(),
      type: derive((md, comp) =>
        textStyleFromColumns(typeStyleFrom(md, "labelSmall"), labelColumns(comp)),
      ),
    },
  },
};
