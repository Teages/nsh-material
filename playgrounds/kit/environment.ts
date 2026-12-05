/**
 * The stage's knobs — what every playground shares: the width and the surface
 * the subject is shown on, and an outline drawn around it. The stage's height
 * (`stageHeight=auto`, an embedding page's) and the scheme are the launch's,
 * not stored values: the scheme is the platform's (`colorScheme()`), set by a
 * parameter, a chip or the embedding page.
 */

import type { RoleName } from 'nsh-material'

import type { Knobs, KnobValue } from './spec'
import { choice, toggle } from './spec'

export const STAGE_WIDTHS = ['fill', '320', '360', '600', '840'] as const

export const STAGE_SURFACES = [
  'surface',
  'surfaceContainer',
  'surfaceContainerHigh',
  'primaryContainer',
  'inverseSurface',
] as const

export const STAGE_KNOBS = {
  stageWidth: choice(STAGE_WIDTHS, 'fill', { label: 'Width' }),
  stageSurface: choice(STAGE_SURFACES, 'surface', { label: 'Surface' }),
  outline: toggle(false, { label: 'Outline' }),
} satisfies Knobs

/** The parameters the kit reads itself; no subject knob may take one of these names. */
export const RESERVED_PARAMS: readonly string[] = [
  'view',
  'scheme',
  'stageHeight',
  'menu',
  'bare',
  ...Object.keys(STAGE_KNOBS),
]

/** The stage's maximum width in points; undefined when it fills the stage. */
export function stageWidth(stageWidth: KnobValue): number | undefined {
  return typeof stageWidth === 'string' && stageWidth !== 'fill'
    ? Number(stageWidth)
    : undefined
}

export function stageSurface(stageSurface: KnobValue): RoleName {
  return stageSurface as RoleName
}
