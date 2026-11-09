/**
 * The FloatingToolbar family's token surface: the hub ships the docked and
 * floating toolbars as ONE component spec (`md.comp.toolbar`), so the
 * definitions live once in the owning family's `../docked-toolbar/tokens.ts`
 * (namespace `comp.toolbar.*`, registration key "toolbar") and this module
 * re-exports that tree. The floating renderer consumes the `floating.*` and
 * `standard.*` rows; the `floating.fab.*` rows belong to the docked family's
 * FAB surface (the floating FAB slot is a placeholder).
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/specs.md
 * - .agents/skills/material-3/references/androidx-material3/FloatingToolbar.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/FloatingToolbarTokens.kt
 */

export * from '../docked-toolbar/tokens'
