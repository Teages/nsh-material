/**
 * The FloatingToolbar family's token surface.
 *
 * The hub ships the docked and floating toolbars as ONE component spec
 * (`md.comp.toolbar`), so the definitions live ONCE, in the owning family's
 * `../docked-toolbar/tokens.ts` (namespace `comp.toolbar.*`, registration key
 * "toolbar"). This module re-exports that tree; the renderer consumes the
 * `floating.*`, `floating.fab.*` and `standard.*` rows.
 *
 * Geometry/motion/overflow measurements that are NOT hub token rows stay in
 * ./token-data.ts (item cell/icon sizes, the expanded-label metrics, the morph
 * spring and the overflow behavior), together with the technique notes.
 */

export * from '../docked-toolbar/tokens'
