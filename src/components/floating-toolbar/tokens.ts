/**
 * The floating toolbar's token surface: the hub ships one toolbar spec
 * (`md.comp.toolbar`), so the rows live in `../docked-toolbar/tokens.ts` and this
 * module re-exports them.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingToolbar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/FloatingToolbarTokens.kt
 */

export * from '../docked-toolbar/tokens'
