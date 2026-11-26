/**
 * The Bottom Sheet's component tokens (`md.comp.sheet.bottom.*`).
 *
 * References:
 * - .agents/skills/material-design/references/components/bottom-sheets/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ModalBottomSheet,BottomSheet,SheetDefaults}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {SheetBottom,Scrim}Tokens.kt
 *
 * The hub ships ONE set covering both variants. Three rows are NOT published:
 * `docked.container.surface-tint-layer.color` (deprecated), `docked.drag-handle.opacity`
 * (deprecated — the handle paints at full alpha), and `docked.minimized.container.shape`
 * (the square frame only exists mid-drag; nsh cannot bind per-frame corner radii). The hub
 * set defines no scrim rows: androidx `ScrimDefaults` applies `md.sys.color.scrim` at 0.32.
 */

import type { ViewStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type { BaseTheme, ElevationRow } from '../../foundation/token/material-theme'

export interface SheetBottomTokenContract {
  docked: {
    container: {
      color: AnimatedColor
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
      thickness: number | null
      offset: number | null
    }
  }
  scrim: {
    color: StaticColor
    opacity: number
  }
}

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
      thickness: md => md.sys.state.focusIndicator.thickness,
      offset: md => md.sys.state.focusIndicator.outerOffset,
    },
  },
  scrim: {
    color: md => md.sys.color.scrim,
    opacity: 0.32,
  },
}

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
