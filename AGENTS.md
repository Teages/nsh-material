# AGENTS.md

Guidance for coding agents working in this repository.

## Project Overview

This is a **pnpm workspace** with one published library and one nsh **app** that consumes it. `nsh` code is written in TypeScript/TSX, built and run by the `nsh` CLI. It compiles to QuickJS bytecode and runs on native hosts (AppKit on macOS, GTK on Linux, Win32 on Windows).

- **Workspace:** `packages/*` plus `playground` (`pnpm-workspace.yaml`). The root `package.json` is the private tooling root and depends on the workspace packages.
- **Library:** `packages/native-shell-material` — published as **`@teages/native-shell-material`**, TSX source with **no build step** (nsh compiles it; `exports`, `files` and `sideEffects` in its `package.json` are the distribution contract — keep them exact).
- **Consumer app (catalog):** the workspace package `@teages/nsh-md3e-playground` in `playground/` — a self-contained nsh app whose root is the package directory: entry `playground/App.tsx` calls `mount(App)` with `playground/nsh.json` beside it (the bundler reads the manifest next to the opened entry), app source under `playground/src/` (shell, registry, entries, ui) and tests under `playground/tests/`. The repo root has no `App.tsx` and no `nsh.json` — it is tooling only.
- **Manifests:** every opened entry carries an identity-only `nsh.json` (`name`, `id`, `version`, `build`) beside it, because the bundler reads the one next to the opened entry: `playground/nsh.json` (the catalog app, id `com.example.nshmd3e`), plus `playground/tests/fixtures/nsh.json` and `packages/native-shell-material/tests/fixtures/nsh.json` for the two fixtures' apps. The library itself has no `nsh.json` — it is a module tree, not an app; its unpublished example app `packages/native-shell-material/App.tsx` runs without one and anchors the package's `nsh dev` / `nsh check`.
- **Tests:** `*.spec.tsx` / `*.spec.ts` files — `describe`/`expect`/`test`
  imported from `vitest`, `open` from `nsh/test` — all under
  `packages/native-shell-material/tests/`, which mirrors that package's `src/`
  (`tests/components/<family>/` with suites named `<family>.spec.tsx` or
  `<family>-*.spec.tsx`, `tests/foundation/<module>.spec.tsx`, and the
  cross-family `tests/library-*.spec.tsx` suites). `src/` holds no tests. The
  catalog app's own tests live beside its source, under `playground/tests/`.
  They run through **`@teages/vitest-native-shell`**
  (`packages/vitest-native-shell/`), a Vitest custom pool whose execution
  engine is nsh's QuickJS runtime: the Vitest CLI, reporters, watch mode and
  `-t` filtering stay native, nsh executes. Each test-owning package declares
  its own `vitest.config.ts` **project** (`native-shell-material`,
  `playground`), wired up by the root config (`projects: ['packages/*',
  'playground']`). A project's pool anchors at its own package directory —
  the pool's boot file lives there — so each side runs and fails on its own
  (`pnpm test --project native-shell-material` / `pnpm test --project
  playground`). Vitest is pinned to the 4.x line
  (`@vitest/runner` publishes `startTests` and the task utilities; vitest 5
  inlined the package — move up when v5 exposes the API again; see the package
  README).
- **Library layout:** `packages/native-shell-material/src/index.ts` is the only
  public entry — the catalog app imports the package specifier, never a
  component file (tests are the one exception: they pin internals by relative
  path). Inside `src/`:
  `foundation/` (`token/` = the token core: provider, `md.*` read chain,
 vocabulary, readers — it imports nothing outside itself; `theme/` = the
 shipped baseline and theme-building tools; plus style math, motion, shape,
 icon) and
  `components/<family>/` (one folder per component: `index.tsx` = family entry
  re-exporting `./tokens`, `tokens.ts` = the family's `md.comp.*` values,
  optional split-out modules named by layer — `data.ts`, `geometry.ts`,
  `layout.ts`, `model.ts`, `gesture.ts`/`keys.ts`, one file per rendered layer;
  `slider/` is the reference, see `src/CONVENTIONS.md` "Repo layout"), the baseline theme's `theme/tokens/*.ts`
  (plus `shape-data.ts`, the vendored shape constructions) and the vendored `color/`.
- **Component values and comments:** follow the material-3 skill's
  "Component conventions": values written directly in `tokens.ts` / the
  renderer, a `References` path list in each file header, and only an
  **anomaly** commented. A file header is one line of "what this is" plus
  its `References:` paths; a component's doc comment says what it renders; a
  prop's comment describes the field and its values. If the code says what it
  does, it gets no comment. Anything else must name the original problem (the
  symptom that forced the deviation); upstream-caused workarounds carry a
  removal condition, `TODO(<owner>): <symptom> — remove when <condition>`, and
  house-owned divergences are `NOTE: <symptom>`. Global decisions (hub vs
  androidx, reactivity, reduced motion, focus rings) live in
  `src/CONVENTIONS.md`, never repeated per file. `src/components/card/` is the
  reference family; every family follows this shape (no `token-data.ts`).
- **`.nsh/`** — generated editor types and build artifacts. Gitignored; never edit or commit.

The library has **no runtime npm dependencies**: imports like `nsh` and `nsh/test` resolve through the nsh toolchain itself (generated `.nsh/types`), never from `node_modules`, and its only dependency at all is the workspace link the catalog app uses (`@teages/native-shell-material: workspace:*`). Repo tooling (ESLint, Vitest) lives in the root `devDependencies`; don't add app or library *runtime* code that imports from `node_modules` (the specs' `vitest` import is the one sanctioned exception).

## Commands

```sh
pnpm lint           # ESLint (antfu config); `pnpm lint:fix` to autofix
pnpm install        # links the workspace packages; `nsh` itself needs no node_modules
pnpm typecheck      # root tsc (tools, vitest configs) + per-package `nsh check`, recursive
pnpm test           # vitest run: every project through its own nsh pool
pnpm test --project native-shell-material   # only the library's suite (71 files)
pnpm test --project playground              # only the catalog app's suite (38 files)
pnpm test <path>    # one spec file while iterating; `pnpm test -t NAME` filters by name
nsh dev             # run with hot reload — inside a package directory
                    # (playground/, packages/native-shell-material/) or pass the
                    # entry: nsh dev playground/App.tsx
nsh build           # bundle and compile to QuickJS bytecode
nsh run             # run in a development host (use --target for mobile/desktop/browser)
```

Always run `pnpm typecheck` and `pnpm test` after changes and ensure both pass
before committing. The layout rules the suite assumes are conventions, not
checks: the barrel exports every family and public foundation module exactly
once with unique names, component families depend on each other one way only,
`foundation/token/` imports nothing outside itself, `foundation/` never imports
a component or the barrel, the vendored `color/` stays leaf-level, `tests/`
mirrors `src/`, and `as unknown as` stays an interop-boundary assertion (a token
tree is addressed with `componentNode()`/`columnsAt()`, never a cast). Keep the
package's publishing contract exact too: `name`, `exports[".""]` →
`./src/index.ts`, `files: ["src"]`, and `sideEffects: ["*.test.ts"]` (nothing
in `src/` has module-level side effects, so the package must stay
side-effect-free for tree-shaking — a themed-Button web probe builds 68.8 KB
js / 73.7 KB bytecode side-effect-free and 207.5 KB / 198.6 KB marked
side-effectful). Use `pnpm test <path>` / `-t` while iterating: the pool
batches whatever Vitest hands it, and a narrower run is proportionally
faster. Every test opens its app on the manual clock (`open(..., { clock: {} })`):
animations then advance as fast as their frames render instead of at a real
60 Hz, cutting the suite to a fraction of real-time animation waits (a press
costs ~115 ms — the engine's 100 ms quiet window plus work — instead of
~400 ms). Keep that default in new tests.
When an assertion waits for what a *timer* does (`waitFor(..., { state: 'gone' })`
on an auto-dismiss, a poll that flips a phase), move the clock explicitly with
`await app.clock.runFor(ms)` first: under a manual clock a `waitFor` window does
not advance the app's time and the step sits until its timeout. Only tests that
assert real-time behaviour itself open on the system clock.

Reduced motion is a product feature, not a test accelerator: the manual clock
already renders frames as fast as the engine can, while every step pays the
fixed 100 ms quiet window (measured: 4.6–4.7 s both ways over a dialog's
80-step open/close bench, <1%). Opening suites with `reducedMotion: true`
would also stop exercising the animated exit→unmount paths. Its coverage
lives in `tests/library-reduced-motion.spec.tsx`, the reduced tests in the
fab/fab-menu/tabs/chip/carousel suites, and the policy unit tests in
`tests/foundation/motion.spec.tsx`.

## Framework Conventions

- **State:** use `signal()` from `nsh`; read with `count()`, update with `count.update(fn)`. No React — `signal`, `mount`, `View`, `Text` are the core API.
- **Styling:** Tailwind-like utility classes via the `class` prop for layout/chrome (`flex-row`, `p-4`, `rounded-full`, `pt-[env(safe-area-inset-top)]`), and `style` objects for everything visual. Color/shape/type/spacing values come from the token data through `md.*` nodes and `spacing()` — `style={{ backgroundColor: md.sys.color.surface() }}`, `style={{ ...md.sys.type.bodyLarge() }}`.
- **Components:** `View` (container/interactive, use `role="button"` + `onPress` for buttons) and `Text` (all text must be inside `Text`).
- **Safe areas:** respect insets with `pt-[env(safe-area-inset-top)]` etc. at the root view.
- **Tests:** `test`/`expect` come from `vitest`, `open` from `nsh/test` — use
  `open("./tests/fixtures/<name>.tsx", { clock: {} })` from a library suite
  (manual clock, see Commands), then `app.texts()`, `app.press(label)` to
  drive the UI headlessly. Component fixtures live with the library, in
  `packages/native-shell-material/tests/fixtures/<name>.tsx` (no `.demo`
  suffix): they are the library's test screens, so they mount its components
  through its own entry (`../../src/index`) under one shared theme root,
  `tests/fixtures/test-theme.tsx`, and the package's suite runs without the
  catalog app. `playground/tests/fixtures/` keeps only the catalog's own
  fixture (`catalog-theme.tsx`). Under the vitest pool a spec's `open()` paths
  resolve against the **boot file's directory**, and each project's pool
  writes that boot into its own package directory — so paths are
  package-relative: `./tests/fixtures/…` from a library suite, `./App.tsx`
  from a playground suite. The
  library-wide integration fixture is
  `packages/native-shell-material/tests/fixtures/library.tsx`,
  opened by the `tests/library-*.spec.tsx` suites and the time-picker suite.
  The bundler reads the manifest next to the opened entry, so
  `playground/nsh.json`, `playground/tests/fixtures/nsh.json` and
  `packages/native-shell-material/tests/fixtures/nsh.json` exist
  beside their entries; they carry **identity only**
  (`name/id/version/build`),
  while the system design tokens live in
  `packages/native-shell-material/src/foundation/theme/tokens/*.ts` (values
  only; provenance is an upstream reference path in each module's header) and
  each family's component values live in its `tokens.ts`. Catalog app tests
  live under `playground/tests/`; the component library's tests mirror its
  source under `packages/native-shell-material/tests/`.
- **Page vs component (2026-11-04):** the library's suite never opens
  the catalog app entry (`playground/App.tsx`). A test that asserts a catalog PAGE (`entry-*`,
  `detail-page`, `example-*` panels, `*-catalog-*` demo captions) belongs in
  `playground/tests/` (`component-demos.spec.tsx`,
  `styles-motion-transitions.spec.tsx`, the `*-catalog.spec.tsx` suites); a
  test that asserts a COMPONENT belongs in the library's suite driving its own
  fixture. Reusing a catalog page as a stand-in fixture is what this split
  removed — when a variant has no fixture row, add the row to
  `tests/fixtures/<family>.tsx` instead of opening the app.
- **Reduced motion:** animate with `springTo`/`timingTo` (they land at once under `reduceMotion()`), guard `LayoutAnimation` with `layoutAnimationAllowed()`, and spread `noTransitionWhenReduced()` after spatial/shape style transitions. Opacity/color fades and essential progress loops keep playing; `createMotion` lands itself through nsh. The policy is documented at the top of `foundation/motion.ts`.
- **Focus rings are the keyboard's cue (2026-11-18):** the Material focus
  indicator is the *keyboard* focus indicator
  (`.agents/skills/material-design/references/foundations/interaction/states/applying-states.md`
  §Focused), and nsh already decides it: `focus-visible` shows for a focus the
  keyboard moved, while a focus the app moves after a press or a tap — an
  open pass (`ref.focus()` on the first row, the first control, a drawer
  destination) — shows `focus:` alone
  (`crates/nsh-core/src/core/classes.rs` `focus_shows`). So the focus *state
  layer* goes on `focusStyle` / `focus:`, the *ring* on `focusVisibleStyle` /
  `focus-visible:` only, and the resting `style` paints no ring at all. A ring
  on `focusStyle` or on the resting style frames the first item after every
  mouse click — the menu rows, the drawer destinations, cards, FABs and the
  scroll field all did. The one exception is a frame that is not itself a stop
  (a state-layer overlay, a web chip/checkbox face, a segmented shell): it
  paints from the control's `focused` signal and says why in a comment. The
  rule is written at `packages/native-shell-material/src/CONVENTIONS.md`
  ("The ring is the KEYBOARD cue"), guarded by `no-restricted-syntax` in
  `eslint.config.mjs`, and probed in the live DOM by
  `tools/probe-menu-a11y.mts` (pointer open: no ring; first key: ring).
- **Test ownership (audited 2026-11-04):** one declaration per contract. A suite split for parallelism (`slider-a`/`slider-b`, `dialog-*`, `menu-*`, `snackbar-*`, `fab-menu-*`, the `playground` batch splits) must not repeat a declaration in the other half — two halves re-testing the same fixture/actions are a duplicate, not coverage.
- **Never test the wiring (user directive 2026-11-04):** `comp.x.row → md.sys.color.y → md.ref.palette.y40 → #hex` is a pure declaration resolution, and the declarative `tokens.ts` / theme layers ARE the spec. No family test may probe a rendered color/type/geometry to re-prove a row resolves to its declared role, and no per-family `*-override.tsx` fixture may re-prove that an override wins — the token core owns both (`tests/foundation/component-tokens.spec.tsx`, `comp-tokens-direct.spec.tsx`, `material-theme.spec.tsx`, `token-node.spec.tsx`). Scheme flips (`appearance:` / `theme switching:`) and per-family token path/leaf-kind inventories are the same replay: the global walks in `tests/foundation/token-naming.spec.tsx` own the row addresses and the form rule (every `*.color` leaf must be a role reference, a `derive`, `null` or `transparent`). What a family suite keeps is what a declaration cannot answer: interactions, gating, state machines, anatomy/slots, a11y strings, event ordering, the pure math whose expectation comes from an independent derivation, and the RULE that picks a declared row (the slot → line-count derivation stays; the line-count → height-row table does not — trust the comp declaration). Painted pixels are `tools/catalog-visual.mts`'s job; the renderer-side "does this component read its token tree" is review plus the no-literal-colour lint, not a probe.

## Git

- Commits: short imperative subject line, no trailing period.
- `.nsh/`, `target/`, `.zcode/` and `artifacts/` stay out of version control. `artifacts/` is on-demand visual evidence (`node tools/catalog-visual.mts`); the conformance baseline is the pinned Google spec (`.agents/skills/material-design/` pages plus the AndroidX source under `.agents/skills/material-3/`) plus the headless suite, not committed screenshots. `tools/` holds the on-demand checks (`catalog-visual.mts`, `probe-buttons-a11y.mts`, `probe-menu-a11y.mts`, `probe-bottom-sheet-entrance.mts`, `probe-navigation-drawer-edge.mts`, `typeface-motion-probe.mts`); the suite gate is `pnpm test` (Vitest via `@teages/vitest-native-shell` — the former `test-par.mts` runner is retired). Retired per-milestone probes survive only in git history, and their durable CDP lessons are summarised in `tools/README.md`.
- Releasing the library: bump `version` in `packages/native-shell-material/package.json`, then `pnpm --filter @teages/native-shell-material publish`.
- Bump `version` / `build` in `playground/nsh.json` only when asked (the catalog app's manifest; the library's version lives in its own `package.json`).
- Commit at each verified refactor milestone (user directive 2026-10-31):
  the coordinating agent owns architecture and designates ONE worker-fast
  agent for commits and verification (max 3 fast agents concurrent; Git
  write operations serialized). Commit only after `nsh check` +
  `pnpm test`
  are green; if known failures stay open, the milestone is NOT complete —
  record an explicit checkpoint in the commit message and commit only with
  explicit user authorization. Never push without separate user
  authorization.

## Project Skills

`.agents/skills/` holds repo-specific skills. The Material references are split between two of them: the design pages come from a skills-CLI install, the AndroidX source is vendored here.

- **nsh-development** — working on this nsh app: vendors the nsh framework source (git submodule, pinned to v0.6.0) plus its full docs under `source-code/website/docs/`. Consult it before guessing nsh APIs, component props, or CLI flags. If `source-code/` is missing after a fresh clone, run `git submodule update --init --depth 1`.
- **material-3** — Material Design 3 / M3 Expressive implementation reference: the vendored AndroidX Material3 (and `androidx-graphics-shapes`) source under `references/`, plus `SKILL.md`'s component conventions and the mapping from page requirements to those sources. Load it when implementing or reviewing Material UI, and use nsh-development for framework APIs.
- **material-design** — the m3.material.io design pages (the “hub” the code comments name), from
  [`Teages/material-docs`](https://github.com/Teages/material-docs), with local page
  images and the `develop/` platform pages. It is **not vendored**:
  `skills-lock.json` pins the source commit and content hash, and the skill content in
  `.agents/skills/material-design/` is gitignored. After a fresh clone run
  `pnpx skills experimental_install` (add `--frozen-lockfile` in CI) to restore it
  at the pinned commit; `pnpx skills update` moves the pin forward. The CLI
  authenticates private sources through your git credential helper, `gh`, SSH, or
  `GITHUB_TOKEN`/`GH_TOKEN`.
