/**
 * The Bottom Sheet's component tokens (`md.comp.sheet.bottom.*`).
 *
 * These are the token DEFINITIONS: every color/elevation leaf is a REFERENCE to
 * a system row (`(md) => md.sys.color.surfaceContainerLow`, resolved in the
 * scope that reads the sheet) except the scrim opacity, a literal applied to
 * the scrim role at read time. The public value contract
 * (`SheetBottomTokenContract`) is declared before the defaults and every leaf
 * is checked against it.
 *
 * ## The hub's 13 rows (multi-word ids camelCased)
 *
 *   md.comp.sheet.bottom.docked.container.color            → docked.container.color
 *   md.comp.sheet.bottom.docked.container.shape            → docked.container.shape
 *   md.comp.sheet.bottom.docked.modal.container.elevation  → docked.modal.container.elevation
 *   md.comp.sheet.bottom.docked.standard.container.elevation → docked.standard.container.elevation
 *   md.comp.sheet.bottom.docked.drag-handle.color          → docked.dragHandle.color
 *   md.comp.sheet.bottom.docked.drag-handle.width          → docked.dragHandle.width
 *   md.comp.sheet.bottom.docked.drag-handle.height         → docked.dragHandle.height
 *   md.comp.sheet.bottom.focus.indicator.color             → focus.indicator.color
 *   md.comp.sheet.bottom.focus.indicator.thickness         → focus.indicator.thickness
 *   md.comp.sheet.bottom.focus.indicator.outline.offset    → focus.indicator.offset
 *
 * Three rows are NOT published (recorded in ./token-data.ts `notExposed` and
 * the source notes): `docked.container.surface-tint-layer.color` (deprecated —
 * tonal surfaces replaced the tint layer), `docked.drag-handle.opacity`
 * (deprecated, b/278783477 — the handle paints at full alpha), and
 * `docked.minimized.container.shape` (value `none`, but the square frame only
 * exists mid-drag; nsh cannot bind per-frame corner radii, so the sheet
 * unmounts at hidden and the row has no consumer).
 *
 * `focus.indicator.thickness` / `.offset` reference
 * `md.sys.state.focus-indicator.*`, whose numeric values are absent from both
 * pinned snapshots (sys.json records the same gap), so they resolve `null` and
 * draw no ring by default; a theme assignment at those rows is consumed through
 * the native nsh outline (`sheetFocusIndicator`). The focus COLOR row is live.
 *
 * ## Where the tables come from
 *
 * Hub `components/bottom-sheets/specs.md` snapshot 2026-05-18, cross-checked
 * against androidx material3 `ModalBottomSheet.kt` / `BottomSheet.kt` /
 * `SheetDefaults.kt` + `tokens/SheetBottomTokens.kt` + `tokens/ScrimTokens.kt`
 * (hub wins; deltas recorded in ./token-data.ts).
 *
 * - **container**: `surface-container-low`; top corners extra-large (28dp,
 *   bottom 0); the modal and standard docks both rest at level1.
 * - **drag handle**: on-surface-variant at full alpha, 32×4 (androidx clamps
 *   the 28dp handle shape to a full pill over the 4dp height → radius 2).
 * - **scrim** is an ANDROIDX-ONLY extension: the hub set defines no scrim rows.
 *   androidx `ScrimDefaults` applies `md.sys.color.scrim` at
 *   `ScrimTokens.ContainerOpacity` = 0.32; published here under the component's
 *   namespace and marked as the extension, so a theme can retune it.
 *
 * Geometry with no hub row (640dp max width, 22dp handle padding, content
 * insets, behavior/motion) stays design data in ./token-data.ts.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.sheet.bottom.docked.{container,modal,standard,dragHandle}.*
 *   md.comp.sheet.bottom.focus.indicator.*
 *   md.comp.sheet.bottom.scrim.{color,opacity}   (androidx extension)
 */

import type { ViewStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/component-tokens'
import type { BaseTheme, ElevationRow } from '../../foundation/material-theme'
import type { CornerToken } from '../../foundation/theme'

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
  /** ANDROIDX EXTENSION: no hub scrim rows exist (see ./token-data.ts). */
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
    // androidx ScrimTokens.ContainerColor / ContainerOpacity.
    color: md => md.sys.color.scrim,
    opacity: 0.32,
  },
}

/**
 * The hub's `focus.indicator.*` ring as an nsh OUTLINE. The thickness/offset
 * defaults are the unpublished sys gap (null → no ring); a theme assignment is
 * consumed. Shared with the drag handle's focus style.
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
