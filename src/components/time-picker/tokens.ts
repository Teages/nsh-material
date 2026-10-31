/**
 * The Time picker family's component tokens (md.comp.time-picker.* +
 * md.comp.time-input.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a
 * system role (`color("primaryContainer")` → `sys.color.*`, resolved in the
 * scope that reads the picker) or an explicit DERIVATION (`layer` → a role
 * at an opacity; the dialog scrim composes `scrim` at 32%).
 *
 * ## Leaf contracts
 *
 * The PUBLIC value contract is `TimePickerTokenContract` below, declared
 * BEFORE the defaults (`TIME_PICKER_TOKENS` is checked against it as
 * `ComponentDefaults<TimePickerTokenContract>`; the public type never comes
 * from `typeof TIME_PICKER_TOKENS`). Each leaf names its CONSUMED slot:
 * card/fill/outline and Text slots are `AnimatedColor` (an override may
 * supply an AnimatedNode — nsh animates View `backgroundColor`/`borderColor`
 * and a Text `color`), while the Canvas-painted dial leaves, the
 * `withAlpha`/`blend` state machinery (the period selector's hover
 * composite, the ripple, the disabled dims) and the `dim()`-composed rows
 * are `StaticColor`. Geometry,
 * elevation, motion, behavior and the transcribed-not-applied rows stay in
 * ./tokens.json; the applied color tables are not there any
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

import { derive } from "../../foundation/component-tokens";
import type { AnimatedColor, ComponentDefaults, ComponentTokenTree, Derive, StaticColor } from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import { withAlpha } from "../../foundation/theme";
import type { RoleName } from "../../foundation/theme";

/** A reference to a system color role. Returning the NODE (not its value) is
 * what keeps the token a live reference instead of a copied string. STATIC:
 * the dial face draws on a Canvas 2D context (fillStyle/strokeStyle), the
 * state layers and disabled dims go through `withAlpha`/`blend` (the period
 * selector's hover composite, the Android ripple color, `ripple.ink`), and
 * the selected/in-range fills feed that same composite — none of those slots
 * can animate. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<StaticColor> {
  return (md) => md.sys.color[role];
}

/** A reference whose consumed slot is a View `backgroundColor`/`borderColor`
 * or a Text `color` — nsh animates all three, so the node passes through
 * unchanged. */
function animatedColor(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/** A system role at an opacity — a derivation, because it composes two
 * tokens (the dialog scrim: scrim @ 32%). */
function layer(role: RoleName, opacity: number): Derive<StaticColor> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/** The hh/mm input field's contract: `container`/`label` are static (the
 * container is the hover `blend` input, the label the disabled `withAlpha`
 * dim), the FOCUS trio lands in View `backgroundColor`/`borderColor` and a
 * Text `color` (animated), and `hover.stateLayer` is `blend`ed. */
export interface TimePickerFieldContract {
  container: StaticColor;
  label: StaticColor;
  focus: {
    container: AnimatedColor;
    outline: AnimatedColor;
    label: AnimatedColor;
  };
  hover: {
    stateLayer: StaticColor;
  };
}

/** The input-mode AM/PM selector: containers/labels feed the hover/focus
 * `blend`, the halves' ink/`withAlpha` layers and the disabled dims (all
 * static); `unselected.container` has no hub row (`null` = transparent). */
export interface TimePickerPeriodSelectorContract {
  outline: StaticColor;
  selected: {
    container: StaticColor;
    label: StaticColor;
  };
  unselected: {
    container: StaticColor | null;
    label: StaticColor;
  };
  stateLayer: {
    selected: StaticColor;
    unselected: StaticColor;
  };
}

/** `supportingText`: `color` is `dim()`-composed on the dial (static);
 * `error` feeds only a Text `color` and the error field outline (animated). */
export interface TimePickerSupportingTextContract {
  color: StaticColor;
  error: AnimatedColor;
}

/** The dialog wrapper's own copies of the md.comp.dialog roles: the title
 * and draft line are Text `color`s; the scrim's only consumer is the scrim
 * View's `backgroundColor` (animated — the `layer(...)` DEFAULT does not
 * constrain the slot). */
export interface TimePickerDialogContract {
  title: AnimatedColor;
  supportingText: AnimatedColor;
  scrim: AnimatedColor;
}

/** The standard scroll-field branch: `container` is the ScrollField's View
 * background (animated); the row contents are `withAlpha`-projected when
 * disabled (static). */
export interface TimePickerScrollContract {
  container: AnimatedColor;
  content: StaticColor;
  selectedContent: StaticColor;
}

/** The dial face's Canvas-painted contract — every leaf is a JS 2D
 * `fillStyle`/`strokeStyle` (static); the selected/unselected labels are
 * also `dim()`-composed. */
export interface TimePickerClockDialContract {
  container: StaticColor;
  selected: StaticColor;
  unselected: StaticColor;
  handle: StaticColor;
  center: StaticColor;
  track: StaticColor;
}

/** The dial's hh/mm display fields: the two containers are View
 * backgrounds (animated); the labels and separator are `dim()`-composed
 * (static). */
export interface TimePickerTimeSelectorContract {
  selectedContainer: AnimatedColor;
  unselectedContainer: AnimatedColor;
  selectedLabel: StaticColor;
  unselectedLabel: StaticColor;
  separator: StaticColor;
}

/** The dial's AM/PM halves: containers are the hover/focus `blend` input,
 * labels are the halves' state-layer/ink colors and the disabled dim (all
 * static); no unselected container row exists (`null` = transparent). */
export interface TimePickerDialPeriodSelectorContract {
  selectedContainer: StaticColor;
  unselectedContainer: StaticColor | null;
  outline: StaticColor;
  selectedLabel: StaticColor;
  unselectedLabel: StaticColor;
}

/** The dial set: the card is a View background (animated); the clock face,
 * the display labels and the headline are Canvas-`fillStyle`/`dim()`
 * statics. */
export interface TimePickerDialContract {
  container: AnimatedColor;
  clockDial: TimePickerClockDialContract;
  timeSelector: TimePickerTimeSelectorContract;
  periodSelector: TimePickerDialPeriodSelectorContract;
  headline: StaticColor;
}

/** The vibrant clock face + selector: Canvas `fillStyle`/`strokeStyle`
 * paints (static; `selector` covers handle/center/track). */
export interface TimePickerVibrantClockDialContract {
  container: StaticColor;
  selected: StaticColor;
  unselected: StaticColor;
}

/** The vibrant display fields: View-background containers (animated),
 * `dim()`-composed labels (static). */
export interface TimePickerVibrantTimeSelectorContract {
  selectedContainer: AnimatedColor;
  unselectedContainer: AnimatedColor;
  selectedLabel: StaticColor;
  unselectedLabel: StaticColor;
}

/** The vibrant AM/PM halves: `blend` inputs and ink/`withAlpha` layers
 * (static). */
export interface TimePickerVibrantPeriodSelectorContract {
  selectedContainer: StaticColor;
  unselectedContainer: StaticColor;
  selectedLabel: StaticColor;
  unselectedLabel: StaticColor;
  outline: StaticColor;
}

/** The vibrant input fields: the hover `blend` input + disabled dim are
 * static; the focus/error fills, borders and focus label land in View
 * slots and a Text `color` (animated). */
export interface TimePickerVibrantInputContract {
  fieldContainer: StaticColor;
  fieldFocusContainer: AnimatedColor;
  fieldFocusOutline: AnimatedColor;
  fieldLabel: StaticColor;
  fieldFocusLabel: AnimatedColor;
  fieldErrorContainer: AnimatedColor;
  fieldErrorOutline: AnimatedColor;
  separator: StaticColor;
}

/** The vibrant scroll field: View-background container (animated),
 * `withAlpha`-projected contents (static). */
export interface TimePickerVibrantScrollContract {
  container: AnimatedColor;
  content: StaticColor;
  selectedContent: StaticColor;
}

/** The androidx Expressive vibrant set (hub-silent): same slot
 * classification as its standard counterparts. */
export interface TimePickerVibrantContract {
  container: AnimatedColor;
  clockDial: TimePickerVibrantClockDialContract;
  /** Canvas handle/center/track paint — static. */
  selector: StaticColor;
  timeSelector: TimePickerVibrantTimeSelectorContract;
  periodSelector: TimePickerVibrantPeriodSelectorContract;
  input: TimePickerVibrantInputContract;
  scroll: TimePickerVibrantScrollContract;
}

/** `md.comp.time-picker.*` — the Time picker family's PUBLIC value contract,
 * the single source for the component reads
 * (`useCompTokens<TimePickerTokenContract>`), the resolver trees
 * (`TimePickerTokenTree`, `timeInputColors`, `timePickerColors`), the app's
 * `md.comp.time-picker.*` and its overrides. Never derived from `typeof
 * TIME_PICKER_TOKENS`. */
export interface TimePickerTokenContract {
  /** The dialog card's View background. */
  container: AnimatedColor;
  /** The input family's headline row (a Text `color`; the rendered dial
   * label reads `dial.headline`). */
  headline: AnimatedColor;
  field: TimePickerFieldContract;
  /** The ":" separator — `dim()`-composed when disabled. */
  separator: StaticColor;
  periodSelector: TimePickerPeriodSelectorContract;
  supportingText: TimePickerSupportingTextContract;
  dialog: TimePickerDialogContract;
  scroll: TimePickerScrollContract;
  dial: TimePickerDialContract;
  vibrant: TimePickerVibrantContract;
}

/** `md.comp.time-picker.*` — the Time picker family's token definitions,
 * CHECKED against the contract above (a wrong or missing default is a
 * compile error). */
export const TIME_PICKER_TOKENS: ComponentDefaults<TimePickerTokenContract> = {
  // md.comp.time-input.container.color = surface-container-high (realized by
  // the dialog card, apiMapping.TimeInput) — the card View's background.
  container: animatedColor("surfaceContainerHigh"),
  // md.comp.time-input.headline.color = on-surface-variant — the input
  // family's headline row (the rendered label reads dial.headline; this
  // path stays the recorded time-input surface).
  headline: animatedColor("onSurfaceVariant"),
  field: {
    // md.comp.time-input.time-input-field.container.color — STATIC: it is
    // the input of the hover state composite (`blend`) as well as the fill.
    container: color("surfaceContainerHighest"),
    // time-input-field.label-text.color = on-surface — STATIC: disabled
    // dims it through `withAlpha`.
    label: color("onSurface"),
    focus: {
      // focus.container.color = primary-container — the focused fill.
      container: animatedColor("primaryContainer"),
      // focus.outline.color = primary — the focused border.
      outline: animatedColor("primary"),
      // focus.label-text.color = on-primary-container — the focused label.
      label: animatedColor("onPrimaryContainer"),
    },
    hover: {
      // hover.state-layer.color = on-surface — STATIC: `blend`ed into the
      // hover composite (the opacity rides STATE_LAYER_OPACITY).
      stateLayer: color("onSurface"),
    },
  },
  // time-input-field.separator.color = on-surface — STATIC: disabled dims it
  // through `withAlpha`.
  separator: color("onSurface"),
  periodSelector: {
    // period-selector.outline.color = outline — STATIC: disabled dims it
    // through `withAlpha` (border + divider).
    outline: color("outline"),
    selected: {
      // selected.container.color = tertiary-container — STATIC: the fill is
      // pre-blended into the hover/focus composite.
      container: color("tertiaryContainer"),
      // selected.label-text.color = on-tertiary-container — STATIC: this is
      // also the state-layer/ink color of the selected half (withAlpha,
      // ripple.ink, blend).
      label: color("onTertiaryContainer"),
    },
    unselected: {
      // No unselected container row exists; androidx paints it transparent.
      container: null,
      // unselected.label-text.color = on-surface-variant — STATIC: the
      // unselected half's state-layer/ink color and the disabled dim.
      label: color("onSurfaceVariant"),
    },
    stateLayer: {
      // (selected|unselected).(hover|focus|pressed).state-layer.color equal
      // the rest label rows (the label color never changes per state).
      // Recorded rows — the renderer reuses the label leaves for its layers;
      // no animated consumer exists, so they stay static.
      selected: color("onTertiaryContainer"),
      unselected: color("onSurfaceVariant"),
    },
  },
  supportingText: {
    // time-input-field.supporting-text.color = on-surface-variant — STATIC:
    // the dial dims it through `withAlpha` (dim()).
    color: color("onSurfaceVariant"),
    // androidx SupportingText switches to colorScheme.error while invalid
    // (the hub publishes no error row) — adopted for the range hint. It
    // feeds only a Text color and the error field outline (both animatable).
    error: animatedColor("error"),
  },
  dialog: {
    // md.comp.dialog.headline.color via the dialog set; androidx's
    // TimePickerDialog title slot — the legacy time dialog already rendered
    // headline-small/on-surface (Text color).
    title: animatedColor("onSurface"),
    // The dialog set's supporting-text role, used by the legacy draft line
    // (behavior.quickPicks) — a Text color.
    supportingText: animatedColor("onSurfaceVariant"),
    // androidx ScrimTokens.ContainerColor (md.sys.color.scrim) at
    // ContainerOpacity 0.32; the time set has no scrim rows (a `withAlpha`
    // derivation — static, the dialog ruling).
    scrim: layer("scrim", 0.32),
  },
  // androidx ScrollFieldDefaults for the standard branch (TS rows in the old
  // JSON): container surface-container-lowest — the ScrollField's container
  // color (a View background); content outline / selected content on-surface
  // — STATIC: the disabled projection feeds them through `withAlpha`.
  scroll: {
    container: animatedColor("surfaceContainerLowest"),
    content: color("outline"),
    selectedContent: color("onSurface"),
  },
  dial: {
    // md.comp.time-picker.container.color = surface-container-high — the
    // dial card View's background.
    container: animatedColor("surfaceContainerHigh"),
    clockDial: {
      // clock-dial.color = surface-container-highest — STATIC: the face is
      // painted on a Canvas 2D context (fillStyle).
      container: color("surfaceContainerHighest"),
      // clock-dial.selected.label-text.color = on-primary — STATIC: drawn
      // through dim() (`withAlpha` when disabled).
      selected: color("onPrimary"),
      // clock-dial.unselected.label-text.color = on-surface — STATIC: the
      // minute rim is pre-composited (`withAlpha`) and the toggle glyph
      // paints it on a Canvas.
      unselected: color("onSurface"),
      // selector.handle.container.color = primary — STATIC: Canvas fill.
      handle: color("primary"),
      // selector.center.container.color = primary — STATIC: Canvas fill.
      center: color("primary"),
      // selector.track.container.color = primary — STATIC: Canvas stroke.
      track: color("primary"),
    },
    timeSelector: {
      // time-selector.selected.container.color = primary-container — the
      // display field's View background.
      selectedContainer: animatedColor("primaryContainer"),
      // time-selector.unselected.container.color = surface-container-highest
      // — the display field's View background.
      unselectedContainer: animatedColor("surfaceContainerHighest"),
      // time-selector.selected.label-text.color = on-primary-container —
      // STATIC: dim() (`withAlpha` when disabled).
      selectedLabel: color("onPrimaryContainer"),
      // time-selector.unselected.label-text.color = on-surface — STATIC:
      // dim().
      unselectedLabel: color("onSurface"),
      // time-selector.separator.color = on-surface — STATIC: dim().
      separator: color("onSurface"),
    },
    periodSelector: {
      // period-selector.selected.container.color = tertiary-container —
      // STATIC: pre-blended into the hover/focus composite.
      selectedContainer: color("tertiaryContainer"),
      // No unselected container row exists; androidx paints it transparent.
      unselectedContainer: null,
      // period-selector.outline.color = outline — STATIC: withAlpha dim.
      outline: color("outline"),
      // period-selector.selected.label-text.color = on-tertiary-container —
      // STATIC: the selected half's state-layer/ink color too.
      selectedLabel: color("onTertiaryContainer"),
      // period-selector.unselected.label-text.color = on-surface-variant —
      // STATIC: the unselected half's layer + the disabled dim.
      unselectedLabel: color("onSurfaceVariant"),
    },
    // md.comp.time-picker.headline.color = on-surface-variant — STATIC:
    // dim().
    headline: color("onSurfaceVariant"),
  },
  vibrant: {
    // HUB-SILENT: every leaf below is androidx Expressive (v0_210).
    // TimePickerDefaults.vibrantColors: containerColor = surface-container —
    // the card View's background.
    container: animatedColor("surfaceContainer"),
    clockDial: {
      // vibrantColors: clockDialColor = surface-container-lowest — STATIC:
      // Canvas fill.
      container: color("surfaceContainerLowest"),
      // The vibrant face keeps the standard label rows — STATIC (dim/canvas).
      selected: color("onPrimary"),
      unselected: color("onSurface"),
    },
    // vibrantColors: selectorColor = primary (unchanged from standard) —
    // STATIC: Canvas handle/center/track.
    selector: color("primary"),
    timeSelector: {
      // vibrantColors: both fields surface-container-lowest; the active
      // phase is marked by the primary label, not a container swap — the
      // display fields' View backgrounds.
      selectedContainer: animatedColor("surfaceContainerLowest"),
      unselectedContainer: animatedColor("surfaceContainerLowest"),
      // STATIC: dim().
      selectedLabel: color("primary"),
      unselectedLabel: color("onSurface"),
    },
    periodSelector: {
      // vibrantColors: selected primary-container, unselected
      // surface-container-lowest — STATIC: the hover/focus blend input.
      selectedContainer: color("primaryContainer"),
      unselectedContainer: color("surfaceContainerLowest"),
      // STATIC: the halves' state-layer/ink colors and the withAlpha dim.
      selectedLabel: color("onPrimaryContainer"),
      unselectedLabel: color("onSurfaceVariant"),
      // STATIC: withAlpha dim.
      outline: color("outline"),
    },
    input: {
      // TimeInputDefaults.vibrantColors -> OutlinedTextFieldDefaults.colors.
      // STATIC: the hover blend input + the fill.
      fieldContainer: color("surfaceContainerLowest"),
      // The focused fill (a View background).
      fieldFocusContainer: animatedColor("surfaceContainerLowest"),
      // The focused border.
      fieldFocusOutline: animatedColor("primary"),
      // STATIC: the disabled withAlpha dim.
      fieldLabel: color("onSurface"),
      // The focused label's Text color.
      fieldFocusLabel: animatedColor("primary"),
      // The error fill (a View background).
      fieldErrorContainer: animatedColor("errorContainer"),
      // The error border.
      fieldErrorOutline: animatedColor("error"),
      // separator = TimeFieldSeparatorColor = on-surface — STATIC: the
      // withAlpha dim.
      separator: color("onSurface"),
    },
    scroll: {
      // ScrollFieldDefaults.colors: container surface-container-lowest —
      // the ScrollField's View background; content outline / selected
      // content on-surface — STATIC: the disabled withAlpha projection.
      container: animatedColor("surfaceContainerLowest"),
      content: color("outline"),
      selectedContent: color("onSurface"),
    },
  },
};

/** The Time picker token tree's type (what ./time-picker's color resolvers
 * read) — from the explicit contract, never inferred from the defaults'
 * narrow expressions. */
export type TimePickerTokenTree = ComponentTokenTree<TimePickerTokenContract>;
