/**
 * The Bottom Sheet's component tokens (`md.comp.sheet.bottom.*`).
 *
 * References:
 * - .agents/skills/material-design/references/components/bottom-sheets/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {ModalBottomSheet,BottomSheet,SheetDefaults}.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {SheetBottom,Scrim}Tokens.kt
 *
 * The hub ships ONE set covering both variants ("Besides this [the scrim], both
 * variants of bottom sheets have the same specs").
 *
 * Override paths (the hub's 13 rows, multi-word ids camelCased):
 *
 *   md.comp.sheet.bottom.docked.container.{color,shape}
 *   md.comp.sheet.bottom.docked.{modal,standard}.container.elevation
 *   md.comp.sheet.bottom.docked.dragHandle.{color,width,height}
 *   md.comp.sheet.bottom.focus.indicator.{color,thickness,offset}
 *   md.comp.sheet.bottom.scrim.{color,opacity}   (androidx extension)
 *
 * Three rows are NOT published: `docked.container.surface-tint-layer.color`
 * (deprecated — tonal surfaces replaced the tint layer), `docked.drag-handle.
 * opacity` (deprecated, b/278783477 — the handle paints at full alpha), and
 * `docked.minimized.container.shape` (value `none`, but the square frame only
 * exists mid-drag; nsh cannot bind per-frame corner radii).
 *
 * The hub set defines no scrim rows: androidx `ScrimDefaults` applies
 * `md.sys.color.scrim` at `ScrimTokens.ContainerOpacity` = 0.32, published here
 * under the component namespace so a theme can retune color and opacity.
 *
 * `focus.indicator.thickness` / `.offset` reference
 * `md.sys.state.focus-indicator.*`, whose numeric values are absent from both
 * pinned snapshots, so they resolve `null`. specs.md resolves the same rows
 * to 3dp and an outer offset of 2dp; the drag handle paints that ring when
 * the rows are null. A theme assignment is consumed through
 * `sheetFocusIndicator`. The focus COLOR row is live.
 */

import type { ViewStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type { BaseTheme, ElevationRow } from '../../foundation/token/material-theme'

/**
 * The Bottom Sheet's PUBLIC value contract, declared BEFORE the defaults.
 *
 * The container and drag handle land directly in View `backgroundColor`
 * fields (`AnimatedColor`). The scrim color goes through `withAlpha` (a string
 * operation), so it stays `StaticColor`; the scrim opacity is a plain number.
 * The two elevations are the nsh `ElevationRow` (dp + boxShadow).
 */
export interface SheetBottomTokenContract {
  docked: {
    container: {
      color: AnimatedColor
      /**
       * `md.sys.shape.corner.extra-large.top` == the repo's extraLarge
       * top-corner token (28dp, applied as per-corner radii).
       */
      shape: CornerToken
    }
    modal: { container: { elevation: ElevationRow } }
    standard: { container: { elevation: ElevationRow } }
    dragHandle: {
      color: AnimatedColor
      width: number
      height: number
    }
  }
  focus: {
    indicator: {
      color: StaticColor
      /** null: the sys row has no numeric value in either snapshot. */
      thickness: number | null
      /** null: same unpublished sys gap (`outer-offset`). */
      offset: number | null
    }
  }
  /** ANDROIDX EXTENSION: the hub set has no scrim rows. */
  scrim: {
    color: StaticColor
    opacity: number
  }
}

/**
 * `md.comp.sheet.bottom.*` — the Bottom Sheet's token definitions, checked
 * against the contract above.
 */
export const BOTTOM_SHEET_TOKENS: ComponentDefaults<SheetBottomTokenContract> = {
  docked: {
    container: {
      color: md => md.sys.color.surfaceContainerLow,
      shape: 'extraLarge',
    },
    modal: {
      container: {
        elevation: (md: BaseTheme) => md.sys.elevation.level1,
      },
    },
    standard: {
      container: {
        elevation: (md: BaseTheme) => md.sys.elevation.level1,
      },
    },
    dragHandle: {
      color: md => md.sys.color.onSurfaceVariant,
      width: 32,
      height: 4,
    },
  },
  focus: {
    indicator: {
      color: md => md.sys.color.secondary,
      thickness: null,
      offset: null,
    },
  },
  scrim: {
    color: md => md.sys.color.scrim,
    opacity: 0.32,
  },
}

/**
 * The hub's `focus.indicator.*` ring as an nsh OUTLINE. The thickness/offset
 * defaults are the unpublished sys gap (null → no ring from this function);
 * the drag handle paints the spec's 3dp/2dp ring in that case. A theme
 * assignment is consumed.
 */
export function sheetFocusIndicator(
  tokens: { focus: { indicator: { thickness: () => number | null, offset: () => number | null, color: () => string } } },
): ViewStyle {
  const thickness = tokens.focus.indicator.thickness()
  const offset = tokens.focus.indicator.offset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}
