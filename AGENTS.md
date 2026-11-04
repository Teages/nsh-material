# AGENTS.md

Guidance for coding agents working in this repository.

## Project Overview

This is a **pnpm workspace** with one published library and one nsh **app** that consumes it. `nsh` code is written in TypeScript/TSX, built and run by the `nsh` CLI. It compiles to QuickJS bytecode and runs on native hosts (AppKit on macOS, GTK on Linux, Win32 on Windows).

- **Workspace:** `packages/*` plus `playground` (`pnpm-workspace.yaml`). The root `package.json` is the private app/tooling root and depends on the workspace package.
- **Library:** `packages/native-shell-material` — published as **`@teages/native-shell-material`**, TSX source with **no build step** (nsh compiles it; `exports`, `files` and the `sideEffects` list in its `package.json` are the distribution contract — keep them exact).
- **Consumer app (catalog):** the workspace package `@teages/nsh-md3e-playground` in `playground/` — app source under `playground/src/` (its entry `playground/src/App.tsx` calls `mount(App)` and imports the library by its package name; `playground/src/nsh.json` sits beside it because the bundler reads the manifest next to the opened entry) and its tests under `playground/tests/`. The root `App.tsx` is only a forwarding stub to `playground/src/App` (the nsh toolchain resolves the entry next to the root `nsh.json`, so it must stay).
- **Manifest:** `nsh.json` — app name, id (`com.example.nshmd3e`), version, build number. The library itself has no `nsh.json`: it is a module tree, not an app.
- **Tests:** `*.test.tsx` / `*.test.ts` files importing from `nsh/test`, all under
  `packages/native-shell-material/tests/`, which mirrors that package's `src/`
  (`tests/components/<family>/` with suites named `<family>.test.tsx` or
  `<family>-*.test.tsx`, `tests/foundation/<module>.test.tsx`, and the
  cross-family `tests/library-*.test.tsx` suites). `src/` holds no tests. The
  catalog app's own tests live beside its source, under `playground/tests/`.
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
  optional `data.ts`/`geometry.ts` modules), the baseline theme's `theme/tokens/*.ts`
  (plus `shape-data.ts`, the vendored shape constructions) and the vendored `color/`.
- **Component values and comments:** follow the material-3 skill's
  "Component conventions": values written directly in `tokens.ts` / the
  renderer, a `References` path list in each file header, and a one-line
  comment only for a choice the references leave open. `src/components/card/`
  is the reference family; every family follows this shape (no `token-data.ts`).
- **`.nsh/`** — generated editor types and build artifacts. Gitignored; never edit or commit.

The library has **no runtime npm dependencies**: imports like `nsh` and `nsh/test` resolve through the nsh toolchain itself (generated `.nsh/types`), never from `node_modules`, and its only dependency at all is the workspace link the catalog app uses (`@teages/native-shell-material: workspace:*`). Repo tooling (ESLint) lives in the root `devDependencies`; don't add app or library code that imports from `node_modules`.

## Commands

```sh
pnpm lint           # ESLint (antfu config); `pnpm lint:fix` to autofix
pnpm install        # links the workspace package; `nsh` itself needs no node_modules
nsh check           # type check (TypeScript 7 native compiler, downloaded on first use)
pnpm test           # tools/test-par.mts: the parallel headless runner (~21s on 10 cores;
                    # jobs default to 1.6 × cores, capped at 16; it prints the file/test
                    # totals and wall time)
nsh test <file>     # run one test file while iterating; --filter NAME narrows to named tests
nsh dev             # run with hot reload on this system's native host
nsh build           # bundle and compile to QuickJS bytecode
nsh run             # run in a development host (use --target for mobile/desktop/browser)
```

Always run `nsh check` and `tools/test-par.mts` after changes and ensure both pass
before committing. The layout rules the suite assumes are conventions, not
checks: the barrel exports every family and public foundation module exactly
once with unique names, component families depend on each other one way only,
`foundation/token/` imports nothing outside itself, `foundation/` never imports
a component or the barrel, the vendored `color/` stays leaf-level, `tests/`
mirrors `src/`, and `as unknown as` stays an interop-boundary assertion (a token
tree is addressed with `componentNode()`/`columnsAt()`, never a cast). Keep the
package's publishing contract exact too: `name`, `exports[".""]` →
`./src/index.ts`, `files: ["src"]`, and `sideEffects` listing only the test
files (without it the smallest real consumer — a themed Button — bundles
~555 KB instead of ~165 KB; with it set to `false` the package's own tests
report `0 tests`). Use `nsh test` directly only for a single file or `--filter`
iteration: bare `nsh test` runs every file serially and is much slower. Every
test opens its app on the manual clock (`open(..., { clock: {} })`): animations
then advance as fast as their frames render instead of at a real 60 Hz, which
cut the suite from ~91s to ~21s (a press costs ~115 ms — the engine's 100 ms
quiet window plus work — instead of ~400 ms). Keep that default in new tests.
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
- **Tests:** use `open("./App.tsx", { clock: {} })` from `nsh/test` (manual clock, see Commands), then `app.texts()`, `app.press(label)` to drive the UI headlessly. Component fixtures live in `playground/tests/fixtures/<name>.tsx` (no `.demo` suffix); a family test
opens them relative to its folder (`packages/native-shell-material/tests/components/<family>/` is 5 levels below the repo root, so
`../../../../../playground/tests/fixtures/…`; `tests/foundation/` is 4 levels, so `../../../../playground/tests/fixtures/…`;
`tests/library-*.test.tsx` is 3 levels, so `../../../playground/tests/fixtures/…`). The library-wide integration fixture is `playground/tests/fixtures/library.tsx`, opened by the `tests/library-*.test.tsx` suites and the time-picker suite. The bundler reads the manifest next to the opened entry, so `playground/src/nsh.json` and `playground/tests/fixtures/nsh.json` exist beside them; both manifests carry **identity only** (`name/id/version/build`, held by `playground/tests/manifests.test.ts`), while the system design tokens live in `packages/native-shell-material/src/foundation/theme/tokens/*.ts` (values only; provenance is an upstream reference path in each module's header) and each family's component values live in its `tokens.ts`. Catalog app tests live under `playground/tests/`; the component library's tests mirror its source under `packages/native-shell-material/tests/`.
- **Reduced motion:** animate with `springTo`/`timingTo` (they land at once under `reduceMotion()`), guard `LayoutAnimation` with `layoutAnimationAllowed()`, and spread `noTransitionWhenReduced()` after spatial/shape style transitions. Opacity/color fades and essential progress loops keep playing; `createMotion` lands itself through nsh. The policy is documented at the top of `foundation/motion.ts`.
- **Test ownership (audited 2026-11-04):** one declaration per contract. A suite split for parallelism (`slider-a`/`slider-b`, `dialog-*`, `menu-*`, `snackbar-*`, `fab-menu-*`, the `playground` batch splits) must not repeat a declaration in the other half — two halves re-testing the same fixture/actions are a duplicate, not coverage.
- **Never test the wiring (user directive 2026-11-04):** `comp.x.row → md.sys.color.y → md.ref.palette.y40 → #hex` is a pure declaration resolution, and the declarative `tokens.ts` / theme layers ARE the spec. No family test may probe a rendered color/type/geometry to re-prove a row resolves to its declared role, and no per-family `*-override.tsx` fixture may re-prove that an override wins — the token core owns both (`tests/foundation/component-tokens.test.tsx`, `comp-tokens-direct.test.tsx`, `material-theme.test.tsx`, `token-node.test.tsx`). Scheme flips (`appearance:` / `theme switching:`) and per-family token path/leaf-kind inventories are the same replay: the global walks in `tests/foundation/token-naming.test.tsx` own the row addresses and the form rule (every `*.color` leaf must be a role reference, a `derive`, `null` or `transparent`). What a family suite keeps is what a declaration cannot answer: interactions, gating, state machines, anatomy/slots, a11y strings, event ordering, the pure math whose expectation comes from an independent derivation, and the RULE that picks a declared row (the slot → line-count derivation stays; the line-count → height-row table does not — trust the comp declaration). Painted pixels are `tools/catalog-visual.mts`'s job; the renderer-side "does this component read its token tree" is review plus the no-literal-colour lint, not a probe.

## Git

- Commits: short imperative subject line, no trailing period.
- `.nsh/`, `target/`, `.zcode/` and `artifacts/` stay out of version control. `artifacts/` is on-demand visual evidence (`node tools/catalog-visual.mts`); the conformance baseline is the pinned Google spec (`.agents/skills/material-3/`) plus the headless suite, not committed screenshots. `tools/` holds the gate (`test-par.mts`) and the on-demand checks (`catalog-visual.mts`, `probe-buttons-a11y.mts`, `typeface-motion-probe.mts`); retired per-milestone probes survive only in git history, and their durable CDP lessons are summarised in `tools/README.md`.
- Releasing the library: bump `version` in `packages/native-shell-material/package.json`, then `pnpm --filter @teages/native-shell-material publish`. The root `nsh.json` version/build is the catalog app's own and is bumped only when asked.
- Bump `version` / `build` in `nsh.json` only when asked (the catalog app's manifest; the library's version lives in its own `package.json`).
- Commit at each verified refactor milestone (user directive 2026-10-31):
  the coordinating agent owns architecture and designates ONE worker-fast
  agent for commits and verification (max 3 fast agents concurrent; Git
  write operations serialized). Commit only after `nsh check` +
  `tools/test-par.mts`
  are green; if known failures stay open, the milestone is NOT complete —
  record an explicit checkpoint in the commit message and commit only with
  explicit user authorization. Never push without separate user
  authorization.

## Project Skills

`.agents/skills/` holds repo-specific skills. The local Material skill and its reference snapshots are tracked in this repository:

- **nsh-development** — working on this nsh app: vendors the nsh framework source (git submodule, pinned to v0.3.0) plus its full docs under `source-code/website/docs/`. Consult it before guessing nsh APIs, component props, or CLI flags. If `source-code/` is missing after a fresh clone, run `git submodule update --init --depth 1`.
- **material-3** — local Material Design 3 / M3 Expressive reference skill. Load it when implementing or reviewing Material UI. `SKILL.md` indexes the pinned m3.material.io documentation mirror and AndroidX Material3 source under `references/`; consult those sources for foundations and component requirements, and use nsh-development for framework APIs.
