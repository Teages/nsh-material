/**
 * Menu's option-list filter, shared by the autocomplete fields.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

/** The autocomplete filter: case-insensitive substring, whole list when the query is blank. */
export function filterMenuOptions(options: readonly string[], query: string): string[] {
  const q = query.trim().toLowerCase()
  if (q === '')
    return options.slice()
  return options.filter(option => option.toLowerCase().includes(q))
}
