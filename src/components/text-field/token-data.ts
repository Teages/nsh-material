/**
 * TextField design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.filled-text-field + md.comp.outlined-text-field — the NON-TOKEN columns and recorded notes. Every token row from the hub's two tables now lives in src/components/text-field/tokens.ts as an addressable component-token leaf (comp.filledTextField.* / comp.outlinedTextField.*): colors, opacities, container height/shape, icon sizes, outline widths, active-indicator heights, state-layer opacities and all typography columns. This file keeps only provenance, deprecated rows, notExposed rows, and the non-token layout measurements (paddings/gaps/float arithmetic) the renderer derives from. Both sets are transcribed from the hub components/text-fields/specs.md snapshot (lastmod 2026-05-18) and cross-checked against androidx material3 tokens/FilledTextFieldTokens.kt (v0_210) + tokens/OutlinedTextFieldTokens.kt (v0_103) + TextField.kt / OutlinedTextField.kt / internal/TextFieldImpl.kt. The hub carries NO Expressive rename/re-ladder for text fields (one size) and NO pressed rows — a text field interacts by FOCUS, not press.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

/** The shape every row of this family's design data must keep. */
interface TextFieldTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  tokenSets: {
    filled: {
      hub: string
      namespace: string
      registrationKey: string
      definition: string
      rows: number
    }
    outlined: {
      hub: string
      namespace: string
      registrationKey: string
      definition: string
      rows: number
    }
  }
  apiMapping: {
    '$comment': string
    'variant': string
    'label': string
    'leadingIcon/trailingIcon': string
    'prefix/suffix': string
    'maxChars': string
    'multiline': string
    'error': string
    'disabled': string
    'inputRef/autoFocus': string
    'noDense': string
    'noTextareaFixedHeight': string
  }
  geometry: {
    $comment: string
    icons: {
      source: string
      hPaddingNoIcons: number
      hPaddingWithIcons: number
      iconTextGap: number
    }
    vertical: {
      $comment: string
      source: string
      containerVerticalPadding: number
      labelIdleShift: number
      labelIdleShiftDerivation: string
      rowIdleShift: number
      rowIdleShiftDerivation: string
    }
    supporting: {
      source: string
      topPadding: number
      counterGap: number
      hPadding: number
      hPaddingNote: string
      typescale: string
    }
    outlinedPopulatedLabelHPadding: {
      value: number
      source: string
      status: string
      mechanism: string
    }
    labelFloatShift: {
      value: number
      derivation: string
    }
  }
  notExposed: {
    $comment: string
    dense: {
      source: string
      whyNotExposed: string
    }
    textareaFixedHeight: {
      source: string
      whyNotExposed: string
    }
    borderNotch: {
      source: string
      status: string
      residualDelta: string
    }
    focusIndicatorThickness: {
      source: string
      status: string
      outlinedSibling: string
    }
    errorLiveAnnouncement: {
      source: string
      whyNotExposed: string
    }
    disabledPrefixSuffix: {
      source: string
      status: string
    }
    disabledPlaceholderCaret: {
      source: string
      status: string
    }
    errorContainer: {
      source: string
      status: string
    }
  }
  behavior: {
    $comment: string
    precedence: {
      rule: string
      source: string
    }
    target: string
    keyboard: string
    labelRules: string
    floating: string
    errorSemantics: string
    counterSemantics: string
    supportingSemantics: string
    prefixSuffixSemantics: string
    counterNotBlocking: string
    notch: string
    prefixSuffixSpacing: string
    trailingInteractiveIcons: string
  }
  motion: {
    $comment: string
    labelFloat: string
    colorTransitions: string
    pressedFeedback: string
  }
}

/** `text-field` design data — values transcribed with their sources in the records below. */
export const TEXT_FIELD_TOKEN_DATA = {
  $comment: 'md.comp.filled-text-field + md.comp.outlined-text-field — the NON-TOKEN columns and recorded notes. Every token row from the hub\'s two tables now lives in src/components/text-field/tokens.ts as an addressable component-token leaf (comp.filledTextField.* / comp.outlinedTextField.*): colors, opacities, container height/shape, icon sizes, outline widths, active-indicator heights, state-layer opacities and all typography columns. This file keeps only provenance, deprecated rows, notExposed rows, and the non-token layout measurements (paddings/gaps/float arithmetic) the renderer derives from. Both sets are transcribed from the hub components/text-fields/specs.md snapshot (lastmod 2026-05-18) and cross-checked against androidx material3 tokens/FilledTextFieldTokens.kt (v0_210) + tokens/OutlinedTextFieldTokens.kt (v0_103) + TextField.kt / OutlinedTextField.kt / internal/TextFieldImpl.kt. The hub carries NO Expressive rename/re-ladder for text fields (one size) and NO pressed rows — a text field interacts by FOCUS, not press.',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/text-fields/specs.md — the md.comp.filled-text-field (89 tokens) and md.comp.outlined-text-field (84 tokens) tables plus the two measurements tables and configuration/anatomy sections; guidelines.md; accessibility.md',
    androidx: 'androidx-material3 tokens/FilledTextFieldTokens.kt (VERSION v0_210) + tokens/OutlinedTextFieldTokens.kt (VERSION v0_103) + TextField.kt + OutlinedTextField.kt + internal/TextFieldImpl.kt (colors.*Color(enabled, isError, focused) precedence, animateBorderStrokeAsState thickness rule, defaultErrorSemantics) + TextFieldDefaults.kt (MinHeight 56dp, UnfocusedBorderThickness 1dp, FocusedBorderThickness 2dp)',
  },
  tokenSets: {
    filled: {
      hub: 'md.comp.filled-text-field',
      namespace: 'comp.filledTextField',
      registrationKey: 'filledTextField',
      definition: 'src/components/text-field/tokens.ts FILLED_TEXT_FIELD_TOKENS',
      rows: 89,
    },
    outlined: {
      hub: 'md.comp.outlined-text-field',
      namespace: 'comp.outlinedTextField',
      registrationKey: 'outlinedTextField',
      definition: 'src/components/text-field/tokens.ts OUTLINED_TEXT_FIELD_TOKENS',
      rows: 84,
    },
  },
  apiMapping: {
    '$comment': 'the pre-rebuild API (variant/label/accessibilityLabel/value/onChange/placeholder/leadingIcon/trailingIcon/error/disabled/inputRef/autoFocus/supportingText/class/style/testID) stays; the rest is additive following the Button precedents.',
    'variant': '"outlined" (default) | "filled" — selects the hub token namespace (comp.outlinedTextField / comp.filledTextField); unchanged',
    'label': 'floating label — hub guidelines: \'Every text field should have a label\', always visible, centered while idle, resting IN the outlined border\'s notch once focused/populated (label-text vs label-text.populated rows; the notch is Canvas-drawn — see behavior.notch)',
    'leadingIcon/trailingIcon': 'an icon NAME from ./icon (rendered at the hub leading-icon.size / trailing-icon.size row in the per-state icon colors) or a JSX element (caller owns size/color; the legacy contract, kept)',
    'prefix/suffix': 'hub input-text.prefix.color / input-text.suffix.color rows + guidelines \'Prefix text\' / \'Suffix text\'',
    'maxChars': 'character counter (measurements: \'Padding between supporting text and character counter\'; accessibility: the counter\'s label is \'character count\'). VISUAL ONLY: the counter shows \'n / max\' but does not block input — androidx leaves the counter to the caller and specifies no length filter; nsh Input.maxLength would truncate and is NOT set',
    'multiline': 'hub multi-line configuration: \'Multi-line text fields grow to accommodate multiple lines of text\'. Rides nsh Input.multiline; the hub\'s dynamic-height note removed the fixed container height for exactly this reason (container.height is applied as a MINIMUM)',
    'error': 'hub error / error.focus / error.hover rows — the error.hover on-error-container rows and the focused-error caret are new data',
    'disabled': 'blocks edits and focus and applies the disabled color+opacity rows (Input disabled+readonly); the disabled opacity rows stay independent leaves and the renderer composes withAlpha(color, opacity) at the consuming site',
    'inputRef/autoFocus': 'the base Input\'s ref/autoFocus forwarded (focus()/blur() imperative, forms-and-keyboard.md) — unchanged',
    'noDense': 'NO dense configuration is exposed: the hub token table defines no dense rows and no dense measurements (recorded under notExposed.dense)',
    'noTextareaFixedHeight': 'the hub\'s text-area configuration has NO geometry rows to transcribe (the fixed-height token was REMOVED from the table); only the multi-line growing form is exposed (recorded under notExposed.textareaFixedHeight)',
  },
  geometry: {
    $comment: 'non-token measurements from the hub\'s two tables. Token rows (container 56dp height and shape, icon 24dp sizes, outline/indicator widths, typography) are NOT duplicated here — they live in ./tokens.ts.',
    icons: {
      source: 'measurements \'Left/right padding without icons 16dp\', \'Left/right padding with icons 12dp\', \'Padding between icons and text 16dp\' (both tables agree); the 24dp icon SIZE is the leading-icon.size / trailing-icon.size token rows',
      hPaddingNoIcons: 16,
      hPaddingWithIcons: 12,
      iconTextGap: 16,
    },
    vertical: {
      $comment: 'the floating-label arithmetic: the container\'s 56dp token splits as 8 top padding + 16 (the floated label\'s body-small line, the label-text.populated.line-height token) + 24 (the input\'s body-large line-height token) + 8 bottom padding = 56 exactly. The measurements table pins \'Top/bottom padding 8dp\' (filled table); the label slot height is read from the token row.',
      source: 'filled measurements \'Top/bottom padding 8dp\' + label-text.populated.line-height token + input-text.line-height token',
      containerVerticalPadding: 8,
      labelIdleShift: 12,
      labelIdleShiftDerivation: 'layout constant, not a token: centers the idle label slot in the 56dp box — (56 − 16)/2 − 8 = 12',
      rowIdleShift: 8,
      rowIdleShiftDerivation: 'the label slot sits permanently in flow, so the input row counter-shifts by slot/2 while idle and both rests (idle centered, floated 8+16+24+8) land at the exact pre-animation layout',
    },
    supporting: {
      source: 'both measurements tables: \'Supporting text and character counter top padding 4dp\' + \'Padding between supporting text and character counter 16dp\'',
      topPadding: 4,
      counterGap: 16,
      hPadding: 16,
      hPaddingNote: 'applied as the container\'s 16dp no-icon content padding, constant — androidx aligns the supporting row to the input\'s leading edge inside the decoration box (which shifts with icons); the per-icon shift is not tracked (recorded simplification)',
      typescale: 'supporting-text.* = body-small (both token sets; the typography columns are token rows)',
    },
    outlinedPopulatedLabelHPadding: {
      value: 4,
      source: 'outlined measurements \'Left/right padding populated label text 4dp\'',
      status: 'applied — the floated label rests IN the border notch (see notExposed.borderNotch): the notch pads the label by 4dp on each side (androidx OutlinedTextFieldInnerPadding = 4.dp, OutlinedTextField.kt:620) so the label text aligns with the input text at the content padding',
      mechanism: 'notchGeometry(…) in text-field.tsx: gapStart = contentPadding − 4dp (clamped at 0), gapEnd = gapStart + measured label width + 2×4dp (clamped at the field width) — the androidx outlineCutout clip rect',
    },
    labelFloatShift: {
      value: -16,
      derivation: 'the floated label STRADDLES the border: its body-small line (the label-text.populated.line-height token, 16) centers on the top edge, so the in-flow slot (8..24 after the 8dp top padding) translates −16 → −8..8; the idle shift stays +12',
    },
  },
  notExposed: {
    $comment: 'official rows/configurations with no consumed slot in this renderer — recorded rather than deleted.',
    dense: {
      source: 'the component-catalog sketch lists mention dense configurations; the hub token table and measurements define NO dense rows for either token set',
      whyNotExposed: 'nothing to transcribe — no dense data exists in the authoritative snapshot',
    },
    textareaFixedHeight: {
      source: 'guidelines \'Input text\': \'Text areas are fixed-height fields\'; the token table\'s container.height note explicitly removed the fixed-height token',
      whyNotExposed: 'no fixed-height geometry rows exist; only the growing multi-line form is exposed (apiMapping.multiline). A fixed-height text area is a caller constraint (a style height on the field) until transcribed data exists',
    },
    borderNotch: {
      source: 'outlined measurements \'Left/right padding populated label text 4dp\' + anatomy \'Label text in populated field\' (the label rests in a NOTCH cut out of the border)',
      status: 'implemented — the outline is a CANVAS-DRAWN segmented path, so the notch is a gap in the recorded path. The label Text\'s onLayout measures its advance width; the draw records the rounded-rect outline from the gap\'s trailing edge clockwise back to its leading edge (gapStart = content padding − 4dp, gapEnd = gapStart + labelWidth + 8dp), with the sweep driven by the float spring as CanvasNumber nodes. Androidx mechanism match: Modifier.outlineCutout clips the border with a rect of the measured label size ± 4dp (OutlinedTextField.kt:588-621)',
      residualDelta: 'the gap sweeps open anchored at its leading edge while the label rises (androidx clips statically; material-web animates the notch with the label — the leading-edge anchor approximates that). No other visual difference from the hub\'s notch',
    },
    focusIndicatorThickness: {
      source: 'md.comp.filled-text-field.focus.active-indicator.thickness = md.sys.state.focus-indicator.thickness',
      status: 'CONSUMED override path, null default: the row is pinned null by both snapshots, so the explicit focus.activeIndicator.height = 2dp row is what the renderer draws and NO number is invented. An explicit assignment (the sys row or the component leaf) wins — the resolver reads thickness() and only falls back to the height row when it is null, so the pinned default is not an unread leaf (textFieldColors\' focused indicatorHeight; the suite drives both assignments)',
      outlinedSibling: 'the OUTLINED set\'s focus.indicator.outline.* rows are marked \'Deprecating - instead use focus outline tokens\' and are NOT published: the redirect is the applied focus.outline.width row (3dp focused / 1dp rest, the androidx FocusedBorderThickness/UnfocusedBorderThickness pair)',
    },
    errorLiveAnnouncement: {
      source: 'androidx defaultErrorSemantics: `if (isError) semantics { error(defaultErrorMessage) }` (internal/TextFieldImpl.kt); hub accessibility.md: \'When there is an error, "alert" is applied to the role and the error message to the text label\'',
      whyNotExposed: 'nsh AccessibilityState carries disabled/selected/checked/busy/expanded only — no alert/live-region channel. The error is expressed visually (error rows) and through the supporting text\'s accessibilityLabel; the semantic error() announcement is a RECORDED GAP',
    },
    disabledPrefixSuffix: {
      source: 'the hub publishes input-text.prefix.color / input-text.suffix.color ONLY in the enabled group; neither set prints disabled prefix/suffix rows',
      status: 'the disabled field borrows the disabled.input-text color+opacity pair for prefix and suffix (renderer composes withAlpha) — a carried-row borrow, not an invented token',
    },
    disabledPlaceholderCaret: {
      source: 'the hub publishes input-text.placeholder.color and caret.color only in the enabled group',
      status: 'the enabled rows carry in the disabled state — the placeholder keeps its enabled color and the caret never shows while disabled',
    },
    errorContainer: {
      source: 'the filled set has NO error.container row; the outlined set exposes no container color at all',
      status: 'the enabled fill / transparent container carries in every error group',
    },
  },
  behavior: {
    $comment: 'behavior facts from the hub guidelines + accessibility pages and androidx wiring; the hub\'s token tables leave these silent.',
    precedence: {
      rule: 'disabled > error(focused ? error.focus : hovered ? error.hover : error) > focus > hover > rest',
      source: 'androidx TextFieldColors.indicatorColor/labelColor/placeholderColor(…) when-order — \'!enabled -> disabled, isError -> error, focused -> focused, else rest\' (TextFieldDefaults.kt) — with the hub\'s dedicated error.focus./error.hover. groups refining error+interaction. Disabled beats error: no disabled+error rows exist. Focus rows beat hover rows when both are active (M3 state precedence).',
    },
    target: 'both measurements tables: \'Target size 56dp\' — the container IS the target (minHeight 56 ≥ the 48dp sys minTouchTarget); no hitSlop needed (it is an input, not a press host)',
    keyboard: 'accessibility.md keyboard table: \'Tab — Focus lands on (non-disabled) text field\'; the nsh Input participates in tab focus natively; disabled fields cannot take focus (Input disabled)',
    labelRules: 'guidelines \'Label text\': every text field should have a label; label text is aligned with the input text and ALWAYS visible (centered while idle, resting near the top once focused/populated); not truncated, never multiple lines',
    floating: 'the label floats when the field is focused OR populated (value non-empty) — the hub anatomy distinguishes \'Label text in empty field\' (centered) from \'Label text in populated field\' (top), and focus shows the populated form (androidx InputPhase.Focused floats the label); populated = the label-text.populated body-small rows',
    errorSemantics: 'accessibility.md: an error applies \'alert\' to the role and the error message to the text label; with both supporting text and error text, the label reads the supporting text FIRST then the error. The alert channel is a recorded gap (notExposed.errorLiveAnnouncement); the caller composes supportingText = supporting + error message',
    // The hub's counter template below is literal data, not an interpolation.
    // eslint-disable-next-line no-template-curly-in-string
    counterSemantics: 'accessibility.md: the counter\'s accessibility label clarifies how many characters may be entered and should include \'character count\' — rendered as `character count ${count} of ${maxChars}`',
    supportingSemantics: 'accessibility.md: \'The text displayed in the supporting text is also used for its accessibility label\' — the visible Text is the label; nothing extra is set',
    prefixSuffixSemantics: 'accessibility.md: the prefix/suffix accessibility label needs a unique identity (\'the currency name for a currency symbol prefix\') — rendered as visible Text carrying its own content',
    counterNotBlocking: 'the counter does not cap input: androidx composes the counter in the caller (no filter) and the hub specifies no blocking row; nsh Input.maxLength would truncate and is NOT set — maxChars is display-only',
    notch: 'the outlined floated label rests in the border notch: the outline is a Canvas-drawn path with a measured gap (the label\'s onLayout width + 2×4dp), positioned so the label text aligns with the input text (gapStart = hPadding − 4); the label straddles the border line when floated and the gap sweeps open with the float progress (CanvasNumber nodes — native per-frame redraw). Androidx: Modifier.outlineCutout + cutoutSize = the measured label size (internal/TextFieldImpl.kt:242-277), OutlinedTextFieldInnerPadding = 4dp',
    prefixSuffixSpacing: 'no prefix/suffix padding row exists in either source; the input row\'s uniform 16dp icon-text gap (geometry.icons.iconTextGap) separates them. Recorded layout derivation, not a token',
    trailingInteractiveIcons: 'accessibility.md: a trailing icon that acts as a button carries a function label (\'Show password\' / \'Hide password\'); a non-interactive one (an error icon) is labeled \'Error\' — caller responsibility (the name path colors but does not label, the caller labels via the icon name choice)',
  },
  motion: {
    $comment: 'the hub text-field token sets define NO motion rows; androidx supplies the timing evidence, and the legacy build\'s label spring is kept. All entries are recorded mechanisms, not transcribed tokens.',
    labelFloat: 'the label translation/scale/opacity rides the legacy the scoped fastEffects spring (md.sys.motion.spring.fast.effects) spring (./motion); a spring reverses mid-flight smoothly when focus taps rapid-fire. The label-text.size → label-text.populated.size step is a transform-scale approximation anchored at the label\'s leading edge — font size is not a bindable channel; exact at both rests',
    colorTransitions: 'androidx animateBorderStrokeAsState animates the indicator/border COLOR with MotionSchemeKeyTokens.FastEffects and the THICKNESS with FastSpatial; projected onto CSS transitions via theme.ts springTransition. The OUTLINED border is canvas-drawn: its colors and 1↔3dp width change re-record through the reactive draw (a snap — the canvas channel has no CSS transition; the notch sweep IS natively animated)',
    pressedFeedback: 'NONE — the hub defines no pressed rows and no ripple for text fields: the field interacts by focus, and the container takes no presses (no role="button", no ink). The filled hover layer is a flat pre-blend on the container itself (hoverStyle), never an overlay child',
  },
} satisfies TextFieldTokenData
