/**
 * The static color-role baseline: role names and the baseline values per
 * appearance, from ./tokens/color.json.
 *
 * Internal: the barrel re-exports `RoleName`, `ROLE_NAMES` and
 * `BASELINE_COLOR` through ./theme; ./theme/baseline lays the values out as
 * `lightSys.color` / `darkSys.color`.
 */

import color from './tokens/color.json'

/**
 * The app's STATIC baseline scheme: the 35 system color roles, per appearance,
 * from ./tokens/color.json — the library's own design data.
 *
 * The JSON is the ONE source of role names and values: [[RoleName]] is its key
 * type and [[ROLE_NAMES]] its key list, so the node tree, the scheme generator
 * and the data cannot drift. `manifests.test.ts` guards that both appearances
 * carry the same keys.
 */
export type RoleName = keyof typeof color.light

/** Every system color role, in the baseline data's order (`md.sys.color.*`). */
export const ROLE_NAMES = Object.keys(color.light) as readonly RoleName[]

/** The static baseline values, per appearance. */
export const BASELINE_COLOR = color as unknown as {
  readonly light: Readonly<Record<RoleName, string>>
  readonly dark: Readonly<Record<RoleName, string>>
}
