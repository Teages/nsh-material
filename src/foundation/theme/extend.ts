/**
 * Theme merge tools — how a subtree changes PART of a theme.
 *
 * `MaterialThemeProvider` only provides complete layers; it never merges with
 * the provider above it. A subtree that restyles a few tokens reads the
 * enclosing layers, extends them here, and provides the result:
 *
 * ```tsx
 * function Danger(props: { children?: JSX.Element }) {
 *   const parent = useMaterialThemeSource()
 *   return (
 *     <MaterialThemeProvider
 *       reference={parent.reference()}
 *       system={extendSys(parent.system(), { color: { primary: '#b3261e' } })}
 *       components={parent.components()}
 *     >
 *       {props.children}
 *     </MaterialThemeProvider>
 *   )
 * }
 * ```
 *
 * The prop expressions read the parent's accessors, so the subtree follows an
 * enclosing theme change (a light/dark switch above it re-derives the patch).
 *
 * Groups merge field by field; anything else — a scalar, an array, a
 * reference, a `derive(...)` — replaces the base value whole. A patch leaf may
 * use every definition form (`(md) => md.ref.palette.error40` keeps a live
 * reference).
 */

import type { ComponentOverrideTree, RefDefinition, RefTokens, SysDefinition, SysTokens } from '../token/material-theme'
import type { DefinitionPatch } from '../token/token-definition'
import { extendDefinition } from '../token/token-definition'

/** `base` with `patch` laid over it (the reference layer). */
export function extendRef(base: RefDefinition, patch: DefinitionPatch<RefTokens>): RefDefinition {
  return extendDefinition(base, patch)
}

/** `base` with `patch` laid over it (the system layer). */
export function extendSys(base: SysDefinition, patch: DefinitionPatch<SysTokens>): SysDefinition {
  return extendDefinition(base, patch)
}

/**
 * Component-token overrides with `patch` laid over `base` (nested by component
 * token name, like the provider's `components` prop).
 */
export function extendComponents(
  base: ComponentOverrideTree | null | undefined,
  patch: ComponentOverrideTree,
): ComponentOverrideTree {
  return extendDefinition(base ?? {}, patch)
}
