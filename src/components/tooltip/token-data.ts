/**
 * Tooltip design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.plain-tooltip (9 rows) + md.comp.rich-tooltip (35 rows) — the M3 tooltip token sets, transcribed from the hub docs/components/tooltips/specs.md snapshot (lastmod 2026-01-30: 'Token sets | Tooltips | Tooltip - Plain | md.comp.plain-tooltip | 9' and 'Tooltip - Rich | md.comp.rich-tooltip | 35') and cross-checked against androidx material3 Tooltip.kt + internal/BasicTooltip.kt + tokens/PlainTooltipTokens.kt + tokens/RichTooltipTokens.kt (RichTooltipTokens VERSION v0_210, snapshot fee45fa42fcd938da8c54fc9252e6a5af6709746). Source conflicts resolve per the token provenance notes: hub wins, androidx deltas recorded in androidxDelta fields, never silently merged. THIS FILE now keeps only the NON-TOKEN records for the PLAIN variant (the measurements table, the behavior/placement notes) — all 9 plain spec rows are component tokens in ./tokens.ts (`comp.plainTooltip.*`, see naming there); the rich set owns src/components/rich-tooltip/{tokens.ts,tokens.json}. The pre-rebuild nsh Tooltip/RichTooltip (class-free but style-hardcoded, inverse-surface rich palette, 2000/3000 ms auto-hides) is superseded: the rebuild applies the hub's rich set (SURFACE-CONTAINER palette — the legacy inverse palette predates the current token sets) and the hub/androidx timing (1500 ms transient).
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

/** The shape every row of this family's design data must keep. */
interface TooltipTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  naming: {
    $comment: string
    variants: {
      plain: string
      rich: string
    }
    namespace: string
    segments: {
      'supporting-text': string
    }
    mappings: {
      'container.color': string
      'container.shape': string
      'supportingText.color': string
      'supportingText.font': string
      'supportingText.lineHeight': string
      'supportingText.size': string
      'supportingText.tracking': string
      'supportingText.weight': string
      'supportingText.type': string
    }
    jsonOnly: {
      'plain.container.minHeight': string
      'plain.container.minWidth': string
      'plain.container.paddingH/paddingV': string
      'plain.container.maxWidth': string
    }
    fallbacks: {
      'supportingText.font': string
    }
  }
  plain: {
    container: {
      source: string
      shapeSource: string
      minHeight: number
      minHeightSource: string
      minWidth: number
      minWidthSource: string
      paddingH: number
      paddingV: number
      paddingSource: string
      maxWidth: number
      maxWidthSource: string
    }
    supportingText: {
      source: string
    }
  }
  behavior: {
    source: string
    reveal: {
      touch: string
      desktop: string
      keyboardFocus: string
      keyboardFocusRich: string
      keyboardFocusBoundary: string
    }
    transient: {
      durationMs: number
      source: string
      lingerSemantics: string
    }
    persistence: {
      matrix: {
        actionPresent_autoHideOmitted: string
        actionPresent_autoHideGiven: string
        actionAbsent_autoHideOmitted: string
        actionAbsent_autoHideGiven: string
      }
      reactive: string
    }
    dismiss: {
      wrapperTap: string
      escape: string
      actionPress: string
      otherTooltip: string
    }
    positioning: {
      plain: string
      rich: string
      anchorGap: number
      anchorGapSource: string
      flip: string
    }
    motion: {
      enter: string
      exit: string
      source: string
    }
    caret: {
      $comment: string
      size: {
        width: number
        height: number
      }
      sizeSource: string
      shape: string
      shapeSource: string
      placements: readonly (string)[]
      placementsSource: string
      platformNotes: readonly (string)[]
    }
  }
  notApplied: {
    plainMaxWidth: string
    motionSpringPair: string
    positioningFlip: string
    globalMutex: string
  }
  notExposed: {
    secondAction: string
    tooltipRole: string
    liveRegion: string
    hoverDescribePrimitive: string
    pageLoadReveal: string
  }
  androidxDelta: {
    $comment: string
    hoverExitLingers: string
    touchReleaseKeeps: string
    userInputShowUntimed: string
    rippleVsLayer: string
    escape: string
  }
}

/** `tooltip` design data — values transcribed with their sources in the records below. */
export const TOOLTIP_TOKEN_DATA = {
  $comment: 'md.comp.plain-tooltip (9 rows) + md.comp.rich-tooltip (35 rows) — the M3 tooltip token sets, transcribed from the hub docs/components/tooltips/specs.md snapshot (lastmod 2026-01-30: \'Token sets | Tooltips | Tooltip - Plain | md.comp.plain-tooltip | 9\' and \'Tooltip - Rich | md.comp.rich-tooltip | 35\') and cross-checked against androidx material3 Tooltip.kt + internal/BasicTooltip.kt + tokens/PlainTooltipTokens.kt + tokens/RichTooltipTokens.kt (RichTooltipTokens VERSION v0_210, snapshot fee45fa42fcd938da8c54fc9252e6a5af6709746). Source conflicts resolve per the token provenance notes: hub wins, androidx deltas recorded in androidxDelta fields, never silently merged. THIS FILE now keeps only the NON-TOKEN records for the PLAIN variant (the measurements table, the behavior/placement notes) — all 9 plain spec rows are component tokens in ./tokens.ts (`comp.plainTooltip.*`, see naming there); the rich set owns src/components/rich-tooltip/{tokens.ts,tokens.json}. The pre-rebuild nsh Tooltip/RichTooltip (class-free but style-hardcoded, inverse-surface rich palette, 2000/3000 ms auto-hides) is superseded: the rebuild applies the hub\'s rich set (SURFACE-CONTAINER palette — the legacy inverse palette predates the current token sets) and the hub/androidx timing (1500 ms transient).',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/tooltips/specs.md — token sets md.comp.plain-tooltip (9) + md.comp.rich-tooltip (35); the \'Plain tooltip measurements\' (container height 24dp, padding 8dp) and \'Rich tooltip measurements\' (top 12 / bottom 8 / left-right 16) tables; guidelines.md (usage, anatomy, placement: plain above at 4dp with a visual boundary / 8dp without, rich bottom-right with 8dp-increment adjustment, desktop centered below; behavior: hover on desktop / tap-and-hold on mobile, transient = gone 1.5 s after leaving the target region, one tooltip at a time, persistent rich via click or page load and \'Hovering doesn\'t trigger the tooltip\'); accessibility.md (Tooltip role or similar, keyboard Tab/Space/Enter, focus order, labeling); overview.md',
    androidx: 'androidx-material3 Tooltip.kt (PlainTooltip/RichTooltip composition + TooltipDefaults: plainTooltipMaxWidth 200, richTooltipMaxWidth 320, caretSize 16×8dp + caretShape default null, SpacingBetweenTooltipAndAnchor 4dp, TooltipMinWidth 40 / TooltipMinHeight 24, PlainTooltipContentPadding 8h/4v, RichTooltip horizontal 16 + HeightToSubheadFirstLine 28 + HeightFromSubheadToTextFirstLine 24 + TextBottomPadding 16 + ActionLabelMinHeight 36 + ActionLabelBottomPadding 8, RichTooltipColors, rememberTooltipState isPersistent guidance, TooltipBox FastSpatial-scale + FastEffects-alpha enter/exit) + internal/BasicTooltip.kt (TooltipDuration = 1500L, touch long-press show/dismiss-on-release, mouse Enter-show/Exit-dismiss, keyboard-focus show) + tokens/PlainTooltipTokens.kt + tokens/RichTooltipTokens.kt (v0_210)',
  },
  naming: {
    $comment: 'The hub names two tooltip variants and two token namespaces; the nsh API carries them as the two pre-rebuild components (Tooltip = plain, RichTooltip = rich) — names unchanged, backward compatible — and each variant owns the hub\'s own namespace: `md.comp.plain-tooltip.*` → `comp.plainTooltip.*` (this folder) and `md.comp.rich-tooltip.*` → `comp.richTooltip.*` (../rich-tooltip). The namespace is the `useCompTokens` NAME, so it is also the theme-override address (`overrides.comp.plainTooltip.…`). The rich variant\'s mapping lives in ../rich-tooltip/tokens.json (splitFrom this file).',
    variants: {
      plain: 'md.comp.plain-tooltip — the short single-line label pill (hub: \'Plain tooltips briefly describe a UI element… best for labelling UI elements with no text\')',
      rich: 'md.comp.rich-tooltip — the multi-line tooltip with an optional subhead/headline and an optional text-button action (hub: \'up to two buttons\' — ONE action is exposed, see ../rich-tooltip/tokens.json notExposed.secondAction)',
    },
    namespace: 'md.comp.plain-tooltip.*  →  comp.plainTooltip.*',
    segments: {
      'supporting-text': 'supportingText',
    },
    mappings: {
      'container.color': 'md.comp.plain-tooltip.container.color',
      'container.shape': 'md.comp.plain-tooltip.container.shape — the value moved out of this file (\'extraSmall\', i.e. md.sys.shape.corner.extra-small) into ./tokens.ts',
      'supportingText.color': 'md.comp.plain-tooltip.supporting-text.color',
      'supportingText.font': 'md.comp.plain-tooltip.supporting-text.font',
      'supportingText.lineHeight': 'md.comp.plain-tooltip.supporting-text.line-height',
      'supportingText.size': 'md.comp.plain-tooltip.supporting-text.size',
      'supportingText.tracking': 'md.comp.plain-tooltip.supporting-text.tracking',
      'supportingText.weight': 'md.comp.plain-tooltip.supporting-text.weight',
      'supportingText.type': 'md.comp.plain-tooltip.supporting-text.type (TYPOGRAPHY — DERIVED from the five column rows above via textStyleFromColumns, so a column override reaches the pill\'s Text)',
    },
    jsonOnly: {
      'plain.container.minHeight': '24 — the hub measurements table; no token row in either source',
      'plain.container.minWidth': '40 — androidx TooltipMinWidth; no hub token row',
      'plain.container.paddingH/paddingV': '8 / 4 — the hub measurements table + androidx PlainTooltipContentPadding; no token row',
      'plain.container.maxWidth': '200 — androidx plainTooltipMaxWidth, recorded NOT applied (notApplied.plainMaxWidth)',
    },
    fallbacks: {
      'supportingText.font': 'null — the hub references md.sys.typescale.body-small.font, but this repo\'s sys.type rows carry no font family (host default font). The `type` aggregate therefore keeps the base style\'s remaining fields.',
    },
  },
  plain: {
    container: {
      source: 'md.comp.plain-tooltip.container.* + the \'Plain tooltip measurements\' table; androidx PlainTooltipTokens + TooltipDefaults (TooltipMinWidth/MinHeight, PlainTooltipContentPadding, plainTooltipMaxWidth). The container\'s TWO spec rows (color, shape) are component tokens now — `comp.plainTooltip.container.{color,shape}` in ./tokens.ts (shape\'s `extraSmall` corner moved there from this block); the keys below are the measurements neither source publishes as a token row.',
      shapeSource: 'md.comp.plain-tooltip.container.shape = md.sys.shape.corner.extra-small = androidx PlainTooltipTokens.ContainerShape CornerExtraSmall (agree); 4dp at the 24dp min side — now the token leaf `comp.plainTooltip.container.shape` (./tokens.ts), read by the pill\'s frame via cornerRadius(…, minHeight)',
      minHeight: 24,
      minHeightSource: 'measurements \'Container height | 24dp\' = androidx TooltipMinHeight 24.dp (agree); the content path lands exactly there (8+16+8 below)',
      minWidth: 40,
      minWidthSource: 'androidx TooltipMinWidth = 40.dp (the hub publishes no min-width row; androidx carries it)',
      paddingH: 8,
      paddingV: 4,
      paddingSource: 'measurements \'Padding | 8dp\' (the diagram\'s horizontal padding); androidx PlainTooltipContentPadding = PaddingValues(horizontal 8, vertical 4) — the vertical 4 is androidx evidence, and 8+16+8/4 composes to the hub\'s exact 24dp height row',
      maxWidth: 200,
      maxWidthSource: 'androidx TooltipDefaults.plainTooltipMaxWidth = 200.dp (no hub row) — RECORDED-NOT-APPLIED: the pill keeps its intrinsic nowrap width (see notApplied.plainMaxWidth)',
    },
    supportingText: {
      source: 'md.comp.plain-tooltip.supporting-text.* — ALL seven rows (color + font/line-height/size/tracking/weight and their `type` aggregate) are the `comp.plainTooltip.supportingText.*` component tokens in ./tokens.ts; nothing about this row stays in the JSON',
    },
  },
  behavior: {
    source: 'hub guidelines.md §Behavior/§Placement + accessibility.md; androidx BasicTooltip.kt gesture/focus machinery + TooltipStateImpl timing (no numeric reveal/hide tokens exist in either token set — the numbers below are cited from guideline text and code constants)',
    reveal: {
      touch: 'long-press (hub guidelines §Behavior: \'tap and hold the element on mobile\'; androidx awaitFirstDown→longPressTimeout→show). The nsh wrapper reveals on onLongPress — kept from the pre-rebuild API',
      desktop: 'hover (hub §Behavior: \'hover on the parent element on desktop\'; androidx BasicTooltip mouse Enter→show, Exit→dismiss). ADDITIVE behavior: the pre-rebuild components were long-press only; the rebuild adds onHoverIn reveal + onHoverOut linger per the hub. A PERSISTENT actionable rich tooltip is NOT hover-revealed (hub §Persistent rich tooltips: \'Hovering doesn\'t trigger the tooltip\' — it appears on click/long-press or page load)',
      keyboardFocus: 'the wrapper taking the KEYBOARD focus reveals the tooltip and losing it hides it again (APPLIED): androidx BasicTooltip keyboardBehavior — `onFocusChanged` runs `state.show(MutatePriority.PreventUserInput)`, and when that focus was what revealed it, a leaving focus runs `state.dismiss()` (their `receivedKeyboardFocus && state.isVisible && !it.isFocused` guard is the component\'s `focusRevealed` signal), hub accessibility.md \'Activate a tooltip with a keyboard or switch input\'. The channel is the wrapper\'s own `onFocus`/`onBlur`: the wrapper TAKES PRESSES, so it is already a Tab stop on macOS and the web (elements.md §Keyboard focus: \'views that take presses are stops of Tab … a pressable hears onFocus / onBlur\'), so the reveal needs no extra focusable box and no new public prop. TIMING: androidx\'s `show(PreventUserInput)` is neither `isPersistent` nor `MutatePriority.UserInput`, so it still goes through `withTimeout(TooltipDuration)` — the 1500ms transient keeps running for a focus reveal (only the pointer-over state suspends it). BOUNDARIES (measured, not assumed): (1) nsh does not bubble a child\'s focus to the wrapper, so a wrapped control that is itself a press stop keeps its own focus — the OUTER wrapper is the earlier Tab stop and reveals, the inner control\'s focus does not; (2) Windows, Linux and GPUI move the keyboard focus between fields and native components only (elements.md), so no pressable takes focus there and this path is macOS/web; (3) the reveal is disabled in `trigger="controlled"` mode, where the caller owns visibility.',
      keyboardFocusRich: 'the RICH wrapper uses the same channel and the same androidx keyboardBehavior (TooltipBox wraps plain and rich alike), and its persistence matrix governs the while-shown timing exactly as androidx\'s `show(PreventUserInput)` does: a transient rich tooltip takes the 1500ms timeout, a persistent (actionable, no autoHideMs) one stays up until the focus leaves the tooltip pair or its own dismissal paths. Focus is NOT filtered by persistence — the hub\'s \'Hovering doesn\'t trigger the tooltip\' is about pointers. Rich-specific focus-within: the wrapper blur is deferred one turn and cancelled by the action\'s focus, so Tab enters an actionable pill\'s action (rich-tooltip.json behavior.keyboardActionFocus).',
      keyboardFocusBoundary: 'both wrappers reveal on their OWN focus; nsh has no focus bubbling from a child to its wrapper, so a wrapped control that is itself a press stop keeps its focus and does not reach the wrapper\'s handler, and Windows/Linux/GPUI Tab between fields only (elements.md) so no pressable takes the focus there. The reveal therefore covers the wrapper-as-anchor case on macOS/web; the caller can still drive visibility from a child\'s own onFocus/onBlur in trigger="controlled" mode, where none of this wiring runs.',
    },
    transient: {
      durationMs: 1500,
      source: 'androidx BasicTooltipDefaults.TooltipDuration = 1500L (BasicTooltip.kt:465, the withTimeout show for non-persistent states) + hub guidelines §Behavior \'Both plain and rich tooltips disappear 1.5 seconds after navigating away from the target region\'. the prior-build change: the pre-rebuild auto-hides were 2000ms (plain) / 3000ms (rich default) — replaced by the 1500 both sources publish (spec-forced default change; explicit autoHideMs always wins, so callers who pinned a value are unaffected)',
      lingerSemantics: 'the 1500ms timer runs while the tooltip is shown AND the pointer is not over the wrapper: touch (no hover) = the hub\'s hide-after-leaving; desktop hover-in suspends it (the tooltip stays while the pointer rests — hub desktop placement note \'remain visible while moving within the target region\'; androidx Enter-show carries no timeout), hover-out restarts it',
    },
    persistence: {
      matrix: {
        actionPresent_autoHideOmitted: 'PERSISTENT — no timer at all; dismissal is the action press, Escape, or (caller-side) the controlled flip. androidx rememberTooltipState: \'isPersistent… Ideally, this should be set to true when there is actionable content\' — the pre-rebuild ruling kept',
        actionPresent_autoHideGiven: 'hides after the given ms (the caller\'s explicit choice beats persistence)',
        actionAbsent_autoHideOmitted: 'transient — hides after 1500ms (the hub/androidx duration; was 3000 pre-rebuild)',
        actionAbsent_autoHideGiven: 'hides after the given ms',
      },
      reactive: 'the policy is re-read per effect run (action/autoHideMs are closure reads inside the tracked effect) — mid-show flips re-arm or kill the timer (the pre-rebuild contract; the library tooltip suite fx-rt-dynamic depends on it)',
    },
    dismiss: {
      wrapperTap: 'a press that reaches the wrapper hides the PLAIN tooltip and the transient rich one; an ACTIONABLE (persistent) rich tooltip ignores wrapper taps so an accidental anchor press cannot dismiss it mid-action-click (the pre-rebuild policy kept; androidx dismisses on outside-click — the anchor tap maps to it for the transient cases)',
      escape: 'Escape hides the rich tooltip while shown (keymap when:"always", the dialog/snackbar close path Keyboard.dismiss()→hide). ADDITIVE legacy behavior kept: the hub keyboard table lists Tab/Space/Enter only, and the PLAIN tooltip has no Escape path (neither source publishes one for it)',
      actionPress: 'the rich action runs its onPress then hides the tooltip',
      otherTooltip: 'hub §Behavior: \'Triggering a new tooltip immediately closes any other open tooltip\' (androidx GlobalMutatorMutex) — NOT APPLIED: no cross-instance mutex exists (one tooltip per wrapper; see notExposed.globalMutex)',
    },
    positioning: {
      plain: 'directly above the anchor, centered, 4dp gap (hub §Placement plain: \'positioned directly above the parent element… with a visual boundary… the distance is 4dp\'; androidx SpacingBetweenTooltipAndAnchor = 4dp, positionProvider centers x) — the pre-rebuild mb-2 (8dp, the boundary-less value) is replaced by 4dp (the prior-build change)',
      rich: 'above the anchor, leading-aligned (androidx rememberRichTooltipPositionProvider anchors x at the anchor\'s left; the pre-rebuild left-0 kept), 4dp gap',
      anchorGap: 4,
      anchorGapSource: 'androidx SpacingBetweenTooltipAndAnchor = 4.dp + the hub plain-placement 4dp row above — applied as BOTH pills\' anchor marginBottom (the pre-rebuild rich already sat at 4; the prior-build change records the plain 8→4)',
      flip: 'hub rich §Placement: \'positioned to the bottom right… adjust position to avoid going off screen… in increments of 8dp\' + androidx window-edge flip/clamp — NOT APPLIED: no window-bounds channel in the renderer (the other anchored popovers here have the same limit, recorded)',
    },
    motion: {
      enter: 'one opacity spring on the fast-effects token, both directions (motion.ts createSpringFade("fastEffects"))',
      exit: 'the same spring re-targeted to 0; the unmount waits for it',
      source: 'androidx Tooltip.kt: the tooltip\'s alpha animates with MotionSchemeKeyTokens.FastEffects (\'tooltip transition: alpha\'), one spec per direction (Tooltip.kt \'Define the animation specifications from the motion tokens\'). Supersedes the previous ENGINEERING transient-pairing fade — the earlier \'neither snapshot publishes tooltip motion token rows\' note predates this evidence in the vendored snapshot. Reduced-motion follows the system natively',
    },
    caret: {
      $comment: 'APPLIED (closing the catalog\'s caret examples) as OPT-IN API — the `caret` prop on both Tooltip and RichTooltip. The hub publishes NO caret tokens in either set (9 + 35 rows contain none; docs/components/tooltips/{specs,guidelines,overview,accessibility}.md mention no caret) — the caret is ANDROIDX-ONLY surface, implemented from androidx\'s mechanic with the hub sets untouched. The DEFAULT stays caret-less: androidx\'s caretShape param defaults to null and the pre-rebuild components had none, so existing call sites render exactly as before.',
      size: {
        width: 16,
        height: 8,
      },
      sizeSource: 'androidx TooltipDefaults.caretSize = DpSize(16.dp, 8.dp) (Tooltip.kt:532) — base 16 across the pill edge, protrusion 8 pointing at the anchor',
      shape: 'defaultTriangleUnion',
      shapeSource: 'androidx DefaultTooltipCaretShape (Tooltip.kt:1343): triangle (0,0)→(w/2,0)→(0,h)→(−w/2,0), UNIONED into the container outline (TooltipCaretShape, PathOperation.Union) — translated to the anchor-facing edge (layoutCaret: bottom/top for above/below, horizontally centered on the ANCHOR via caretX; vertically centered at height/2 for start/end) and rotated (rotateX 180 when the pill lands below the anchor; rotateZ ±90 for start/end). PlainTooltip/RichTooltip take caretShape defaulting to null',
      placements: [
        'above',
        'below',
        'start',
        'end',
      ],
      placementsSource: 'androidx TooltipAnchorPosition (Above/Below/Left/Right/Start/End, Tooltip.kt:807) narrowed to the four the caret samples exercise: PlainTooltipWithCaret(Above|Below|Start|End)OfAnchor + RichTooltipWithCaretSample (Tooltip.kt KDoc samples) — nsh couples the placement to the `caret` prop because it has no TooltipBox/positionProvider surface (androidx couples them the same way via the provider)',
      platformNotes: [
        'nsh construction: no Canvas/Path on a View — the caret renders as a square of side 16/√2 ≈ 11.31 rotated 45° (transform rotate, static) with the CONTAINER color, centered on the pill edge; the protruding half IS the 16×8 triangle, the overlapped half is invisible against the pill (the union, mechanically approximated)',
        'the union is visual only: the rich pill\'s shadow comes from the `container.elevation` token (md.sys.elevation.level2), re-tinted from `container.shadowColor` via theme shadowWithColor, and keeps the rectangular outline where androidx\'s shadow follows the unioned outline — recorded approximation; the plain pill has no shadow (no delta there)',
        'caretX\'s screen-edge corrections and the position providers\' flip/clamp are NOT applied — no window-bounds channel (behavior.positioning.flip)',
        'no layout-direction channel in nsh: start = the pill left of the anchor (caret on its trailing edge), end = right — androidx\'s LTR/RTL branches in layoutCaret/startPositioning are not applicable',
        'geometry is pinned through the exported pure resolvers (tooltipCaretGeometry / tooltipPillPlacement in src/components/tooltip/index.tsx) — the headless engine reads no frames',
      ],
    },
  },
  notApplied: {
    plainMaxWidth: 'androidx plainTooltipMaxWidth 200dp — the plain pill keeps its INTRINSIC nowrap width: the engine measures absolutely-positioned children against the anchor\'s box, so a max-width cannot widen a short label and cannot wrap-engineer a long one (the nowrap single-line IS the hub guidance \'Avoid wrapping text to multiple lines\'); a >200dp label simply renders long (recorded)',
    motionSpringPair: 'androidx TooltipBox FastSpatial scale + FastEffects alpha — the ALPHA half IS applied since the createSpringFade migration (behavior.motion); the FastSpatial SCALE stays notApplied (the pill has no scale channel)',
    positioningFlip: 'hub rich bottom-right + 8dp-increment adjustment, androidx window-edge flip/clamp and below-anchor fallback — no window-bounds channel in the renderer (behavior.positioning.flip)',
    globalMutex: 'hub \'Triggering a new tooltip immediately closes any other open tooltip\' / androidx GlobalMutatorMutex — no cross-component registry exists; one tooltip per wrapper (the pre-rebuild scope)',
  },
  notExposed: {
    secondAction: 'hub rich configurations: \'up to two buttons\' — the API carries ONE action (the pre-rebuild RichTooltipAction shape; androidx\'s RichTooltip action slot is a single composable too)',
    tooltipRole: 'hub accessibility.md: \'Tooltips should have the Tooltip role, or similar\' — nsh AccessibilityRole has no tooltip value (engine type union); the pill carries the label as its accessibilityLabel (text channel) and takes no role',
    liveRegion: 'the tooltip message should reach assistive tech when shown — KNOWN FRAMEWORK GAP (the snackbar/text-field precedent): no live-region/announce primitive. androidx has the SAME gap in the snapshot: PlainTooltipInternal wraps the semantics in \'TODO(b/496338253): Remove this function once bug where tooltip text is not announced by a11y screen readers is resolved\' — recorded, not faked',
    hoverDescribePrimitive: 'the nsh framework HAS a native desktop hover-tooltip primitive (View\'s `tooltip` prop, gpui-base) — deliberately NOT wired: it is desktop-only, platform-positioned/styled, and would double-reveal alongside the long-press M3 pill; recorded as a candidate follow-up, not a gap',
    pageLoadReveal: 'hub persistent-rich \'appears when the page loads and a new feature is being explained\' — reachable via the CONTROLLED trigger (open=true at mount); no separate auto-reveal API',
  },
  androidxDelta: {
    $comment: 'recorded divergences from the androidx implementation, beyond the row-level notes above',
    hoverExitLingers: 'androidx BasicTooltip dismisses immediately on mouse Exit; the hub\'s \'disappear 1.5 seconds after navigating away\' is applied (hub wins): hover-out starts the 1500ms linger timer',
    touchReleaseKeeps: 'androidx touch long-press dismisses the tooltip on finger release (isLongPressedFlow→dismiss); the pre-rebuild nsh API keeps the tooltip shown after release with the transient timer — required by the component contract (the reveal fires at the hold threshold; a release-hide would collapse it instantly) and consistent with the hub\'s linger reading; recorded',
    userInputShowUntimed: 'androidx show(MutatePriority.UserInput) runs with NO timeout (mouse); our hover show shares the transient timer machinery instead (the pointer-over state suspends it — same observable: stays while hovering)',
    rippleVsLayer: 'androidx renders the pressed state as the Compose ripple; the action keeps the repo\'s single ripple strategy (native on Android, ./ripple ink elsewhere) with hover/focus as the element\'s own state layers',
    escape: 'androidx has no Escape binding for tooltips; the rich tooltip keeps the pre-rebuild additive Escape path (API compatibility)',
  },
} satisfies TooltipTokenData
