/**
 * The Dialog family's component tokens (md.comp.dialog.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`(md) => md.sys.color.surfaceContainerHigh`, resolved in the scope
 * that reads the dialog) or an explicit DERIVATION (a role at an opacity
 * through `withAlpha`; the scrim composes `scrim` at 32%). Geometry,
 * elevation, motion, behavior/layout and the transcribed-not-applied notes stay
 * in ./tokens.json; the applied color tables are not there any more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the hub `docs/components/dialogs/specs.md` snapshot
 * (2026-05-18: token sets `md.comp.dialog` — basic dialogs, 45 rows,
 * applied — and `md.comp.full-screen-dialog`, 56 rows, applied 2026-10-30
 * by FullScreenDialog) and cross-checked against androidx material3
 * `AlertDialog.kt` + `tokens/DialogTokens.kt` (v0_210) + `Scrim.kt` /
 * `tokens/ScrimTokens.kt`. The hub wins on conflicts; the hub-vs-androidx
 * deltas recorded in the old JSON's color columns are kept here:
 *
 * - **container**: `surfaceContainerHigh` — androidx
 *   `DialogTokens.ContainerColor` agrees. The elevation level-3 row carries
 *   the tint (androidx `DialogDefaults.TonalElevation = 0.dp`; the tonal
 *   color row carries it, the JSON keeps the elevation/elevationSource).
 * - **headline**: `onSurface` (androidx `HeadlineColor` agrees).
 * - **icon**: `secondary` (androidx `IconColor` agrees).
 * - **supporting text**: `onSurfaceVariant` (androidx agrees).
 * - **action label**: `primary` (androidx `ActionLabelTextColor` agrees,
 *   though androidx notes TextButtons use their own variant colors — the
 *   renderer hosts actions as text Buttons, primary by the button token set
 *   anyway).
 * - **action state layers**: hover/focus/pressed all `primary` at the
 *   `md.sys.state.*` opacities; the label stays primary in every state.
 *   Carried by the text Buttons' own token machinery, not re-rendered by
 *   the dialog (recorded here for the override surface).
 * - **divider**: the hub's `md.comp.dialog.with-divider.divider.color` row
 *   names `outline` but its annotation DEPRECATES the nested rows with a
 *   redirect to the standalone `md.comp.divider.color` (`outlineVariant`) —
 *   the redirect is applied, matching ./divider.
 * - **scrim**: the `md.comp.dialog` set defines NO scrim rows at all; the
 *   scrim rides androidx `ScrimTokens.ContainerColor` (`md.sys.color.scrim`)
 *   at `ContainerOpacity = 0.32` — exactly the R9a drawer ruling. The
 *   full-screen set carries no scrim either (it is not a modal overlay).
 * - **full-screen**: container/header `surface`; header on-scroll container
 *   `surfaceContainer`; headline/icon `onSurface`; header action `primary`
 *   with its own hover/focus/pressed `primary` layers. The set's
 *   action-bar rows carry the hub's own "Bug: should not have been created"
 *   annotation and are NOT rendered or tokenized (the header carries the
 *   action). The header on-scroll rows are recorded-not-applied (no scroll
 *   signal in the API).
 * - **full-screen divider**: the deprecated `with-divider.divider.color`
 *   row names `surfaceVariant`; the same redirection to
 *   `md.comp.divider.color` (`outlineVariant`) applies, so it shares
 *   `md.comp.dialog.divider` with the basic card.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.dialog.{container,headline,icon,supportingText,divider,scrim}
 *   md.comp.dialog.action.label
 *   md.comp.dialog.action.stateLayer.{hover,focus,pressed}
 *   md.comp.dialog.fullScreen.container
 *   md.comp.dialog.fullScreen.header.{container,onScroll,headline,icon}
 *   md.comp.dialog.fullScreen.action.label
 *   md.comp.dialog.fullScreen.action.stateLayer.{hover,focus,pressed}
 *
 * Leaf contracts: `DialogTokenContract` below (declared BEFORE the
 * defaults) is the per-leaf slot classification — the container, headline,
 * supporting-text, divider, scrim and full-screen surface/header/headline/
 * action-label leaves land only in View `backgroundColor` / Text `color`
 * slots (animated; the scrim's `withAlpha` DEFAULT does not lock its slot),
 * while the icon rows paint through the `Icon`'s static Canvas color and the
 * action state layers ride the buttons' `withAlpha`/ripple machinery
 * (static), as does the recorded-not-applied `onScroll` row.
 */

import { derive } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from "../../foundation/component-tokens";
import { withAlpha } from "../../foundation/theme";

/** `md.comp.dialog.*` — the Dialog family's public value contract, declared
 * BEFORE its defaults (the Card pilot's pattern). Each leaf names the nsh
 * slot that consumes it, not the literal a default happens to use. */

/** An action's state-layer rows — static: they ride the hosting text
 * Buttons' `withAlpha`/ripple machinery (recorded for the override
 * surface, not re-rendered by the dialog). */
export interface DialogStateLayerTokenContract {
  hover: StaticColor;
  focus: StaticColor;
  pressed: StaticColor;
}

/** One action row (the basic card's and the full-screen header's share the
 * shape). */
export interface DialogActionTokenContract {
  /** The action Text's `color` (animated; the actions host as text
   * Buttons, which carry their own state machinery). */
  label: AnimatedColor;
  stateLayer: DialogStateLayerTokenContract;
}

/** The full-screen header's rows. */
export interface DialogFullScreenHeaderTokenContract {
  /** The header bar's View `backgroundColor` (animated). */
  container: AnimatedColor;
  /** Recorded-not-applied (no scroll signal in the API): no consumer, so
   * no animated slot evidence — it stays static. */
  onScroll: StaticColor;
  /** The header title Text's `color` (animated). */
  headline: AnimatedColor;
  /** The close icon — the `Icon`'s static Canvas paint. */
  icon: StaticColor;
}

/** `md.comp.dialog.*` — the Dialog family's token contract. */
export interface DialogTokenContract {
  /** The card's View `backgroundColor` (animated). */
  container: AnimatedColor;
  /** The headline Text's `color` (animated). */
  headline: AnimatedColor;
  /** The icon — the `Icon`'s static Canvas paint. */
  icon: StaticColor;
  /** The body Text's `color` (animated). */
  supportingText: AnimatedColor;
  action: DialogActionTokenContract;
  /** The divider bar's View `backgroundColor` (animated). */
  divider: AnimatedColor;
  /** The scrim overlay's View `backgroundColor` (animated; the @0.32
   * DEFAULT is a derivation, which does not lock the slot). */
  scrim: AnimatedColor;
  fullScreen: {
    /** The surface's View `backgroundColor` (animated). */
    container: AnimatedColor;
    header: DialogFullScreenHeaderTokenContract;
    action: DialogActionTokenContract;
  };
}

/** `md.comp.dialog.*` — the Dialog family's token definitions, CHECKED
 * against the contract above (the annotation fixes the public value type
 * without changing a single design value). */
export const DIALOG_TOKENS: ComponentDefaults<DialogTokenContract> = {
  // md.comp.dialog.container.color = surface-container-high.
  container: (md) => md.sys.color.surfaceContainerHigh,
  // md.comp.dialog.headline.color = on-surface.
  headline: (md) => md.sys.color.onSurface,
  // md.comp.dialog.with-icon.icon.color = secondary.
  icon: (md) => md.sys.color.secondary,
  // md.comp.dialog.supporting-text.color = on-surface-variant.
  supportingText: (md) => md.sys.color.onSurfaceVariant,
  action: {
    // md.comp.dialog.action.label-text.color = primary.
    label: (md) => md.sys.color.primary,
    // action.(hover|focus|pressed).state-layer.color = primary; the label
    // stays primary in every state (carried by the text Buttons).
    stateLayer: {
      hover: (md) => md.sys.color.primary,
      focus: (md) => md.sys.color.primary,
      pressed: (md) => md.sys.color.primary,
    },
  },
  // The deprecated nested divider row redirects to md.comp.divider.color =
  // outline-variant (androidx DividerTokens.Color agrees) — redirect applied.
  divider: (md) => md.sys.color.outlineVariant,
  // The dialog set defines no scrim rows; androidx ScrimTokens pins
  // md.sys.color.scrim at ContainerOpacity 0.32 (the R9a drawer ruling).
  scrim: derive((md) => withAlpha(md.sys.color.scrim(), 0.32)),
  fullScreen: {
    // md.comp.full-screen-dialog.container.color = surface.
    container: (md) => md.sys.color.surface,
    header: {
      // md.comp.full-screen-dialog.header.container.color = surface.
      container: (md) => md.sys.color.surface,
      // header.on-scroll.container.color = surface-container —
      // transcribed, NOT applied (no scroll signal in this API).
      onScroll: (md) => md.sys.color.surfaceContainer,
      // header.headline.color = on-surface.
      headline: (md) => md.sys.color.onSurface,
      // header.close.icon.color = on-surface.
      icon: (md) => md.sys.color.onSurface,
    },
    action: {
      // header.action.label-text.color = primary.
      label: (md) => md.sys.color.primary,
      // header.action.(hover|focus|pressed).state-layer.color = primary.
      stateLayer: {
        hover: (md) => md.sys.color.primary,
        focus: (md) => md.sys.color.primary,
        pressed: (md) => md.sys.color.primary,
      },
    },
  },
};
