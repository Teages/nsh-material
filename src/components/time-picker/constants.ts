/**
 * The time-picker family's non-token lengths and opacities: card padding, control targets, the
 * dialog's width/height floors and the platform gate for the ink fallback.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { TypeRole } from '../../foundation/token/keys'
import { platform } from 'nsh'

/** Android owns its ink (`android.ripple`); the ported ripple draws the other platforms'. */
export const IS_ANDROID = platform.os === 'android'

// ---------------------------------------------------------------------------
// Non-token lengths and opacities (hub measurements + androidx constants)
// ---------------------------------------------------------------------------

/** The card's content padding (hub measurements: 24dp on all sides). */
export const CARD_PADDING = 24
/** accessibility.md Targets: 48×48 for icon buttons, steppers and dial numbers. */
export const CONTROL_TARGET = 48
/** androidx PeriodTogglePaddingOld: the gap before the 12h period toggle. */
export const PERIOD_GAP = 12
/** androidx SupportLabelTop: the supporting text's gap under the fields. */
export const SUPPORTING_TEXT_TOP_GAP = 7
/** androidx TimePickerDialogLayout: the action row's spacing. */
export const DIALOG_ACTIONS_GAP = 8
/** No disabled rows exist in either source — the nsh projection. */
export const DISABLED_CONTENT_OPACITY = 0.38
export const DISABLED_OUTLINE_OPACITY = 0.12
/** androidx ClockDisplayBottomMargin / ClockFaceBottomMargin. */
export const DISPLAY_TO_DIAL_GAP = 36
/** androidx VibrantHorizontalTimePickerGap: the landscape display↔dial gap. */
export const HORIZONTAL_DIAL_GAP_VIBRANT = 52
/** androidx VibrantPeriodToggleLargePadding: the horizontal toggle's top gap. */
export const HORIZONTAL_PERIOD_GAP = 16
export const DIAL_BOTTOM_MARGIN = 24
/** The TimeScroll wheel's label row (androidx ScrollFieldDefaults). */
export const SCROLL_LABEL_TYPE_ROLE: TypeRole = 'displayLarge'

/**
 * The card width floor: the 12h fields row (280dp of content) plus the card's 48dp padding
 * is exactly 328 — the official container width is dynamic above it.
 */
export const CARD_MIN_WIDTH = 328

/**
 * The dialog's dial needs the 256dp face plus the card chrome — the docs publish no number
 * (§Adaptive design only says "when there isn't enough vertical real estate"). Derived from
 * the rows: the portrait form is ~680pt tall, the landscape form ~540. Below its form's
 * threshold the dialog falls back to the input picker (§Density: never density on the dial).
 */
export const DIALOG_DIAL_MIN_PORTRAIT = 680
export const DIALOG_DIAL_MIN_LANDSCAPE = 540
