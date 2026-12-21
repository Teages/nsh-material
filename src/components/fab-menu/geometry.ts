/**
 * The FAB menu's pure value math: the web panel's width band and label floor, the item row's width
 * floor and the touch column's window cap. Numbers in, numbers out.
 *
 * References:
 * - .agents/skills/material-design/references/components/fab-menu/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButtonMenu.kt
 */

/** The WEB menu's gap to the FAB: specs.md §Measurements recommends 4dp (the Menu's is 8). */
export const FAB_MENU_WEB_GAP = 4

/** androidx `FabMenuItemMinWidth = ListItemContainerHeight` (56dp): a width floor the hub does not publish. */
export const FAB_MENU_MIN_WIDTH = 56

/** The baseline menu's width band and row chrome (menu/index.tsx, not exported). */
const WEB_MENU_MIN_WIDTH = 112
const WEB_MENU_MAX_WIDTH = 280
const WEB_MENU_PADDING_H = 12
const WEB_MENU_ICON = 24
const WEB_MENU_ICON_GAP = 12

/** An upper bound on one label's width, so the panel is wide enough before the measure lands. */
function estimatedWebLabelWidth(label: string, fontSize: number): number {
  let em = 0
  for (const ch of label) {
    const code = ch.codePointAt(0) ?? 0
    if (ch === ' ')
      em += 0.34
    else if (code > 0x2E80)
      em += 1
    else
      em += 0.85
  }
  return Math.ceil(em * fontSize + Math.max(0, label.length - 1) * 0.5)
}

/** One web row's width inputs: the measured label width and whether it carries an icon. */
export interface FabMenuWebLabel {
  readonly label: string
  /** The off-screen measure's width, or 0 before it lands. */
  readonly measured: number
  readonly icon: boolean
}

/** The panel's width: the widest row's label plus chrome, clamped to the baseline menu's band. */
export function webMenuPanelWidth(rows: readonly FabMenuWebLabel[], fontSize: number): number {
  let longest = 0
  for (const row of rows) {
    const text = Math.max(row.measured, estimatedWebLabelWidth(row.label, fontSize))
    const chrome = WEB_MENU_PADDING_H * 2
      + (row.icon
        ? WEB_MENU_ICON + WEB_MENU_ICON_GAP
        : 0)
    longest = Math.max(longest, text + chrome)
  }
  return Math.min(WEB_MENU_MAX_WIDTH, Math.max(WEB_MENU_MIN_WIDTH, Math.ceil(longest)))
}

/** The FAB's window margin (specs/gudelines: "The FAB should always have 16dp margins"). */
const FAB_MENU_WINDOW_MARGIN = 16

/**
 * The rows' total height: each row plus the gaps between them. Zero for an empty menu.
 */
export function fabMenuContentHeight(
  count: number,
  itemHeight: number,
  betweenSpace: number,
): number {
  return count <= 0
    ? 0
    : count * itemHeight + (count - 1) * betweenSpace
}

/** The Scroll's cap before the Overlay reports the measured room: the window less the FAB's margins. */
export function fabMenuMaxHeight(
  windowHeight: number,
  closeButtonHeight: number,
  betweenSpace: number,
): number {
  return Math.max(
    0,
    windowHeight - FAB_MENU_WINDOW_MARGIN - closeButtonHeight - betweenSpace - FAB_MENU_WINDOW_MARGIN,
  )
}
