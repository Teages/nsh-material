/**
 * The FloatingToolbar family's token surface: the hub ships the docked and
 * floating toolbars as ONE component spec (`md.comp.toolbar`), so the
 * definitions live once in the owning family's `../docked-toolbar/tokens.ts`
 * (namespace `comp.toolbar.*`, registration key "toolbar") and this module
 * re-exports that tree. The renderer consumes the `floating.*`,
 * `floating.fab.*` and `standard.*` rows.
 *
 * References (under .agents/skills/material-3/references/):
 * - md3-reference-hub/docs/components/toolbars/specs.md
 * - androidx-material3/FloatingToolbar.kt
 * - androidx-material3/tokens/FloatingToolbarTokens.kt
 */

export * from '../docked-toolbar/tokens'
