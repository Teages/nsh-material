# Acceptance report — closing the nine fully-missing catalog entries

Date: 2026-10-30/31 · Repo: `nsh-md3e` · Branch `main` (unpushed) · Baseline HEAD at the
start of this round: `723f24b` · Final code HEAD before the post-acceptance demo fix:
`23ce238` · The docs/visual/report commit is `246dd9e`; one final follow-up commit
(`this commit`) fixes the standard side-sheet catalog demo host/controlled-open defect found
by independent acceptance (§4.4) and updates this record. Each commit's exact tree is in
its own gate receipt.

This record is self-contained. It replaces nothing: the previous round's
`docs/acceptance-2026-10-30.md` (25 partial entries, 56 gaps) stays verbatim, and
`docs/records/` is untouched.

## 1. Verdict

- **All nine entries that were fully missing on 2026-10-30 are now ready**: carousel (6
  examples), pull-to-refresh (4), side-sheets (2), scrollbar (1), scroll-field (3),
  navigation-suite (1), dynamic-color (2), custom-brand-color (1), spacing (1) = **21
  examples**, each a real library API driven by a real catalog Demo.
- The catalog's derived status is now `ready` for these nine (`computeStatus`, asserted by
  the per-entry catalog suites); `playground/App.test.tsx` additionally guards that **no
  components entry is `missing` any more** (the old "fully unimplemented entry" test could
  not survive the graduation and was rewritten to assert the graduation itself).
- Every code commit was gated with `nsh check` **and** `tools/test-par.sh` on that
  commit's **exact tree**; logs and counts are in §2. No commit-then-gate.
- Four review-found defects were fixed and given discriminating regressions: color
  pixel-format guessing (§4.1), the frozen side-sheet `leadingIcon` (§4.2), the scrollbar
  cross-axis position (§4.3) and the standard side-sheet catalog demo's collapsed host /
  non-controlled close (§4.4).
- Unpushed, no `nsh.json` version/build bump, `.nsh/`/`target/`/`.zcode/`/`artifacts/` not
  committed, the `source-code` submodule symlink never staged.

## 2. Commit / gate ledger

`nsh check` prints nothing on success; its logs are 0 bytes by design. All gates ran from
the repo root on the exact committed content.

| Commit | Scope | Exact tree | Gate |
|---|---|---|---|
| `65552b1` | dynamic color + custom brand (official HCT/CAM16, Celebi + Score, provider) | `3bf2541c…` | check 0; test-par **49 files / 0 failed / 77 s** (`/tmp/nsh-md3e-missing-color-{check,testpar}.log`) |
| `082701d` | pull-to-refresh, scrollbar, generic scroll-field (TimeScroll composes it) | `f54e3c90…` | check 0; **53 / 0 / 85 s** (`-missing-scroll-`) |
| `c12cf55` | carousel (AndroidX keyline/arrangement/pivot port + 6 demos) | `b54d5d2a…` | check 0; **57 / 0 / 86 s** (`-missing-carousel-`) |
| `4ab5428` | `md-space-*` scale (14 official values) + spacing demo | `c77e4675…` | check 0; **55 / 0 / 85 s** (`-missing-spacing-`) |
| `db14d55` | side sheets + navigation suite (incl. reactive fix) | `d9101e2c…` | check 0; **60 / 0 / 86 s** (`-missing-navsheet-`) |
| `fc5ad99` | `sourceColorFromPixels` explicit format fix | `d0fc8858…` | check 0; **60 / 0 / 85 s** (`-missing-colorfix-`) |
| `23ce238` | scrollbar cross-axis geometry fix | `80979bda…` | check 0; **60 / 0 / 86 s** (`-scrollbarfix-`) |
| `246dd9e` | README / catalog checklist / expressive matrix / catalog-visual matrix / this report | `09e5eaa3…` | check 0; **60 / 0 / 86 s** (`-docs-`) |
| this commit | standard side-sheet demo host height + controlled close/reopen, its catalog regression, the side-sheet visual drive and the §4.4 amendment | exact tree in this commit's gate receipt | check 0 + `tools/test-par.sh` on the exact tree (log `/tmp/nsh-md3e-sidefix-{check,testpar}.log`) |

Counts inside the final 60-file suite (from `-scrollbarfix-testpar.log`):
`src/carousel.test.tsx` 34/34 · `playground/carousel-catalog.test.tsx` 6/6 ·
`src/pull-to-refresh.test.tsx` 7/7 · `src/scrollbar.test.tsx` 10/10 ·
`src/scroll-field.test.tsx` 8/8 · `playground/scroll-family.test.tsx` 6/6 ·
`src/side-sheet.test.tsx` 5/5 · `src/navigation-suite.test.tsx` 6/6 ·
`playground/navsheet-catalog.test.tsx` 3/3 · `src/color.test.tsx` 10/10 ·
`playground/color-catalog.test.tsx` 5/5 · `src/spacing.test.tsx` 7/7 ·
`playground/spacing-catalog.test.tsx` 4/4 · `playground/manifests.test.ts` 3/3 ·
`playground/foundations.test.tsx` 5/5 · `playground/App.test.tsx` 8/8.

## 3. The nine entries, gap by gap

| Entry | Examples | What shipped / evidence |
|---|---|---|
| **components/carousel** | multi-browse, uncontained, hero, multi-aspect, fading, with-show-all | `src/carousel.tsx` ports AndroidX `Keylines.kt` / `KeylineList.kt` / `Arrangement.kt` / the parallax mask (pinned commit `fee45fa4…`): official keyline widths, 16dp leading/trailing, 8dp between items, 28dp corner, snap offsets, pressable items, Show all page. `fading` is a labelled library extension (the hub has six layouts and none fades). Evidence: `src/carousel.test.tsx` 34/34 (pure geometry + real press/scroll/measure) and `playground/carousel-catalog.test.tsx` 6/6. |
| **components/pull-to-refresh** | basic, with-loading-indicator, scaling, custom-indicator | `src/pull-to-refresh.tsx` over nsh's native `Scroll` refresh: controlled `refreshing`, androidx 80dp threshold, platform spinner or caller indicator, onRefresh gated while refreshing/disabled. Evidence: 7/7 + scroll-family 6/6. |
| **components/side-sheets** | standard, modal | `src/side-sheet.tsx`: inline dock and right-docked modal (32% scrim, 16dp leading corners, slide-in, scrim/Escape/close dismissal), 256 width capped at 400, headline/icon/actions, reactive 24↔16dp header padding. Evidence: 5/5 incl. the same-instance icon add/remove frame test; `playground/navsheet-catalog.test.tsx` 3/3. |
| **components/scrollbar** | vertical | `src/scrollbar.tsx`: androidx non-interactive geometry (4dp thumb, 24dp min, 0.9 max fraction, 0.7 outline at 400ms/250ms fade) plus `ScrollArea` over a real `Scroll`. Cross-axis bug fixed in `23ce238` (§4.3). Evidence: 10/10 incl. non-square real frames and a same-instance resize. |
| **components/scroll-field** | basic, time, unit | Generic `src/scroll-field.tsx` (wrapping 52dp rows / 120dp field, tap/drag/arrow selection, per-instance colors); `TimeScroll` now composes it. Evidence: 8/8 + scroll-family 6/6. |
| **foundations/navigation-suite** | responsive-destinations | `src/navigation-suite.tsx` composes the existing bar/rail/drawer at the 600/840 breakpoints (expanded = permanent drawer is our brief's house decision; androidx `NavigationSuiteScaffold` uses a rail there — recorded). Evidence: 6/6 (390/700/900 + resize + pinned layout) and navsheet-catalog 3/3. |
| **styles/dynamic-color** | content-based, user-generated | Official algorithm vendored from `material-color-utilities` at commit `bd811e4ca2ab94c4ce3cadc89c19b1820b9704b3` (HCT/CAM16, tonal palettes, Celebi quantize, Score); `createColorScheme`, `sourceColorFromPixels`, `MaterialThemeProvider`/`md.sys.color` nodes. Content-based demo quantizes its own cover pixels; user-generated uses a user-chosen source. Evidence: color 10/10, color-catalog 5/5. |
| **styles/custom-brand-color** | custom-brand | The same scheme API applied inside a `MaterialThemeProvider` from a brand source. Evidence: color-catalog 5/5. |
| **styles/spacing** | tokens | The 14 official `md.sys.measurement.space*` values 0/2/4/6/8/10/16/24/32/40/48/56/64/72 as shared `theme.json` `cssVars.theme` lengths (`md-space-*`), typed `spacing()`/`SPACING_TOKENS`; all three manifests point at the one `theme.json`. Demo measures real laid-out widths. Evidence: 7/7 + spacing-catalog 4/4 + manifests 3/3. |

## 4. Review-found defects fixed before closure

### 4.1 `sourceColorFromPixels` guessed the pixel layout from length (`fc5ad99`)

The old code read a 4-divisible buffer as RGBA and otherwise a 3-divisible buffer as RGB.
12 bytes of RGB are also 4-divisible, so four opaque blue RGB pixels
`[0,0,255, 0,0,255, 0,0,255, 0,0,255]` were misread as RGBA and returned **red**.
Fix: `SourceColorOptions.format?: "rgba" | "rgb"` — the caller declares the layout, default
`"rgba"`; no length guessing; `"rgba"` skips alpha < 255, `"rgb"` is opaque, a mismatched
length throws a format-specific Error. Regression: the 12-byte blue RGB buffer with
`{format:"rgb"}` must be `#0000ff` (fails on the old code), a same-length RGBA buffer yields
the honest transparent-filtered result, four opaque blue RGBA pixels at the default yield
`#0000ff`, and mismatches throw. Both demos already pass RGBA, so their behavior is
unchanged. `src/color.test.tsx` 10/10.

### 4.2 Side-sheet frozen `leadingIcon` (`db14d55`)

`SideSheetContent` had a body-level `const hasIcon = props.leadingIcon != null`; nsh
component bodies run once, so one open instance could never add/remove the icon and kept a
stale header start padding. Fix: read `leadingIcon` in JSX (no body-level capture), and a
new observational `onHeaderLayout` hook reports the header row's real frame. Regression:
one mounted sheet, `undefined → icon → undefined`, asserts the icon slot appears/disappears
and the measured header x moves 24 → 16 → 24 (no close/reopen). The old frozen code fails
it (icon never appears, x stays 24); the fixed code passes. The catalog test's earlier
static 4/4 was explicitly not treated as proof of reactivity.

### 4.3 Scrollbar cross-axis position (`23ce238`)

`scrollbarThumbGeometry` derived the cross-axis start from the **main-axis** `viewportSize`
and the renderer applied it as a `right` inset, double-flipping it. On a 300×200 vertical
viewport the thumb landed at x=100 instead of the true edge (296); a 300×100 horizontal
viewport put the thumb at top=296, outside the box. The old pure pins repeated the wrong
numbers and the ScrollArea tests only checked captions. Fix: required `crossAxisSize`
(width vertical / height horizontal), `crossStart = crossAxisSize - crossInset - thickness`,
renderer uses `left`/`top`, `ScrollArea` measures the real cross size and forwards it; new
observational `onThumbLayout`/`onTrackLayout` report real frames. Regressions: non-square
vertical (thumb/track x=296, x+width=300), horizontal (y=96, y+height=100) and a same
instance 300→340 resize (right edge follows to 340). Mutation evidence: restoring the old
formula fails 5 tests including the real-frame ones; the fixed file is 10/10. The packaged
screenshot now shows the visible thumb on the right edge with “scrollbar shown”.

### 4.4 Standard side-sheet catalog demo collapsed + non-controlled close (this commit)

Independent acceptance found the standard demo's root View had **no determinate height**.
The dock is `height:100%` and the body is a flex `Scroll`, so the header + actions consumed
the whole collapsed host (~`Host 197`) and the body text (“Choose the photos and albums…”)
was clipped out of view. The fixture used a fixed 360 height, which is why the suite missed
it. The entry also passed a hardcoded `open`, with `onDismiss` only incrementing a counter,
so the always-present close affordance could not hide the sheet — contradicting the
library's controlled `open` contract.

Fix (demo only; `src/side-sheet.tsx` unchanged): a determinate `h-96` host with the primary
pane beside it; a real `open` signal passed to the component, `onDismiss` sets it false and
counts the dismissal, and a “Reopen side sheet” control appears while closed; the demo
exposes the real laid-out host and body frames (`Host 382`, `Body 208x97`) plus the long
body text node.

Regression (`playground/navsheet-catalog.test.tsx`, real `open("./App.tsx")` page): host
height ≥ 300, body height > 80, the long body text visible; pressing close removes the
body/headline/close nodes, increments the dismissal count and shows the reopen control;
reopen restores the body, re-measures host/body, hides the reopen control, and Apply still
works. Discriminating evidence: temporarily removing only the `h-96` host makes the same
test fail with the old `Host 197` measurement. Boundary: `nsh/test` exposes no Scroll
viewport bounds, so the measured dock host height + the laid-out body frame + the visible
text node are the headless proxy; the packaged visual capture is the pixel-level check (the
new screenshot shows the body text and “Body 208x97 / Host 382”).

## 5. Test rewrites (stale, not weakened)

- `playground/communication.test.tsx` (scroll integration): the pull-to-refresh placeholder
  assertions were replaced by `computeStatus === "ready"`, all four demo panel ids present,
  no placeholders, and a real press driving the caption
  `Refreshes: 0 · idle → 1 · refreshing → 1 · idle`.
- `playground/foundations.test.tsx`: navigation-suite’s page/example placeholder assertions
  became positive assertions (`computeStatus(navigationSuite) === "ready"`, no
  `not-implemented-page`).
- `playground/App.test.tsx`: the “fully unimplemented entry” test had no missing components
  entry left. It now asserts the graduation (no components entry derives `missing`) plus
  the same detail/back routing; it does not delete the routing coverage.

## 6. Visual evidence

`tools/catalog-visual.mjs` previously captured Carousel as **missing** (page placeholder +
exactly six example placeholders); that capture would fail now and was replaced by ready
captures for all nine entries, each asserting derived `ready` (zero `not-implemented*`
elements) plus real demo nodes and, for the interactive ones, a real drive before the PNG:

- carousel: press item 1 → caption `Selected: 2 of 8`
- pull-to-refresh: press trigger → caption `refreshing`
- scrollbar: real CDP wheel → caption `scrollbar shown`, thumb visible on the right edge
- scroll-field: real drag moves the wheel → caption selection changes
- side-sheets: the standard dock asserts a non-collapsed host (`Host ≥ 300`) and visible body (`Body > 80`), presses close (reopen control appears, body gone) then reopen (body/host restored), then opens the modal → scrim and dock visible
- navigation-suite (700): press the rail Search destination → caption `Selected destination: Search`
- dynamic-color: press Next → source caption changes
- custom-brand-color: switch to Verde → source caption changes
- spacing: the official scale and applied layout

Final matrix: exit 0, **32/32 captures passed**, `artifacts/catalog/manifest.json`
`pass=true` (log `/tmp/nsh-md3e-catalog-visual-2026-10-31-final2.log`). The manifest records
`gitDirty=true` because these docs/visual files were the uncommitted changes being recorded
at capture time; every capture still asserted its testIDs and status. Artifacts are
on-demand evidence and are not committed. A post-commit clean-tree re-run was executed
after this record was committed (log `/tmp/nsh-md3e-catalog-visual-2026-10-31-clean.log`).

## 7. Boundaries: DEFERRED / UNVERIFIED / platform differences

- **System wallpaper dynamic color — DEFERRED.** nsh exposes no wallpaper/system-dynamic-color
  API (grep of the vendored nsh source finds none). The user-generated demo is a real
  user-chosen source; no wallpaper support is claimed.
- **Carousel continuous size morph — APPROXIMATED.** AndroidX lays pages at focal size and
  masks every frame; nsh cannot animate width or clip per item, so the official keyline
  widths rotate around the focal item on the snap. Every rest arrangement is official; the
  in-between growth is not. The headless engine also does not apply `snapToOffsets`, so the
  glide is visual-only; the offsets and the selection derived from the settled offset are
  asserted, not the animation.
- **Carousel parallax/fade and 28dp clipping** are real native bindings but visual-only
  headlessly; their math is pinned (`carouselParallax`, `carouselFadeAlpha`,
  `carouselMaskIntensity`).
- **Side sheets assume LTR.** nsh exposes no direction signal; the modal docks right with
  16dp leading corners. The modal entrance slide distance is fixed at the mounted width
  (relayout/future exits use the current width; an in-flight keyframe cannot be retargeted).
  The hub publishes no numeric focus-indicator rows; focus rides the framework components.
- **Navigation suite expanded = permanent drawer** by brief contract (androidx
  `NavigationSuiteScaffold` uses a rail at the top breakpoint). Recorded as a house decision.
- **Scrollbar fade frame / antialiased pixels** remain visual-only; the thumb/track
  placement is now proven by real laid-out frames, including a non-square viewport and a
  same-instance resize.
- **Scroll field** uses the infinite wrapping pager / one-row drag model; animated fling
  inertia is not exposed by nsh and is not claimed.
- **Spacing** values are the hub's published system scale only; custom units (e.g. `space225`)
  are deliberately not invented.

## 8. Final state

`git status --porcelain` clean after this docs commit · only the main worktree remains ·
`nsh.json` version/build untouched · nothing pushed · the submodule symlink never committed ·
`docs/records/` and `docs/acceptance-2026-10-30.md` unchanged.
