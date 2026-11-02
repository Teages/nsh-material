/**
 * Snackbar design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.snackbar — all 40 hub rows are COMPONENT TOKENS now in ./tokens.ts under the hub's own names (container.color/shadow-color/elevation/shape, with-single-line/with-two-lines container heights, action.label-text.{type,color,font,line-height,size,tracking,weight}, icon.color/size, supporting-text.*, and the action/icon per-state label-text/state-layer/icon rows). This JSON keeps the derived padding/gap, the durations, motion notes and the behavior/API mapping. `naming` records the TS path ← hub row mapping and the shadow-color fallback. Transcribed from the hub docs/components/snackbar/specs.md snapshot (lastmod 2026-05-18: 'Token sets | Snackbars | md.comp.snackbar | COMPONENT | 40') and cross-checked against androidx material3 Snackbar.kt + SnackbarHost.kt + tokens/SnackbarTokens.kt (VERSION v0_103, snapshot fee45fa42fcd938da8c54fc9252e6a5af6709746). Source conflicts resolve per the token provenance notes: hub wins, androidx deltas recorded in androidxDelta fields, never silently merged. No MOTION tokens exist for the snackbar in either snapshot — the enter/exit pairing stays the motion.ts transient/overlay engineering pairing, recorded under behavior.motion.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { CornerToken, ElevationLevel, TypeRole } from '../../foundation/theme'

/** The shape every row of this family's design data must keep. */
interface SnackbarTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  apiMapping: {
    '$comment': string
    'message': string
    'actionLabel': string
    'additive.duration': string
    'specForced.defaultDuration': string
    'additive.withDismissAction': string
    'anchor': string
  }
  container: {
    source: string
    elevation: ElevationLevel
    elevationSource: string
    shape: CornerToken | 'full'
    shapeSource: string
    height: {
      singleLine: number
      twoLine: number
      source: string
    }
    padding: {
      horizontal: number
      vertical: number
      source: string
    }
    contentGap: number
    contentGapSource: string
  }
  message: {
    source: string
    type: TypeRole
    typeSource: string
    guideline: string
  }
  action: {
    source: string
    type: TypeRole
    typeSource: string
    stateLayer: {
      hoverOpacity: string
      focusOpacity: string
      pressedOpacity: string
      source: string
      androidxDelta: string
    }
    press: string
    inkClip: string
  }
  icon: {
    $comment: string
    source: string
    size: number
    sizeSource: string
    stateLayer: {
      hoverOpacity: string
      focusOpacity: string
      pressedOpacity: string
      source: string
    }
    press: string
    hitSlop: string
    inkClip: string
  }
  behavior: {
    source: string
    duration: {
      short: number
      long: number
      indefinite: null
      source: string
      defaultRule: string
      restart: string
    }
    escape: {
      dismisses: boolean
      source: string
      focus: string
    }
    swipe: {
      dismisses: boolean
      source: string
    }
    frequency: {
      oneAtATime: string
    }
    motion: {
      enter: string
      exit: string
      source: string
    }
    hostDivergence: {
      controlledCallbacks: string
    }
  }
  notApplied: {
    containerShadowColor: string
    durationAccessibilityScaling: string
    twoLineClamp: string
    fabNudging: string
  }
  notExposed: {
    leadingIcon: string
    liveRegion: string
    focusManagement: string
    customDismissIcon: string
    dismissTooltip: string
  }
  androidxDelta: {
    $comment: string
    hoverFocusStateLayers: string
    rippleVsLayer: string
    hostApi: string
  }
  naming: {
    $comment: string
    namespace: string
    segments: {
      'label-text': string
      'state-layer': string
      'shadow-color': string
      'with-single-line': string
      'with-two-lines': string
      'supporting-text': string
    }
    normalized: Record<string, never>
    extensions: Record<string, never>
    fallbacks: {
      'container.shadowColor': string
      'action.labelText.font': string
      'supportingText.font': string
    }
  }
}

/** `snackbar` design data — values transcribed with their sources in the records below. */
export const SNACKBAR_TOKEN_DATA = {
  $comment: 'md.comp.snackbar — all 40 hub rows are COMPONENT TOKENS now in ./tokens.ts under the hub\'s own names (container.color/shadow-color/elevation/shape, with-single-line/with-two-lines container heights, action.label-text.{type,color,font,line-height,size,tracking,weight}, icon.color/size, supporting-text.*, and the action/icon per-state label-text/state-layer/icon rows). This JSON keeps the derived padding/gap, the durations, motion notes and the behavior/API mapping. `naming` records the TS path ← hub row mapping and the shadow-color fallback. Transcribed from the hub docs/components/snackbar/specs.md snapshot (lastmod 2026-05-18: \'Token sets | Snackbars | md.comp.snackbar | COMPONENT | 40\') and cross-checked against androidx material3 Snackbar.kt + SnackbarHost.kt + tokens/SnackbarTokens.kt (VERSION v0_103, snapshot fee45fa42fcd938da8c54fc9252e6a5af6709746). Source conflicts resolve per the token provenance notes: hub wins, androidx deltas recorded in androidxDelta fields, never silently merged. No MOTION tokens exist for the snackbar in either snapshot — the enter/exit pairing stays the motion.ts transient/overlay engineering pairing, recorded under behavior.motion.',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/snackbar/specs.md — md.comp.snackbar (40 tokens); guidelines.md §Anatomy (Container; Supporting text; Action; Close button optional), §Behavior (4–10s auto-dismiss, actioned snackbars persist, consecutive one-at-a-time), §Placement; accessibility.md (polite live-region announcements, Esc-dismisses-when-in-focus keyboard row, no focus trap)',
    androidx: 'androidx-material3 Snackbar.kt (Snackbar visual, dismiss IconButton with Icons.Filled.Close after the action, private layout constants), SnackbarHost.kt (SnackbarHostState.showSnackbar suspend API, SnackbarDuration Short/Long/Indefinite + toMillis 4000/10000/MAX, default duration rule, SnackbarResult ActionPerformed/Dismissed), tokens/SnackbarTokens.kt (v0_103)',
  },
  apiMapping: {
    '$comment': 'the pre-rebuild API predates the token sets; names are unchanged (backward compatible — library.tsx, the library suites and the showcase overlays page compile against them); new capabilities follow the Button precedents.',
    'message': 'md.comp.snackbar.supporting-text.* (body-medium, inverse-on-surface) — the hub anatomy\'s \'Supporting text\'; the legacy prop name stays (it IS the supporting text per the anatomy)',
    'actionLabel': 'md.comp.snackbar.action.label-text.* (label-large, inverse-primary) — a single text-button action per hub guidelines §Action',
    'additive.duration': '`duration` widened from `number` to `number | "short" | "long" | "indefinite"` (androidx SnackbarDuration semantics, see behavior.duration); a NUMBER keeps the exact pre-rebuild meaning, so existing callers are unaffected',
    'specForced.defaultDuration': 'DEFAULT duration rule applied per androidx showSnackbar: actionLabel == null → Short (4000ms), actionLabel != null → Indefinite (until acted on/dismissed). The pre-rebuild default was 4000ms regardless of an action (prior-build delta); the hub accessibility.md states \'Snackbars with actions shouldn\'t auto-dismiss\' and guidelines.md §Behavior \'Snackbars with actions should remain until the user takes an action or dismisses it\' — spec-forced default change, recorded here',
    'additive.withDismissAction': 'the hub anatomy\'s optional close affordance (icon rows + icon state layers exist for it) / androidx `SnackbarVisuals.withDismissAction`: a trailing 24dp close IconButton pressing to onDismiss (androidx: snackbarData.dismiss() → Dismissed). Default false (androidx agrees)',
    'anchor': 'the standalone Snackbar keeps the pre-rebuild self-anchoring contract (absolute bottom/left/right 16, above content) — now structured style; the hub places the snackbar at the bottom of the UI, nudged up to clear FABs (guidelines §Placement — FAB nudging is the CALLER\'s layout concern, notExposed here)',
  },
  container: {
    source: 'md.comp.snackbar.container.* + the two container.height rows (container.color is defined in ./tokens.ts)',
    elevation: 'level3',
    elevationSource: 'md.comp.snackbar.container.elevation = md.sys.elevation.level3 (6dp shadow tier in sys.json) = androidx SnackbarTokens.ContainerElevation ElevationTokens.Level3 (agree); rendered via theme elevationStyle and re-tinted by theme shadowWithColor from container.shadow-color (every layer keeps its offset/blur/spread/alpha)',
    shape: 'extraSmall',
    shapeSource: 'md.comp.snackbar.container.shape = md.sys.shape.corner.extra-small (4dp) = androidx SnackbarTokens.ContainerShape CornerExtraSmall (agree)',
    height: {
      singleLine: 48,
      twoLine: 68,
      source: 'md.comp.snackbar.with-single-line.container.height = 48dp = androidx SnackbarTokens.SingleLineContainerHeight; md.comp.snackbar.with-two-lines.container.height = 68dp = androidx TwoLinesContainerHeight (agree on both). Rendered as MIN heights (androidx Snackbar.kt:450-471 max(minContainerHeight, content)) — content grows the pill. prior-build delta: the pre-rebuild pill rendered only the 48dp min-h-12 and never cited the two-line row; this milestone consumes both rows from the measured line count',
    },
    padding: {
      horizontal: 16,
      vertical: 14,
      source: 'DERIVED from the height rows: single-line 48 − one body-medium line (20) = 28 → 14 top + 14 bottom; two-line 68 − 2×20 = 28 → the same 14. The arithmetic is the only numeric evidence in either snapshot (the hub §Measurements diagram is image-only; androidx\'s layout constants — SnackbarVerticalPadding, HorizontalSpacingButtonSide, ContainerMaxWidth — are private). prior-build delta: the pre-rebuild vertical padding was 12 (py-3); 14 replaces it (the height-row derivation wins). Horizontal 16 carries the pre-rebuild px-4 (engineering, pending a text source)',
    },
    contentGap: 8,
    contentGapSource: 'pre-rebuild gap-2 carried (engineering; no gap row in either snapshot — androidx derives spacing from TextButton/IconButton paddings instead)',
  },
  message: {
    source: 'md.comp.snackbar.supporting-text.* (the hub anatomy\'s \'Supporting text\'); supporting-text.color is defined in ./tokens.ts',
    type: 'bodyMedium',
    typeSource: 'md.comp.snackbar.supporting-text.type = md.sys.typescale.body-medium = androidx SnackbarTokens.SupportingTextFont (agree); the font/size/tracking/line-height/weight sub-rows are carried inside the typescale row (theme typeStyle), not tracked individually',
    guideline: 'hub guidelines §Text label: up to two lines on compact windows, no stylized text/inline links — content-driven growth honors the two-line 68dp height; an explicit two-line clamp is notExposed (no line-limit style in the engine whitelist)',
  },
  action: {
    source: 'md.comp.snackbar.action.* — a single text-button action (hub guidelines §Action: text buttons display colored text; no filled/elevated buttons); action.label-text.color and the three action.(hover|focus|pressed).state-layer.color rows are defined in ./tokens.ts',
    type: 'labelLarge',
    typeSource: 'md.comp.snackbar.action.label-text.type = md.sys.typescale.label-large = androidx SnackbarTokens.ActionLabelTextFont (agree); sub-rows carried in the typescale row',
    stateLayer: {
      hoverOpacity: 'sys.state.stateLayerOpacity.hover (0.08)',
      focusOpacity: 'sys.state.stateLayerOpacity.focus (0.1)',
      pressedOpacity: 'sys.state.stateLayerOpacity.pressed (0.1)',
      source: 'the three action state-layer COLORS are md.comp.snackbar.action.(hover|focus|pressed).state-layer.color definitions in ./tokens.ts (all inverse-primary). md.comp.snackbar.action.hover.state-layer.color = md.sys.color.inverse-primary @ md.sys.state.hover.state-layer-opacity; action.focus.* likewise @ focus opacity; action.pressed.* @ pressed opacity. prior-build delta: the pre-rebuild action drew its layers as an OVERLAY CHILD (banned by the rebuild architecture) tinted inverseOnSurface at 8%/12%/12% — both the color and the mechanism were wrong; the rebuilt action layers inverse-PRIMARY on its own frame (hoverStyle/focusStyle flat blends over the inverse-surface pill) and pressed feedback is the ripple ink at the pressed alpha',
      androidxDelta: 'androidx renders only the pressed ripple (no separate hover/focus state-layer tokens exist in SnackbarTokens.kt); the hub\'s hover/focus rows are applied per the hub-wins rule on every platform\'s state layers',
    },
    press: 'pressing the action reports onAction ONLY on the standalone Snackbar (the caller decides dismissal — pre-rebuild contract kept); on the HOST the action auto-completes the entry (onAction(id) then onDismiss(id) — Compose showSnackbar → ActionPerformed and the snackbar leaves)',
    inkClip: 'ENGINEERING: the press host is the label-sized frame with corner.extra-small (4) + overflow hidden so the ink clips inside the pill (the hub publishes no action shape row; the pre-rebuild host had no radius and its ink filled the label rect square)',
  },
  icon: {
    $comment: 'the hub anatomy\'s optional close affordance — the ONLY icon slot the hub ships (guidelines §Text label: \'Avoid adding icons to snackbars. If your message needs an icon, consider using a different component such as a dialog.\' — so there is NO leading decorative icon slot; a leading icon is recorded under notExposed).',
    source: 'md.comp.snackbar.icon.* + androidx Snackbar.kt dismiss action (withDismissAction → trailing IconButton, Icons.Filled.Close, onClick = snackbarData.dismiss(), contentDescription Strings.SnackbarDismiss); icon.color and the three icon.(hover|focus|pressed).state-layer.color rows are defined in ./tokens.ts',
    size: 24,
    sizeSource: 'md.comp.snackbar.icon.size = 24dp = androidx SnackbarTokens.IconSize (agree)',
    stateLayer: {
      hoverOpacity: 'sys.state.stateLayerOpacity.hover (0.08)',
      focusOpacity: 'sys.state.stateLayerOpacity.focus (0.1)',
      pressedOpacity: 'sys.state.stateLayerOpacity.pressed (0.1)',
      source: 'the six icon state-layer COLORS are md.comp.snackbar.icon.(hover|focus|pressed).state-layer.color definitions in ./tokens.ts (all inverse-on-surface = androidx IconColor, agree), applied at the sys state-layer opacities; they render as the close affordance\'s own hoverStyle/focusStyle blends + the ripple ink/Android ripple at the pressed alpha',
    },
    press: 'pressing the close affordance reports onDismiss (androidx dismiss() → Dismissed); the standalone caller owns removal, the host auto-completes the entry (onDismiss(id))',
    hitSlop: '24dp icon lifted to the 48dp min touch target via a symmetric 12 hitSlop (theme hitSlopForTarget — sys a11y.minTouchTarget)',
    inkClip: 'ENGINEERING: corner-full on the 24dp frame (radius 12) — a circular ink clip for a square icon button, mirroring IconButton',
  },
  behavior: {
    source: 'androidx SnackbarHost.kt duration machinery + hub guidelines/accessibility behavior text (the hub publishes NO numeric duration tokens — the 4–10s range is guidance, not data)',
    duration: {
      short: 4000,
      long: 10000,
      indefinite: null,
      source: 'androidx SnackbarDuration.toMillis: Short → 4000L, Long → 10000L, Indefinite → Long.MAX_VALUE (SnackbarHost.kt:298-306); Indefinite renders as NO timer (dismiss by action/close affordance only). androidxDelta: this mapping is androidx evidence — the hub only says \'4–10 seconds, depending on platform\' (guidelines §Behavior); 4000/10000 sit inside that range',
      defaultRule: 'androidx showSnackbar default: `if (actionLabel == null) SnackbarDuration.Short else SnackbarDuration.Indefinite` (SnackbarHost.kt:104-105) — applied verbatim as the prop default (see apiMapping.specForced.defaultDuration)',
      restart: 'the timer (re)starts whenever open/duration/actionLabel change while open and is cleared on close/unmount — the pre-rebuild restart contract kept',
    },
    escape: {
      dismisses: true,
      source: 'hub accessibility.md keyboard table: \'Esc — Dismisses the snackbar when in focus\'. Applied as a keymap binding while open (when:"always", the navigation-drawer.tsx precedent — the default `when` would drop Escape while a focused input holds keyboard focus). ADDITIVE behavior: the pre-rebuild Snackbar had no Escape path',
      focus: 'hub accessibility.md §Focus: announce but do NOT move focus, do not trap focus — the snackbar takes no focus on any nsh platform (recorded under notExposed.focusManagement)',
    },
    swipe: {
      dismisses: true,
      source: 'M3 Expressive snackbar dismisses on a horizontal swipe (motion.ts SWIPE_DISMISS_* note: \'the spec defines the GESTURES but no numbers\'); thresholds are the shared ./motion engineering approximations. Host rows only (the pre-rebuild contract); RTL mirroring not handled (pre-existing)',
    },
    frequency: {
      oneAtATime: 'hub guidelines §Frequency: \'Only one snackbar may be displayed at a time\' and §Behavior: consecutive snackbars appear one at a time — the HOST default maxVisible=1 honors this; the maxVisible>1 stacking mode is a pre-rebuild extension kept for compatibility (recorded as a deliberate divergence from the hub guidance; androidx\'s SnackbarHostState also serializes)',
    },
    motion: {
      enter: 'the 64pt rise on the expressive fast-spatial spring + the fade on the fast-effects spring (motion.ts createSnackbarMotion; ./snackbar exports it, ./snackbar-host shares it) — the hub transition-patterns.md names snackbars under the bottom-edge expansion pattern (\'a snackbar at the bottom of the screen expands upwards\'), which the rise expresses',
      exit: 'the mirror — the same two springs re-targeted (drop + fade); the unmount waits for both',
      source: 'androidx SnackbarHost.kt: animatedOpacity(MotionSchemeKeyTokens.FastEffects) + animatedScale(FastSpatial), one spec per channel for BOTH directions (FadeInFadeOut). Supersedes the previous transient/exit-pairing keyframes — the earlier \'neither snapshot publishes snackbar motion tokens\' note predates this evidence in the vendored snapshot',
    },
    hostDivergence: {
      controlledCallbacks: 'the HOST is a controlled renderer over a parent-owned queue (queue/onDismiss/onAction/maxVisible), NOT androidx\'s SnackbarHostState mutex+ suspend showSnackbar() returning SnackbarResult. Documented divergence kept for API compatibility (the brief\'s ruling); the entry lifecycle semantics (timer starts at visibility, action auto-completes, id-captured callback pairs) mirror the Compose behavior',
    },
  },
  notApplied: {
    containerShadowColor: 'md.comp.snackbar.container.shadow-color = md.sys.color.shadow — a real role of the 35-role baseline scheme (neutral tone 0, #000000, the rgb the elevation strings bake in); the token references it and shadowWithColor re-tints every elevation layer (consumed)',
    durationAccessibilityScaling: 'androidx toMillis scales the duration by the system accessibility timeout when an AccessibilityManager is present (SnackbarHost.kt:307+) — no framework channel for the setting; the raw 4000/10000 stand',
    twoLineClamp: 'the hub\'s \'up to two lines\' compact-window guideline — no line-clamp style in the engine whitelist; the pill grows beyond two lines if the message demands',
    fabNudging: 'hub guidelines §Placement: snackbars above FABs / push FABs up — layout cooperation between siblings is the caller\'s concern',
  },
  notExposed: {
    leadingIcon: 'no leading decorative icon slot — the hub ships icon rows ONLY for the close affordance and the guidelines advise against snackbars with icons entirely',
    liveRegion: 'hub accessibility.md: snackbars announce via a polite live region without taking focus — KNOWN FRAMEWORK GAP (the text-field a11y precedent): nsh has no live-region/announce primitive; role="alert" with the message as accessibilityLabel is the closest available channel (the pre-rebuild choice kept). Do not fake: recorded, revisit if the framework grows the primitive',
    focusManagement: 'hub §Focus (announce/don\'t move focus, focus return to the trigger on web, Alt+G-style shortcuts) — no focus primitives; role="alert" conveys urgency only',
    customDismissIcon: 'the close affordance always renders the standard close icon (androidx Icons.Filled.Close); no hub row publishes custom icon content',
    dismissTooltip: 'androidx wraps the dismiss IconButton in a TooltipBox (Snackbar.kt:247-261) — tooltip composition is out of scope for this family (tooltips are a separate family)',
  },
  androidxDelta: {
    $comment: 'recorded divergences from the androidx implementation, beyond the row-level notes above',
    hoverFocusStateLayers: 'androidx has no hover/focus state-layer rows for the snackbar action/dismiss (Compose renders only the pressed ripple + TextButton internals); the hub\'s six hover/focus rows are applied (hub wins)',
    rippleVsLayer: 'androidx\'s ripple covers pressed only; the rebuilt action/dismiss keep the repo\'s single ripple strategy (native on Android, ./ripple ink elsewhere) with hover/focus as the element\'s own state layers',
    hostApi: 'SnackbarHostState (suspend showSnackbar → SnackbarResult, mutex-serialized) vs our controlled queue+callbacks (see behavior.hostDivergence) — API-compatible legacy surface preserved',
  },
  naming: {
    $comment: 'Multi-word hub ids are camelCased (`label-text` → `labelText`, `state-layer` → `stateLayer`, `with-single-line` → `withSingleLine`).',
    namespace: 'md.comp.snackbar.*  →  comp.snackbar.*',
    segments: {
      'label-text': 'labelText',
      'state-layer': 'stateLayer',
      'shadow-color': 'shadowColor',
      'with-single-line': 'withSingleLine',
      'with-two-lines': 'withTwoLines',
      'supporting-text': 'supportingText',
    },
    normalized: {},
    extensions: {},
    fallbacks: {
      'container.shadowColor': 'md.sys.color.shadow is a role of the 35-role baseline scheme (neutral tone 0, #000000 — the rgb the elevation strings bake in). The token references it; shadowWithColor re-tints the elevation\'s baked shadow layers from it (consumed; no pixel verification).',
      'action.labelText.font': 'null — the hub references md.sys.typescale.label-large.font, but this repo\'s sys.type rows carry no font family (host default font).',
      'supportingText.font': 'null — same gap (body-medium).',
    },
  },
} satisfies SnackbarTokenData
