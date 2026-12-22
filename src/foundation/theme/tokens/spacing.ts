/**
 * MD3 system spacing scale (`md.sys.measurement.space*`).
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   MeasurementTokens.kt
 * - .agents/skills/material-design/references/styles/spacing/
 *
 * The system scale is linear on `space100` (8dp = 1x): 0x, the 1x..9x
 * multiples, and the nested quarter steps between them (0.25x, 0.5x, 0.75x,
 * 1.25x, 1.5x, 1.75x, 2.5x, 4.5x) the hub keeps for common layouts. A
 * product's custom units (space225 = 18dp, …) are its own extension and are
 * deliberately absent. This is the ONE source of the scale's values:
 * `spacing("space100")` in ./static answers from it, and callers put that
 * number into a `style` (padding/gap/width).
 */

import type { SpacingToken } from '../../token/keys'

/** One row of the official scale, in the hub's order. */
export interface SpacingTokenEntry {
  /** The short token name (`space100`). */
  readonly name: SpacingToken
  /** The Material system token id (`md.sys.measurement.space100`). */
  readonly systemToken: string
  /** The value in dp (MD3 density is 1:1 here, so also pt). */
  readonly dp: number
  /** The value as a multiple of `space100` (8dp): 0.25, 0.5, … 9. */
  readonly multiplier: number
}

/** The official scale, ascending: the 18 `Space*` rows of `MeasurementTokens.kt`, each a multiple of the 8dp base. */
export const SPACING_SCALE = [
  {
    name: 'space0',
    systemToken: 'md.sys.measurement.space0',
    dp: 0,
    multiplier: 0,
  },
  {
    name: 'space25',
    systemToken: 'md.sys.measurement.space25',
    dp: 2,
    multiplier: 0.25,
  },
  {
    name: 'space50',
    systemToken: 'md.sys.measurement.space50',
    dp: 4,
    multiplier: 0.5,
  },
  {
    name: 'space75',
    systemToken: 'md.sys.measurement.space75',
    dp: 6,
    multiplier: 0.75,
  },
  {
    name: 'space100',
    systemToken: 'md.sys.measurement.space100',
    dp: 8,
    multiplier: 1,
  },
  {
    name: 'space125',
    systemToken: 'md.sys.measurement.space125',
    dp: 10,
    multiplier: 1.25,
  },
  {
    name: 'space150',
    systemToken: 'md.sys.measurement.space150',
    dp: 12,
    multiplier: 1.5,
  },
  {
    name: 'space175',
    systemToken: 'md.sys.measurement.space175',
    dp: 14,
    multiplier: 1.75,
  },
  {
    name: 'space200',
    systemToken: 'md.sys.measurement.space200',
    dp: 16,
    multiplier: 2,
  },
  {
    name: 'space250',
    systemToken: 'md.sys.measurement.space250',
    dp: 20,
    multiplier: 2.5,
  },
  {
    name: 'space300',
    systemToken: 'md.sys.measurement.space300',
    dp: 24,
    multiplier: 3,
  },
  {
    name: 'space400',
    systemToken: 'md.sys.measurement.space400',
    dp: 32,
    multiplier: 4,
  },
  {
    name: 'space450',
    systemToken: 'md.sys.measurement.space450',
    dp: 36,
    multiplier: 4.5,
  },
  {
    name: 'space500',
    systemToken: 'md.sys.measurement.space500',
    dp: 40,
    multiplier: 5,
  },
  {
    name: 'space600',
    systemToken: 'md.sys.measurement.space600',
    dp: 48,
    multiplier: 6,
  },
  {
    name: 'space700',
    systemToken: 'md.sys.measurement.space700',
    dp: 56,
    multiplier: 7,
  },
  {
    name: 'space800',
    systemToken: 'md.sys.measurement.space800',
    dp: 64,
    multiplier: 8,
  },
  {
    name: 'space900',
    systemToken: 'md.sys.measurement.space900',
    dp: 72,
    multiplier: 9,
  },
] as const satisfies readonly SpacingTokenEntry[]
