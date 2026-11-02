/**
 * The plain Tooltip's component tokens
 * (`md.comp.plain-tooltip.*` → the `comp.plainTooltip` namespace).
 *
 * The DEFINITIONS follow the hub's own row names (multi-word ids camelCased,
 * `supporting-text` → `supportingText`):
 *
 *   md.comp.plain-tooltip.container.color
 *   md.comp.plain-tooltip.container.shape
 *   md.comp.plain-tooltip.supporting-text.color
 *   md.comp.plain-tooltip.supporting-text.font
 *   md.comp.plain-tooltip.supporting-text.line-height
 *   md.comp.plain-tooltip.supporting-text.size
 *   md.comp.plain-tooltip.supporting-text.tracking
 *   md.comp.plain-tooltip.supporting-text.weight
 *   md.comp.plain-tooltip.supporting-text.type        (the composite TextStyle)
 *
 * All 9 hub rows are published. The five supporting-text COLUMN rows reference
 * the `md.sys.typescale.bodySmall` row scope-aware; the `type` TYPOGRAPHY row is the
 * hub's own aggregate of those columns (`font name: …font, font weight:
 * …weight, …`), so it is COMPOSED from them at read time: a themed override of
 * `supportingText.size`/`weight`/`lineHeight`/`tracking`/`font` reaches the
 * exact TextStyle the renderer hands the pill's Text, and a direct override of
 * `supportingText.type` still wins (the assignment replaces the derived leaf).
 *
 * `container.shape` moved here from ./tokens.json (the spec row is
 * `md.sys.shape.corner.extra-small` → the `extraSmall` corner leaf), so the
 * pill's corner is overridable like every other dimension the hub publishes.
 * The measurements the hub does NOT publish as tokens (the 24dp container
 * height, the 8/4 padding, androidx's 40dp min width and recorded 200dp
 * max-width) stay design data in ./tokens.json.
 *
 * ## Where the tables come from
 *
 * Transcribed from the hub `components/tooltips/specs.md` snapshot
 * (md.comp.plain-tooltip, 9 rows, lastmod 2026-01-30), cross-checked against
 * androidx material3 `tokens/PlainTooltipTokens.kt` (snapshot fee45fa42) +
 * `Tooltip.kt` `TooltipDefaults`. The hub wins on conflicts; deltas are
 * recorded here, never silently merged.
 *
 * - **container**: `…container.color` = `md.sys.color.inverse-surface` =
 *   androidx `PlainTooltipTokens.ContainerColor` (agree);
 *   `…container.shape` = `md.sys.shape.corner.extra-small` = androidx
 *   `PlainTooltipTokens.ContainerShape CornerExtraSmall` (agree).
 * - **supporting-text**: `…supporting-text.color` =
 *   `md.sys.color.inverse-on-surface` = androidx
 *   `PlainTooltipTokens.SupportingTextColor` (agree); the type rows =
 *   `md.sys.typescale.body-small` = androidx
 *   `PlainTooltipTokens.SupportingTextFont BodySmall` (agree).
 *
 * There is NO color delta between the hub and androidx for the plain set — the
 * only plain divergences in the JSON are non-token (`plainMaxWidth` recorded
 * not applied, the caret androidx-only). The pre-rebuild inverse palette is the
 * current set on both sides, so it is not a legacy delta here.
 *
 * `md.comp.plain-tooltip.supporting-text.font` has no value in this repo's sys
 * snapshot: `md.sys.typescale` rows carry size / line-height / weight / tracking
 * only (no font family; the host platform's default font is used), so the leaf
 * is `null` and recorded in ./tokens.json's `naming.fallbacks`.
 *
 * ## Leaf contracts
 *
 * Both color consumers are animatable (container → the pill and caret View
 * `backgroundColor`, supportingText → the label Text `color`), so both color
 * leaves are `AnimatedColor`. The type leaves are plain values; `type` is the
 * composite aggregate the renderer passes to the Text style.
 */

import type {
  AnimatedColor,
  ComponentDefaults,
  TypeColumnNodes,
} from "../../foundation/component-tokens";
import { derive, textStyleFromColumns } from "../../foundation/component-tokens";
import { typeStyleFrom } from "../../foundation/theme";
import type { CornerToken } from "../../foundation/theme";
import type { TextStyle } from "nsh";

/** The hub's `supporting-text.*` rows, each addressable on its own plus the
 * composite `type` the renderer consumes. */
export interface TooltipSupportingTextTokenContract {
  color: AnimatedColor;
  /** null: no published family column. */
  font: string | null;
  lineHeight: number;
  size: number;
  tracking: number;
  weight: NonNullable<TextStyle["fontWeight"]>;
  type: TextStyle;
}

/** `md.comp.plain-tooltip.*` — the plain Tooltip's PUBLIC value contract. */
export interface TooltipTokenContract {
  container: {
    color: AnimatedColor;
    shape: CornerToken;
  };
  supportingText: TooltipSupportingTextTokenContract;
}

/** The five hub columns, read from THIS tooltip's own resolved tree so the
 * `type` aggregate follows a column override in the same scope. */
const supportingColumns = (comp: unknown) =>
  (comp as { supportingText: TypeColumnNodes }).supportingText;

/** One field of the canonical `md.sys.typescale.bodySmall` row, read in the
 * scope that consumes the tooltip (so a themed typescale override reaches the
 * leaf). Each is written separately so the derivation's value type stays the
 * leaf's declared type. */
const lineHeight = () => derive((md) => md.sys.typescale.bodySmall.lineHeight());
const size = () => derive((md) => md.sys.typescale.bodySmall.size());
const tracking = () => derive((md) => md.sys.typescale.bodySmall.tracking());
const weight = () => derive((md) => md.sys.typescale.bodySmall.weight());

/** `md.comp.plain-tooltip.*` — the plain Tooltip's token definitions, CHECKED
 * against the contract above. */
export const TOOLTIP_TOKENS: ComponentDefaults<TooltipTokenContract> = {
  container: {
    // md.comp.plain-tooltip.container.color.
    color: (md) => md.sys.color.inverseSurface,
    // md.comp.plain-tooltip.container.shape.
    shape: "extraSmall",
  },
  supportingText: {
    // md.comp.plain-tooltip.supporting-text.color.
    color: (md) => md.sys.color.inverseOnSurface,
    // No published family column; the aggregate's base carries the ref slot.
    font: null,
    lineHeight: lineHeight(),
    size: size(),
    tracking: tracking(),
    weight: weight(),
    // md.comp.plain-tooltip.supporting-text.type — the hub's aggregate of the
    // five columns above.
    type: derive((md, comp) =>
      textStyleFromColumns(typeStyleFrom(md, "bodySmall"), supportingColumns(comp)),
    ),
  },
};
