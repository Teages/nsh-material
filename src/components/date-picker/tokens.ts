/**
 * The Date Picker family's component tokens (md.comp.date-picker.*; the
 * modal-input set is grouped under `modalInput` because this component owns
 * it — the hub's own path is md.comp.date-input.modal).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a
 * system role (`color("surfaceContainerHigh")` → `sys.color.surfaceContainerHigh`,
 * resolved in the scope that reads the picker) or an explicit DERIVATION
 * (`layer("onSurface", 0.38)` → the disabled/outside-month labels;
 * `scrim` at 0.32). Leaf contracts: the PUBLIC value contract is
 * `DatePickerTokenContract` / `DatePickerDayTokenContract` below (declared
 * before the defaults; `DATE_PICKER_TOKENS` is checked against them). Leaves
 * that land on a View `backgroundColor`/`borderColor` or a Text `color` use
 * `AnimatedColor` — an override may supply an AnimatedNode (nsh animates
 * those fields), and the DISABLED/OUTSIDE-MONTH labels and the SCRIM are
 * included: their `layer()`/`derive()` defaults are resolved values, not slot
 * constraints, and their only consumers are the label Text `color` and the
 * scrim View `backgroundColor`. Leaves that feed `withAlpha`/`blend`/the
 * ripple state machinery — the day state layers and the selected fill — stay
 * `StaticColor`. Geometry (360 widths, 456/524 heights, 64/120 headers,
 * 48/40/40 day sizes, paddings, shapes), typescales, elevation, motion and
 * behavior stay in ./tokens.json; the applied color columns are not in the
 * JSON any more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the hub `components/date-pickers/specs.md` snapshot
 * (2026-05-18: md.comp.date-picker.docked = 96 rows, md.comp.date-picker.modal
 * = 111 rows, md.comp.date-input.modal = 22 rows) and cross-checked against
 * androidx material3 `DatePicker.kt` + `DatePickerDialog.kt` +
 * `tokens/DatePickerModalTokens.kt` + `tokens/DateInputModalTokens.kt`
 * (v0_210). The hub wins on conflicts; the hub-vs-androidx deltas recorded in
 * the old JSON's color/source columns are kept here:
 *
 * - **container / modalInput container**: `surfaceContainerHigh` (androidx
 *   DatePickerModalTokens.ContainerColor agrees). The deprecated
 *   surface-tint-layer row is transcribed-not-applied (the JSON's
 *   `deprecated.surfaceTint`).
 * - **day grid rows**: the docked and modal sets AGREE row-for-row —
 *   unselected on-surface, today primary (+ 1dp primary outline), selected
 *   primary/on-primary, state layers on-surface-variant / primary /
 *   on-primary (androidx DateUnselectedLabelTextColor, DateToday*,
 *   DateSelected*, DateStateLayer* agree). The outline WIDTH (1) stays in the
 *   JSON; only its color is a token.
 * - **outside-month labels**: on-surface @0.38 — DOCKED SET ONLY. androidx
 *   DatePicker.kt renders out-of-month days in-composite (no token
 *   distinction); the hub docked row wins, as recorded in
 *   JSON `androidxDelta.outsideMonth`. The modal set has no such row (blank
 *   slots), and it shares this namespace's token for the docked grid only.
 * - **disabled day labels**: NEITHER set publishes disabled day rows — the
 *   generic foundation default (on-surface @0.38, JSON `day.disabled`)
 *   applies; the same 0.38 derivation serves the outside-month row.
 * - **docked month label**: on-surface-variant — the docked menu-button
 *   label-text rows (the label IS the hub's month menu button minus the
 *   dropdown). The menu-button state-layer/disabled/icon rows are captured
 *   NOT applied in the JSON: there is no menu button to interact with.
 * - **modal header**: headline and supporting text on-surface-variant
 *   (androidx HeaderHeadlineColor / HeaderSupportingTextColor agree); the
 *   divider is outline-variant per the md.comp.divider replacement (the R10
 *   Dialog ruling; neither set defines divider rows).
 * - **scrim**: neither date set defines scrim rows — androidx
 *   ScrimDefaults (md.sys.color.scrim @0.32), the drawer/dialog ruling.
 * - **modalInput header**: the date-input set's headline/supporting rows
 *   agree with the modal set's (on-surface-variant); androidx
 *   DateInputModalTokens agrees.
 * - **tonal elevation**: androidx DatePickerDefaults.TonalElevation =
 *   Level0 — no color token to reconcile (the surface-container-high role
 *   carries the tint); recorded in JSON `androidxDelta.tonalElevation`.
 * - **docked token file**: androidx ships NO docked date-picker token file in
 *   the snapshot, so the docked color rows are hub-only evidence
 *   (JSON `androidxDelta.dockedTokens`) — no conflict.
 * - **non-color deltas** (recorded in the JSON, unchanged here): modal
 *   container height 524dp (hub) vs androidx 568dp
 *   (`androidxDelta.containerHeight`); header paddings are androidx private
 *   layout constants (`androidxDelta.headerPaddings`).
 *
 * ## Paths (the override keys)
 *
 *   md.comp.date-picker.container
 *   md.comp.date-picker.docked.menuButton.label
 *   md.comp.date-picker.modal.header.{headline,supporting}
 *   md.comp.date-picker.modal.divider
 *   md.comp.date-picker.day.{unselected,today,selected}.{content,stateLayer}
 *   md.comp.date-picker.day.today.outline
 *   md.comp.date-picker.day.selected.container
 *   md.comp.date-picker.day.disabled.content
 *   md.comp.date-picker.day.outsideMonth.content
 *   md.comp.date-picker.weekdays
 *   md.comp.date-picker.scrim
 *   md.comp.date-picker.modalInput.container
 *   md.comp.date-picker.modalInput.header.{headline,supporting}
 *
 * The day grid's state groups mirror ./date-range-picker-tokens' `day`
 * groups (unselected / today / selected / disabled) so the two calendars
 * stay consistent; the range grid adds its `inRange` group.
 */

import { derive } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenTree,
  Derive,
  StaticColor,
} from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import { withAlpha } from "../../foundation/theme";
import type { RoleName } from "../../foundation/theme";

/** The day grid's PUBLIC value contract (the override surface of
 * `md.comp.date-picker.day.*`). Declared BEFORE the defaults; see the
 * header's leaf-contracts note for the per-slot classification. */
export interface DatePickerDayTokenContract {
  unselected: {
    /** The day label's Text `color` (its only consumer). */
    content: AnimatedColor;
    /** Static: `withAlpha` (the Android ripple color), the ripple ink and
     * the pre-blended hover/focus `blend(...)` composite. */
    stateLayer: StaticColor;
  };
  today: {
    /** The today label's Text `color`. */
    content: AnimatedColor;
    /** The today ring's View `borderColor` (its only consumer). */
    outline: AnimatedColor;
    /** Static: the same `withAlpha`/ink/`blend` consumers. */
    stateLayer: StaticColor;
  };
  selected: {
    /** Static: the selected fill is also pre-blended into the hover/focus
     * state composite (DayCell's `blend`) — a mixed leaf stays static. */
    container: StaticColor;
    /** The selected label's Text `color`. */
    content: AnimatedColor;
    /** Static: the same `withAlpha`/ink/`blend` consumers. */
    stateLayer: StaticColor;
  };
  disabled: {
    /** The disabled label's Text `color` (its only consumer — the
     * `layer()` default is the resolved value, not a slot constraint). */
    content: AnimatedColor;
  };
  outsideMonth: {
    /** The outside-month label's Text `color` (same ruling as the disabled
     * row). */
    content: AnimatedColor;
  };
}

/** `md.comp.date-picker.*` — the Date Picker family's PUBLIC value
 * contract, declared BEFORE its defaults. The single source for the
 * component read (`useCompTokens<DatePickerTokenContract>`), the resolver
 * tree (`DatePickerTokenTree`), the app's `md.comp.date-picker.*` and its
 * overrides; the defaults below are CHECKED against it, never inferred back
 * from `typeof DATE_PICKER_TOKENS`. */
export interface DatePickerTokenContract {
  /** Both surfaces' card fill → View `backgroundColor` (its only
   * consumer). */
  container: AnimatedColor;
  docked: {
    menuButton: {
      /** The month label → Text `color` (the dropdown/state-layer/disabled
       * menu rows are captured not-applied). */
      label: AnimatedColor;
    };
  };
  modal: {
    header: {
      /** The modal headline → Text `color`. */
      headline: AnimatedColor;
      /** The modal supporting text → Text `color`. */
      supporting: AnimatedColor;
    };
    /** The modal anatomy's divider → View `backgroundColor` only. */
    divider: AnimatedColor;
  };
  /** The day grid both pickers share (see `DatePickerDayTokenContract`). */
  day: DatePickerDayTokenContract;
  /** The weekday header row → Text `color` (its only consumer). */
  weekdays: AnimatedColor;
  /** The dialog scrim → View `backgroundColor` only (the `withAlpha`
   * happens in the DEFAULT, so an override may supply an AnimatedNode —
   * e.g. an animated scrim fade). */
  scrim: AnimatedColor;
  modalInput: {
    /** The input dialog's card fill → View `backgroundColor` only. */
    container: AnimatedColor;
    header: {
      /** The input headline → Text `color`. */
      headline: AnimatedColor;
      /** The input supporting text → Text `color`. */
      supporting: AnimatedColor;
    };
  };
}

/** A reference to a system color role. Returning the NODE (not its value) is
 * what keeps the token a live reference instead of a copied string. STATIC:
 * the day state layers go through `withAlpha` (the Android ripple color),
 * `ripple.ink` and the pre-blended hover/focus composite (`blend`), and the
 * selected fill feeds that same composite — none of those slots can animate. */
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
 * tokens (the disabled and outside-month labels: on-surface @0.38). */
function layer(role: RoleName, opacity: number): Derive<StaticColor> {
  return derive((md) => withAlpha(md.sys.color[role](), opacity));
}

/** `md.comp.date-picker.*` — the Date Picker family's token definitions,
 * CHECKED against the contract above (a wrong or missing default is a
 * compile error; the public type never comes from `typeof
 * DATE_PICKER_TOKENS`). */
export const DATE_PICKER_TOKENS: ComponentDefaults<DatePickerTokenContract> = {
  // Both surfaces rest on surface-container-high (androidx agrees). The
  // docked card, the modal card and the input card draw it on Views.
  container: animatedColor("surfaceContainerHigh"),
  docked: {
    // The month label rides the docked menu-button label-text rows; the
    // dropdown/state-layer/disabled menu rows are captured not-applied.
    menuButton: {
      label: animatedColor("onSurfaceVariant"),
    },
  },
  modal: {
    header: {
      // androidx HeaderHeadlineColor / HeaderSupportingTextColor agree.
      headline: animatedColor("onSurfaceVariant"),
      supporting: animatedColor("onSurfaceVariant"),
    },
    // The modal anatomy's Divider redirects to md.comp.divider.color.
    divider: animatedColor("outlineVariant"),
  },
  // The docked and modal date sets AGREE on every day row (androidx agrees);
  // only the container size differs (JSON day.dateSize) and only the docked
  // grid renders outside-month labels.
  day: {
    unselected: {
      content: animatedColor("onSurface"),
      stateLayer: color("onSurfaceVariant"),
    },
    today: {
      content: animatedColor("primary"),
      outline: animatedColor("primary"),
      stateLayer: color("primary"),
    },
    selected: {
      // STATIC: the selected fill is also pre-blended into the hover/focus
      // state composite (DayCell's `blend`), so the leaf cannot animate.
      container: color("primary"),
      content: animatedColor("onPrimary"),
      stateLayer: color("onPrimary"),
    },
    // Neither set publishes disabled day rows — the md.sys.state foundation
    // default (on-surface @0.38) applies.
    disabled: {
      content: layer("onSurface", 0.38),
    },
    // Docked-set-only row: on-surface @0.38 (androidx renders them
    // in-composite — the hub wins, JSON androidxDelta.outsideMonth).
    outsideMonth: {
      content: layer("onSurface", 0.38),
    },
  },
  weekdays: animatedColor("onSurface"),
  // Neither date set defines scrim rows — androidx ScrimDefaults.
  scrim: derive((md) => withAlpha(md.sys.color.scrim(), 0.32)),
  modalInput: {
    container: animatedColor("surfaceContainerHigh"),
    header: {
      // The date-input header rows agree with the modal set's.
      headline: animatedColor("onSurfaceVariant"),
      supporting: animatedColor("onSurfaceVariant"),
    },
  },
};

/** The Date Picker token tree's type (what ./date-picker's color resolvers
 * read) — from the explicit contract, never inferred from the defaults'
 * narrow expressions. */
export type DatePickerTokenTree = ComponentTokenTree<DatePickerTokenContract>;
