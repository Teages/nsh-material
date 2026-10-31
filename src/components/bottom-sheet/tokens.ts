/**
 * The Bottom Sheet's component tokens (md.comp.bottom-sheet.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`(md) => md.sys.color.surfaceContainerLow`,
 * resolved in the scope that reads the sheet) except the scrim opacity, a
 * literal applied to the scrim role at read time. The public value contract
 * (`BottomSheetTokenContract`) is declared before the defaults and every leaf
 * is checked against it. Geometry (28dp top corners,
 * 640dp max width, level1 elevation, the 32×4 handle and its 22/22 padding)
 * stays in ./tokens.json; the color table is not in the JSON any
 * more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the hub `components/bottom-sheets/specs.md` snapshot
 * (2026-05-18: the md.comp.sheet.bottom set, 13 rows) and cross-checked against
 * androidx material3 `ModalBottomSheet.kt` / `BottomSheet.kt` /
 * `SheetDefaults.kt` + `tokens/SheetBottomTokens.kt` + `tokens/ScrimTokens.kt`.
 * The hub wins on conflicts; the deltas the old JSON recorded are kept here:
 *
 * - **container**: `surface-container-low`
 *   (`md.comp.sheet.bottom.docked.container.color`; androidx
 *   `DockedContainerColor` = `SurfaceContainerLow` — agree).
 * - **drag handle**: `on-surface-variant` at FULL alpha
 *   (`docked.drag-handle.color`; androidx `DockedDragHandleColor` =
 *   `OnSurfaceVariant` — agree). The set's `drag-handle.opacity = 0.4` row is
 *   DEPRECATED (b/278783477) and never applied; androidx's `Surface` takes the
 *   raw color, so the handle renders at 100%.
 * - **scrim**: the hub set defines NO scrim rows. androidx `ScrimDefaults`
 *   applies `md.sys.color.scrim` @ `ScrimTokens.ContainerOpacity` = 0.32 — the
 *   legacy value, kept as the `scrim.opacity` literal. The drawer JSON's
 *   neutral-variant-10 @ 50% annotation belongs to the drawer set and stays
 *   unadopted here (the overlay family — dialog/drawer/sheet — stays uniform).
 *   The standard dock has no scrim at all.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.bottom-sheet.container
 *   md.comp.bottom-sheet.dragHandle
 *   md.comp.bottom-sheet.scrim.{color,opacity}
 */

import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from "../../foundation/component-tokens";

/**
 * The Bottom Sheet's PUBLIC value contract, declared BEFORE the defaults.
 *
 * The container and drag handle land directly in View `backgroundColor`
 * fields (`AnimatedColor`). The scrim color goes through `withAlpha` (a string
 * operation), so it stays `StaticColor`; the scrim opacity is a plain number.
 */
export interface BottomSheetTokenContract {
  container: AnimatedColor;
  dragHandle: AnimatedColor;
  scrim: {
    color: StaticColor;
    opacity: number;
  };
}

/** `md.comp.bottom-sheet.*` — the Bottom Sheet's token definitions, checked
 * against the contract above. */
export const BOTTOM_SHEET_TOKENS: ComponentDefaults<BottomSheetTokenContract> = {
  container: (md) => md.sys.color.surfaceContainerLow,
  dragHandle: (md) => md.sys.color.onSurfaceVariant,
  scrim: {
    // The hub ships no scrim rows; androidx ScrimTokens.ContainerColor.
    color: (md) => md.sys.color.scrim,
    // androidx ScrimTokens.ContainerOpacity = 0.32f.
    opacity: 0.32,
  },
};
