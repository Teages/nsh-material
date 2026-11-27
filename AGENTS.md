# AGENTS.md

Guidance for coding agents working in this repository.

## Project Overview

This is an **nshm** (NSH module) repository: the root is the published module **`nsh-material`**, and the catalog app plus the repo tooling live inside it. `nsh` code is written in TypeScript/TSX, built and run by the `nsh` CLI. It compiles to QuickJS bytecode and runs on native hosts (AppKit on macOS, GTK on Linux, Win32 on Windows).

- **The module:** the repo root's `nsh.json` (`name`, `version`, `nsh`, `exports`) is the distribution contract — `nsh-material` → `src/index.ts`. Apps install it from a git tag (`nsh add github:Teages/nsh-md3e`) and pin it in `nsh.lock`; there is no npm package.
- **Library:** the repository root's `src/` — TSX source with **no build step** (nsh compiles it): the 43 component families, `foundation/`, and the suites under `tests/`. The specifier `nsh-material` resolves through the root manifest and the consuming app's `nsh.lock`; the example app is `examples/todo/`.
- **Consumer app (catalog):** `playground/` — a self-contained nsh app: entry `playground/App.tsx` calls `mount(App)` with `playground/nsh.json` beside it (the bundler reads the manifest next to the opened entry), app source under `playground/src/` (shell, registry, entries, ui) and tests under `playground/tests/`. It consumes the module as a local nshm: `playground/nsh.json` `"dependencies"` lists `{"nsh-material": {"path": ".."}}`, and the committed `playground/nsh.lock` records what it resolved to.
- **Manifests:** every opened entry carries an `nsh.json` beside it (`name`, `id`, `version`, `build`), because the bundler reads the one next to the opened entry: `playground/nsh.json` (the catalog app, id `com.example.nshmd3e`), `examples/todo/nsh.json` (the example app, id `com.example.nshmaterialtodo`), `tests/nsh.json` (the suite's harness app, id `com.example.nshmaterial.tests`), plus `playground/tests/fixtures/nsh.json` and `tests/fixtures/nsh.json` for the two fixtures' apps. The catalog app, its fixture and the example declare the module by path (`..`, `../../..`, `../..`) and carry the `nsh.lock` that resolves it beside the manifest; the suite's harness imports `../src` relatively, so it needs no dependency. The root `nsh.json` is the module's manifest, not an app: it names no `entry`, no `App.tsx` sits at the root, and `tests/` is the app `nsh check tests` / `nsh test tests` run against (its `App.tsx` is the harness no test opens).
- **Tests:** `*.test.tsx` / `*.test.ts` files — `describe`/`expect`/`open`/
  `test` all imported from `nsh/test` — under
  `tests/`, which mirrors `src/`
  (`tests/components/<family>/` with suites named `<family>.test.tsx` or
  `<family>-*.test.tsx`, `tests/foundation/<module>.test.tsx`, and the
  cross-family `tests/library-*.test.tsx` suites). `src/` holds no tests. The
  catalog app's own tests live beside its source, under `playground/tests/`.
  They run on **`nsh test`** (`nsh-testing`), nsh's own headless runner: each
  test file runs on an engine of its own, and files run `--jobs` at a time, so
  each test-owning directory is one run of its own — `pnpm test` runs
  `nsh test tests`, then `nsh test playground`, and `pnpm test:library` /
  `pnpm test:catalog` run one side. There is no pool, no config file and no
  watch mode; `-t` is `nsh test --filter NAME`.
- **Library layout:** `src/index.ts` is the only
  public entry — the catalog app imports the module specifier (`nsh-material`),
  never a component file (tests are the one exception: they pin internals by relative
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
- **Component values and comments:** follow `src/CONVENTIONS.md` ("Token
  contract", "Authoritative references"): values written directly in `tokens.ts` / the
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

The library has **no runtime npm dependencies**: imports like `nsh` and `nsh/test` resolve through the nsh toolchain itself (generated `.nsh/types`), never from `node_modules`, and the catalog app reaches the library through `playground/nsh.json`'s `"path": ".."` dependency and `playground/nsh.lock`, not through a package manager. Repo tooling (ESLint, the TypeScript compiler) lives in the root `devDependencies`; don't add app or library *runtime* code that imports from `node_modules` (tests import nothing from `node_modules` at all: `nsh/test` comes from the toolchain).

## Commands

```sh
pnpm lint           # ESLint (antfu config); `pnpm lint:fix` to autofix
pnpm install        # root tooling only (ESLint, TypeScript); nsh needs no node_modules
pnpm typecheck      # `nsh check tests`, `nsh check playground/App.tsx`, `nsh check examples/todo/App.tsx`, `nsh check screenshots`
pnpm test           # `nsh test tests`, then `nsh test playground`
pnpm test:library   # only the library's suite (90 files)
pnpm test:catalog   # only the catalog app's suite (38 files)
pnpm dev            # `nsh dev playground/App.tsx`; `pnpm dev:todo` for the example app
pnpm screenshots    # `nsh test screenshots --target macos`: one native PNG per catalog page
                    # into artifacts/screenshots/ (on demand; asserts nothing, not in `pnpm test`)
nsh test <path>     # one test file or directory while iterating;
                    # `nsh test --filter NAME` filters by test name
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
module's contract exact too: the root `nsh.json` names it `nsh-material` at the
version its release tag will carry, requires `nsh ^0.7`, and exports exactly
`"nsh-material": "src/index.ts"` — the only
public entry. Nothing in `src/` may do import-time work (module-level side
effects), which is what lets an app that imports one component drop the rest of
the library. The module has no `package.json` (the root one is tooling) and no
npm publish step: a release is a tag. Use `nsh test <path>` / `--filter NAME` while iterating: a
narrower run is proportionally faster. Every test opens its app on the manual clock (`open(..., { clock: {} })`):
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
lives in `tests/library-reduced-motion.test.tsx`, the reduced tests in the
fab/fab-menu/tabs/chip/carousel suites, and the policy unit tests in
`tests/foundation/motion.test.tsx`.

## Framework Conventions

- **State:** use `signal()` from `nsh`; read with `count()`, update with `count.update(fn)`. No React — `signal`, `mount`, `View`, `Text` are the core API.
- **Styling:** Tailwind-like utility classes via the `class` prop for layout/chrome (`flex-row`, `p-4`, `rounded-full`, `pt-[env(safe-area-inset-top)]`), and `style` objects for everything visual. Color/shape/type/spacing values come from the token data through `md.*` nodes and `spacing()` — `style={{ backgroundColor: md.sys.color.surface() }}`, `style={{ ...md.sys.type.bodyLarge() }}`.
- **Components:** `View` (container/interactive, use `role="button"` + `onPress` for buttons) and `Text` (all text must be inside `Text`).
- **Safe areas:** respect insets with `pt-[env(safe-area-inset-top)]` etc. at the root view.
- **Tests:** `test`/`expect`/`open` all come from `nsh/test` — use
  `open("./fixtures/<name>.tsx", { clock: {} })` from a library suite
  (manual clock, see Commands), then `app.texts()`, `app.press(label)` to
  drive the UI headlessly. Component fixtures live with the library, in
  `tests/fixtures/<name>.tsx` (no `.demo`
  suffix): they are the library's test screens, so they mount its components
  through its own entry (`../../src/index`) under one shared theme root,
  `tests/fixtures/test-theme.tsx`, and the library's suite runs without the
  catalog app. `playground/tests/fixtures/` keeps only the catalog's own
  fixture (`catalog-theme.tsx`). `nsh test` resolves an `open()` entry
  **relative to the test file**, so a library suite writes `./fixtures/…`
  (or `../fixtures/…` from `tests/components/<family>/`) and a playground
  suite writes `../App.tsx` / `./fixtures/…`. The
  library-wide integration fixture is
  `tests/fixtures/library.tsx`,
  opened by the `tests/library-*.test.tsx` suites and the time-picker suite.
  The bundler reads the manifest next to the opened entry, so
  `playground/nsh.json`, `playground/tests/fixtures/nsh.json`,
  `examples/todo/nsh.json`, `tests/nsh.json` and `tests/fixtures/nsh.json`
  exist beside their entries; they carry identity (`name/id/version/build`),
  and the three whose entries import the specifier (`playground/nsh.json`, the
  catalog fixture and `examples/todo/nsh.json`) also list `nsh-material` by
  path with an `nsh.lock` beside them,
  while the system design tokens live in
  `src/foundation/theme/tokens/*.ts` (values
  only; provenance is an upstream reference path in each module's header) and
  each family's component values live in its `tokens.ts`. Catalog app tests
  live under `playground/tests/`; the component library's tests mirror its
  source under `tests/`.
- **Page vs component (2026-11-04):** the library's suite never opens
  the catalog app entry (`playground/App.tsx`). A test that asserts a catalog PAGE (`entry-*`,
  `detail-page`, `example-*` panels, `*-catalog-*` demo captions) belongs in
  `playground/tests/` (`component-demos.test.tsx`,
  `styles-motion-transitions.test.tsx`, the `*-catalog.test.tsx` suites); a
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
  rule is written at `src/CONVENTIONS.md`
  ("The ring is the KEYBOARD cue") and guarded by `no-restricted-syntax` in
  `eslint.config.mjs`; whether the engine shows `focus-visible` is nsh's
  contract, not something this repo re-probes.
- **Test ownership (audited 2026-11-04):** one declaration per contract. A suite split for parallelism (`slider-a`/`slider-b`, `dialog-*`, `menu-*`, `snackbar-*`, `fab-menu-*`, the `playground` batch splits) must not repeat a declaration in the other half — two halves re-testing the same fixture/actions are a duplicate, not coverage.
- **Never test the wiring (user directive 2026-11-04):** `comp.x.row → md.sys.color.y → md.ref.palette.y40 → #hex` is a pure declaration resolution, and the declarative `tokens.ts` / theme layers ARE the spec. No family test may probe a rendered color/type/geometry to re-prove a row resolves to its declared role, and no per-family `*-override.tsx` fixture may re-prove that an override wins — the token core owns both (`tests/foundation/component-tokens.test.tsx`, `comp-tokens-direct.test.tsx`, `material-theme.test.tsx`, `token-node.test.tsx`). Scheme flips (`appearance:` / `theme switching:`) and per-family token path/leaf-kind inventories are the same replay: the global walks in `tests/foundation/token-naming.test.tsx` own the row addresses and the form rule (every `*.color` leaf must be a role reference, a `derive`, `null` or `transparent`). What a family suite keeps is what a declaration cannot answer: interactions, gating, state machines, anatomy/slots, a11y strings, event ordering, the pure math whose expectation comes from an independent derivation, and the RULE that picks a declared row (the slot → line-count derivation stays; the line-count → height-row table does not — trust the comp declaration). Painted pixels are nobody's assertion: `screenshots/` captures them on demand for a human to compare with the pinned pages, and the renderer-side "does this component read its token tree" is review plus the no-literal-colour lint, not a probe.

## Git

- Commits: short imperative subject line, no trailing period.
- `.nsh/`, `target/`, `.zcode/` and `artifacts/` stay out of version control. `artifacts/` is on-demand visual evidence (`pnpm screenshots`, i.e. `nsh test screenshots --target macos`, writing `artifacts/screenshots/`); the conformance baseline is the pinned Google spec (`.agents/skills/material-design/` pages plus the AndroidX source under `.agents/skills/material-implementation/`) plus the headless suite, not committed screenshots. The suite gate is `pnpm test` (`nsh test` per test-owning directory), and there is no browser/tooling script directory: `nsh test --target <host>` runs a test on a real host with `app.screenshot`, `app.layout`, `app.accessibility` and `app.viewStyle`, so an assertion lives in a suite and a picture is evidence (`screenshots/`), never a portable probe script.
- Releasing the library: bump `version` in the root `nsh.json`, then tag the release commit `vX.Y.Z` (the tag must match that version) and push the tag — an nshm's versions are its git tags, and consumers reach it with `nsh upgrade`.
- Bump `version` / `build` in `playground/nsh.json` only when asked (the catalog app's manifest; the library's version lives in the root `nsh.json`).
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

`.agents/skills/` holds repo-specific skills. The Material references are split between two skills, both CLI-installed from [`Teages/material-docs`](https://github.com/Teages/material-docs): the design pages in `material-design`, the AndroidX source in `material-implementation`. Neither is in git.

- **nsh-development** — working on this nsh app: vendors the nsh framework source (git submodule, pinned to v0.6.0) plus its full docs under `source-code/website/docs/`. Consult it before guessing nsh APIs, component props, or CLI flags. If `source-code/` is missing after a fresh clone, run `git submodule update --init --depth 1`.
- **material-design** — the m3.material.io design pages (the “hub” the code
  comments name), with local page images, the `develop/` platform pages, and the
  published token tables under `tokens/` (`tokens/data/<id>.json` is the page's
  table as machine-readable JSON, `tokens/index.json` maps ids to pages). `SKILL.md`
  says which page answers what; the page is the requirement.
- **material-implementation** — the pinned AndroidX Material3 and
  `androidx.graphics-shapes` source: `source/androidx-material3/` (components,
  `tokens/`, `internal/`, `carousel/`, `pulltorefresh/`) and
  `source/androidx-graphics-shapes/`, plus `INDEX.md` (design page → the files that
  implement it), `snapshot.json` (the upstream commit, its date, and a sha256 per
  vendored file) and a `SKILL.md` that explains how to read a `*Tokens.kt` file and
  the order to read a component file in. It answers the code behind a value;
  `material-design` answers what the design requires. Load it when implementing or
  reviewing Material UI, and use nsh-development for framework APIs.

Both Material skills are **not vendored**: `skills-lock.json` pins the source
commit and content hash for each, and their content under `.agents/skills/` is
gitignored. After a fresh clone run `pnpx skills experimental_install` (add
`--frozen-lockfile` in CI) to restore both at the pinned commit; `pnpx skills
update` moves the pin forward. The CLI authenticates private sources through your
git credential helper, `gh`, SSH, or `GITHUB_TOKEN`/`GH_TOKEN`.
