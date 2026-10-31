/**
 * The Time picker family's component tokens (md.comp.time-picker.* +
 * md.comp.time-input.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a
 * system role (`color("primaryContainer")` → `sys.color.*`, resolved in the
 * scope that reads the picker) or an explicit DERIVATION (`layer` → a role
 * at an opacity; the dialog scrim composes `scrim` at 32%). Geometry,
 * elevation, motion, behavior and the transcribed-not-applied rows stay in
 * ./tokens/time-picker.json; the applied color tables are not there any
 * more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the hub `docs/components/time-pickers/specs.md` snapshot
 * (2026-05-21: token sets `md.comp.time-picker` — the dial, 99 rows — and
 * `md.comp.time-input` — 75 rows) and cross-checked against androidx
 * material3 `TimePicker.kt` + `TimePickerDialog.kt` +
 * `tokens/TimePickerTokens.kt` + `tokens/TimeInputTokens.kt` (v0_210).
 * The hub wins on conflicts; every hub-vs-androidx delta recorded in the
 * old JSON's color columns is kept here:
 *
 * - **input set**: TimeInputTokens agrees with the hub on every shared row
 *   (container surface-container-high / level3 / extra-large, field
 *   surface-container-highest + focus primary-container/primary/
 *   on-primary-container, separator on-surface, period selector
 *   outline / tertiary-container / on-tertiary-container /
 *   on-surface-variant, headline + supporting text on-surface-variant).
 * - **input dialog wrapper**: androidx's `TimePickerDialog` surface carries
 *   `DialogTokens` (container color + extra-large shape agree; its
 *   tonalElevation is level0 while the hub's time-input container.elevation
 *   is level3) — the hub wins: the card applies the level-3 shadow. The
 *   dialog rows are the time family's own copies of the md.comp.dialog
 *   roles (`dialog.title`, `dialog.supportingText`, `dialog.scrim`), because
 *   a component token can only reference system roles, never another
 *   component's tree.
 * - **supporting-text error**: androidx `SupportingText` switches to
 *   `colorScheme.error` while invalid; the hub set publishes only the
 *   resting on-surface-variant row, so the error color is adopted (the
 *   range hint). The live-region Polite flag is a framework gap
 *   (notExposed.liveRegion), not a color row.
 * - **dial set**: container surface-container-high, clock dial
 *   surface-container-highest, labels on-primary (selected) /
 *   on-surface (unselected), selector handle/center/track primary,
 *   time-selector selected primary-container/on-primary-container and
 *   unselected surface-container-highest/on-surface, its separator
 *   on-surface, period selector tertiary-container /
 *   on-tertiary-container / transparent+on-surface-variant, outline.
 *   androidx's `TimePickerTokens` agrees on these rows.
 * - **dial text-color source**: androidx drives the field text through
 *   `timeSelectorContentColor(true)` (= on-primary-container, the SELECTED
 *   row) rather than `TimeFieldLabelTextColor`; the hub's explicit
 *   time-input-field.label-text.color row (on-surface, focus
 *   on-primary-container) wins.
 * - **dial period-selector size**: the dial set's 52×80 vertical form (not
 *   the input's 52×72) is geometry, kept in the JSON; the colors are the
 *   same rows.
 * - **vibrant**: the pinned hub is SILENT on the vibrant style (the word
 *   appears in none of its time-picker docs). Every vibrant color leaf is
 *   androidx's Expressive set, cited per row in the JSON and here:
 *   container surface-container, clock dial surface-container-lowest,
 *   labels unchanged (on-primary/on-surface), selector primary,
 *   time selectors both surface-container-lowest with the active label
 *   primary (not a primary-container fill), period selector
 *   primary-container/on-primary-container + surface-container-lowest /
 *   on-surface-variant + outline, input fields surface-container-lowest
 *   with primary focus text/border, error-container/error branches,
 *   separator on-surface, scroll field surface-container-lowest with
 *   outline content and on-surface selected content.
 * - **scroll set**: the standard branch reads the TimeScroll rows
 *   (surface-container-lowest / outline / on-surface), the same roles as
 *   vibrant.scroll but a separate override surface.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.time-picker.{container,headline,separator}
 *   md.comp.time-picker.field.{container,label,focus.container,
 *                                focus.outline,focus.label,hover.stateLayer}
 *   md.comp.time-picker.periodSelector.{outline,selected.container,
 *                                       selected.label,unselected.container,
 *                                       unselected.label,
 *                                       stateLayer.selected,
 *                                       stateLayer.unselected}
 *   md.comp.time-picker.supportingText.{color,error}
 *   md.comp.time-picker.dialog.{title,supportingText,scrim}
 *   md.comp.time-picker.scroll.{container,content,selectedContent}
 *   md.comp.time-picker.dial.container
 *   md.comp.time-picker.dial.clockDial.{container,selected,unselected,
 *                                        handle,center,track}
 *   md.comp.time-picker.dial.timeSelector.{selectedContainer,
 *                                          unselectedContainer,
 *                                          selectedLabel,unselectedLabel,
 *                                          separator}
 *   md.comp.time-picker.dial.periodSelector.{selectedContainer,
 *                                            unselectedContainer,outline,
 *                                            selectedLabel,unselectedLabel}
 *   md.comp.time-picker.dial.headline
 *   md.comp.time-picker.vibrant.container
 *   md.comp.time-picker.vibrant.clockDial.{container,selected,unselected}
 *   md.comp.time-picker.vibrant.selector
 *   md.comp.time-picker.vibrant.timeSelector.{selectedContainer,
 *                                             unselectedContainer,
 *                                             selectedLabel,unselectedLabel}
 *   md.comp.time-picker.vibrant.periodSelector.{selectedContainer,
 *                                               unselectedContainer,
 *                                               selectedLabel,
 *                                               unselectedLabel,outline}
 *   md.comp.time-picker.vibrant.input.{fieldContainer,fieldFocusContainer,
 *                                      fieldFocusOutline,fieldLabel,
 *                                      fieldFocusLabel,fieldErrorContainer,
 *                                      fieldErrorOutline,separator}
 *   md.comp.time-picker.vibrant.scroll.{container,content,selectedContent}
 */

import { defineComponentTokens, derive } from "../../foundation/component-tokens";
import type { ComponentTokenTree, Derive } from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import { withAlpha } from "../../foundation/theme";
import type { RoleName } from "../../foundation/theme";

/** A reference to a system color role. Returning the NODE (not its value) is
 * what keeps the token a live reference instead of a copied string. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<string> {
  return (md) => md.sys.color[role];
}

/** A system role at an opacity — a derivation, because it composes two
 * tokens (the dialog scrim: scrim @ 32%). */
function layer(role: RoleName, opacity: number): Derive<string> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/** `md.comp.time-picker.*` — the Time picker family's token definitions. */
export const TIME_PICKER_TOKENS = defineComponentTokens("time-picker", {
  // md.comp.time-input.container.color = surface-container-high (realized by
  // the dialog card, apiMapping.TimeInput).
  container: color("surfaceContainerHigh"),
  // md.comp.time-input.headline.color = on-surface-variant.
  headline: color("onSurfaceVariant"),
  field: {
    // md.comp.time-input.time-input-field.container.color.
    container: color("surfaceContainerHighest"),
    // time-input-field.label-text.color = on-surface.
    label: color("onSurface"),
    focus: {
      // focus.container.color = primary-container.
      container: color("primaryContainer"),
      // focus.outline.color = primary.
      outline: color("primary"),
      // focus.label-text.color = on-primary-container.
      label: color("onPrimaryContainer"),
    },
    hover: {
      // hover.state-layer.color = on-surface (the opacity rides
      // STATE_LAYER_OPACITY in the renderer).
      stateLayer: color("onSurface"),
    },
  },
  // time-input-field.separator.color = on-surface.
  separator: color("onSurface"),
  periodSelector: {
    // period-selector.outline.color = outline.
    outline: color("outline"),
    selected: {
      // selected.container.color = tertiary-container.
      container: color("tertiaryContainer"),
      // selected.label-text.color = on-tertiary-container.
      label: color("onTertiaryContainer"),
    },
    unselected: {
      // No unselected container row exists; androidx paints it transparent.
      container: null,
      // unselected.label-text.color = on-surface-variant.
      label: color("onSurfaceVariant"),
    },
    stateLayer: {
      // (selected|unselected).(hover|focus|pressed).state-layer.color equal
      // the rest label rows (the label color never changes per state).
      selected: color("onTertiaryContainer"),
      unselected: color("onSurfaceVariant"),
    },
  },
  supportingText: {
    // time-input-field.supporting-text.color = on-surface-variant.
    color: color("onSurfaceVariant"),
    // androidx SupportingText switches to colorScheme.error while invalid
    // (the hub publishes no error row) — adopted for the range hint.
    error: color("error"),
  },
  dialog: {
    // md.comp.dialog.headline.color via the dialog set; androidx's
    // TimePickerDialog title slot — the legacy time dialog already rendered
    // headline-small/on-surface.
    title: color("onSurface"),
    // The dialog set's supporting-text role, used by the legacy draft line
    // (behavior.quickPicks).
    supportingText: color("onSurfaceVariant"),
    // androidx ScrimTokens.ContainerColor (md.sys.color.scrim) at
    // ContainerOpacity 0.32; the time set has no scrim rows.
    scrim: layer("scrim", 0.32),
  },
  // androidx ScrollFieldDefaults for the standard branch (TS rows in the old
  // JSON): container surface-container-lowest, content outline, selected
  // content on-surface.
  scroll: {
    container: color("surfaceContainerLowest"),
    content: color("outline"),
    selectedContent: color("onSurface"),
  },
  dial: {
    // md.comp.time-picker.container.color = surface-container-high.
    container: color("surfaceContainerHigh"),
    clockDial: {
      // clock-dial.color = surface-container-highest.
      container: color("surfaceContainerHighest"),
      // clock-dial.selected.label-text.color = on-primary.
      selected: color("onPrimary"),
      // clock-dial.unselected.label-text.color = on-surface.
      unselected: color("onSurface"),
      // selector.handle.container.color = primary.
      handle: color("primary"),
      // selector.center.container.color = primary.
      center: color("primary"),
      // selector.track.container.color = primary.
      track: color("primary"),
    },
    timeSelector: {
      // time-selector.selected.container.color = primary-container.
      selectedContainer: color("primaryContainer"),
      // time-selector.unselected.container.color = surface-container-highest.
      unselectedContainer: color("surfaceContainerHighest"),
      // time-selector.selected.label-text.color = on-primary-container.
      selectedLabel: color("onPrimaryContainer"),
      // time-selector.unselected.label-text.color = on-surface.
      unselectedLabel: color("onSurface"),
      // time-selector.separator.color = on-surface.
      separator: color("onSurface"),
    },
    periodSelector: {
      // period-selector.selected.container.color = tertiary-container.
      selectedContainer: color("tertiaryContainer"),
      // No unselected container row exists; androidx paints it transparent.
      unselectedContainer: null,
      // period-selector.outline.color = outline.
      outline: color("outline"),
      // period-selector.selected.label-text.color = on-tertiary-container.
      selectedLabel: color("onTertiaryContainer"),
      // period-selector.unselected.label-text.color = on-surface-variant.
      unselectedLabel: color("onSurfaceVariant"),
    },
    // md.comp.time-picker.headline.color = on-surface-variant.
    headline: color("onSurfaceVariant"),
  },
  vibrant: {
    // HUB-SILENT: every leaf below is androidx Expressive (v0_210).
    // TimePickerDefaults.vibrantColors: containerColor = surface-container.
    container: color("surfaceContainer"),
    clockDial: {
      // vibrantColors: clockDialColor = surface-container-lowest.
      container: color("surfaceContainerLowest"),
      // The vibrant face keeps the standard label rows.
      selected: color("onPrimary"),
      unselected: color("onSurface"),
    },
    // vibrantColors: selectorColor = primary (unchanged from standard).
    selector: color("primary"),
    timeSelector: {
      // vibrantColors: both fields surface-container-lowest; the active
      // phase is marked by the primary label, not a container swap.
      selectedContainer: color("surfaceContainerLowest"),
      unselectedContainer: color("surfaceContainerLowest"),
      selectedLabel: color("primary"),
      unselectedLabel: color("onSurface"),
    },
    periodSelector: {
      // vibrantColors: selected primary-container, unselected
      // surface-container-lowest, border outline.
      selectedContainer: color("primaryContainer"),
      unselectedContainer: color("surfaceContainerLowest"),
      selectedLabel: color("onPrimaryContainer"),
      unselectedLabel: color("onSurfaceVariant"),
      outline: color("outline"),
    },
    input: {
      // TimeInputDefaults.vibrantColors -> OutlinedTextFieldDefaults.colors.
      fieldContainer: color("surfaceContainerLowest"),
      fieldFocusContainer: color("surfaceContainerLowest"),
      fieldFocusOutline: color("primary"),
      fieldLabel: color("onSurface"),
      fieldFocusLabel: color("primary"),
      fieldErrorContainer: color("errorContainer"),
      fieldErrorOutline: color("error"),
      // separator = TimeFieldSeparatorColor = on-surface.
      separator: color("onSurface"),
    },
    scroll: {
      // ScrollFieldDefaults.colors: container surface-container-lowest,
      // content outline, selected content on-surface.
      container: color("surfaceContainerLowest"),
      content: color("outline"),
      selectedContent: color("onSurface"),
    },
  },
});

/** The Time picker token tree's type (what ./time-picker's color resolvers
 * read). */
export type TimePickerTokenTree = ComponentTokenTree<typeof TIME_PICKER_TOKENS.def>;
