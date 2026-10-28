/**
 * MD3 system interaction tokens (TS side): the state-layer opacities and
 * the disabled container/content percentages, each with its spec source.
 *
 * The numbers below are the SINGLE SOURCE OF TRUTH for the percentages, but
 * components do NOT build class names from them at runtime — every Tailwind
 * class (`/8`, `/12`) is written as a literal string in the component files
 * so the compiler sees each one (no class-name builders are exported here).
 * This header documents the two canonical application patterns instead;
 * keep the components and this text in sync.
 *
 * MD3 state layer = the container's CONTENT color (its `on-*` token)
 * layered over the container: hover 8%, focus 12%, pressed 12% (dragged
 * 16%). Sources: typography-and-shape.md "state layers" (local mirror of
 * the M2/M3 foundation spec) and m3.material.io/foundations → state layers.
 *
 * PATTERN A — interactive surface WITH a container fill (filled/tonal/
 * elevated/outlined containers, selected pills, cards, menu items, date
 * cells, …):
 * 1. The interactive root View carries the `group` class (plus `relative`
 *    for the overlay's absolute positioning).
 * 2. The root's FIRST child is the state-layer overlay (no pointer-events
 *    is set — the chip.tsx / list.tsx precedents show an absolutely
 *    positioned child does not intercept presses):
 *
 *      <View
 *        accessibilityElementsHidden
 *        class={`absolute inset-0 <root's rounding classes>
 *          bg-md-<ON>/0 transition-colors duration-150
 *          group-hover:bg-md-<ON>/8 group-focus:bg-md-<ON>/12
 *          group-active:bg-md-<ON>/12`}
 *      />
 *
 *    where <ON> is the container's `on-*` content token (e.g. a filled
 *    button layers `md-on-primary`) and the rounding classes are copied
 *    from the root (including its `active:rounded-*` morph, so the layer
 *    follows the Expressive shape shift).
 * 3. Delete the legacy press approximations: `active:bg-md-primary/90`,
 *    `/80`, `active:opacity-70/80/90`, `/10`, `/50`, `bg-md-on-surface/8`,
 *    and the like.
 * 4. Keep the Expressive feel: `active:scale-90`, `active:scale-[0.97]`
 *    and `active:rounded-*` shape morphs stay untouched.
 *
 * PATTERN B — interactive surface on a TRANSPARENT container sitting
 * directly on its parent surface (text button, standard icon button, tab,
 * list row, checkbox/radio press target, …): put the layer directly on the
 * root, tinting the component's CONTENT color token:
 *
 *      hover:bg-md-<CONTENT>/8 focus:bg-md-<CONTENT>/12
 *      active:bg-md-<CONTENT>/12
 *
 * Notes:
 * - `focus:` and `focus-visible:` are equivalent in nsh; use `focus:`.
 * - `duration-150` in the overlay classes is DURATION.short3 (./motion,
 *   150ms), written literally so it survives class extraction.
 * - Disabled styles are NOT part of these patterns (fixed separately);
 *   DISABLED below is recorded for that pass.
 * - Android: native ripple via `android.ripple` (`rippleColor` below — the
 *   surface's content color at the pressed state-layer alpha); non-Android
 *   platforms ignore the `android` bag and keep the state layers, which are
 *   the cross-platform M3 rendering.
 */

import { token } from "nsh";

/** State-layer opacity, in percent, of the container's `on-*` content color
 * layered over the container (spec: typography-and-shape.md state layers /
 * m3.material.io state layers). */
export const STATE_LAYER = { hover: 8, focus: 12, pressed: 12, dragged: 16 } as const;

/** Disabled container/content opacity, in percent, of `on-surface`
 * (spec: m3.material.io state — disabled container 12% / content 38%). */
export const DISABLED = { containerPct: 12, contentPct: 38 } as const;

/**
 * M3 elevation levels as CSS box-shadow strings, VERBATIM from
 * .agents/skills/material-3/references/typography-and-shape.md §255-266
 * ("CSS Shadow Values"). Each level is a DUAL shadow: the first pair is
 * the KEY light, the second the AMBIENT light (spec's two-value box-shadow
 * per level) — which is why the old single `shadow-sm`/`shadow-md`/
 * `shadow-lg` Tailwind approximations could not express it.
 *
 * Apply via a style array — `style={[{ boxShadow: ELEVATION.Lx }, props.style]}`
 * — never as a class-name builder (same policy as above: these are style
 * values, not Tailwind classes).
 *
 * Rest levels per component: typography-and-shape.md §276-283 ("Component
 * Elevation Mapping") — L1: elevated button/card, modal bottom sheet; L2:
 * menus, nav bar, rich tooltips, toolbar; L3: FAB, modal dialogs, search,
 * date/time pickers; L0: flat (no shadow). Hover/focus adds +1 level
 * (e.g. FAB L3 → L4) — not yet wired anywhere (inline styles can't carry
 * `hover:` variants).
 */
export const ELEVATION = {
  L1: "0 1px 2px rgba(0,0,0,0.30), 0 1px 3px 1px rgba(0,0,0,0.15)",
  L2: "0 1px 2px rgba(0,0,0,0.30), 0 2px 6px 2px rgba(0,0,0,0.15)",
  L3: "0 4px 8px 3px rgba(0,0,0,0.15), 0 1px 3px rgba(0,0,0,0.30)",
  L4: "0 6px 10px 4px rgba(0,0,0,0.15), 0 2px 3px rgba(0,0,0,0.30)",
  L5: "0 8px 12px 6px rgba(0,0,0,0.15), 0 4px 4px rgba(0,0,0,0.30)",
} as const;

/** A theme token name usable as a ripple's content color (`rippleColor`). */
export type RippleContentToken = Parameters<typeof token>[0];

/** Android material ripple color for a surface with content token `content`:
 * the on-* color at the pressed state-layer alpha (12%, STATE_LAYER.pressed /
 * DISABLED conventions in this file) — the same derivation Compose M3 uses
 * (rippleColor from the content color). Returns rgba() so 6- or 8-digit
 * token hex both work. Other platforms ignore the android prop bag and keep
 * the state layers, which are the cross-platform M3 rendering. */
export function rippleColor(content: RippleContentToken): string {
  // Color tokens are strings; a non-string (number) token can't be a ripple
  // content color — fall through to the black fallback below.
  const raw = token(content);
  const hex = typeof raw === "string" ? raw.replace("#", "") : "";
  // 8-digit tokens are #rrggbbaa — the alpha is replaced by the fixed 12%.
  const rgb = hex.length === 8 ? hex.slice(0, 6) : hex;
  const r = parseInt(rgb.slice(0, 2), 16);
  const g = parseInt(rgb.slice(2, 4), 16);
  const b = parseInt(rgb.slice(4, 6), 16);
  // Degenerate token values parse to NaN; fall back to black rather than
  // emit an unencodable rgba on Android.
  const c = (v: number) => (Number.isNaN(v) ? 0 : v);
  return `rgba(${c(r)}, ${c(g)}, ${c(b)}, 0.12)`;
}
