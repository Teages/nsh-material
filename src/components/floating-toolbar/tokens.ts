/**
 * The FloatingToolbar family's token surface.
 *
 * The hub ships the docked and floating toolbars as ONE component spec
 * (`md.comp.toolbar`), so the definitions live ONCE, in the owning family's
 * `../docked-toolbar/tokens.ts` (namespace `comp.toolbar.*`, registration key
 * "toolbar"). This module re-exports that tree so the floating family's public
 * surface (`FLOATING_TOOLBAR_TOKENS`, the contract types) is unchanged; the
 * renderer consumes the `floating.*`, `floating.fab.*` and `standard.*` rows.
 *
 * Geometry/motion/overflow measurements that are NOT hub token rows stay in
 * ./tokens.json (item cell/icon sizes, the expanded-label metrics, the morph
 * spring and the overflow behavior), together with the technique notes.
 */

export * from "../docked-toolbar/tokens";

import { TOOLBAR_DISABLED_OPACITY, TOOLBAR_TOKENS } from "../docked-toolbar/tokens";

/** DEPRECATED alias: the pre-migration name of the shared `comp.toolbar` tree.
 * The floating renderer reads `TOOLBAR_TOKENS` directly; this export keeps the
 * public barrel stable. */
export const FLOATING_TOOLBAR_TOKENS = TOOLBAR_TOKENS;

/** DEPRECATED alias of the shared disabled-content opacity
 * (`md.comp.toolbar.*.disabled.*.opacity`). */
export const FLOATING_TOOLBAR_DISABLED_OPACITY = TOOLBAR_DISABLED_OPACITY;
