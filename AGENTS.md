# AGENTS.md

Guidance for coding agents working in this repository.

## Project Overview

This is an **nsh** app: a native application written in TypeScript/TSX, built and run by the `nsh` CLI. It compiles to QuickJS bytecode and runs on native hosts (AppKit on macOS, GTK on Linux, Win32 on Windows).

- **Entry point:** the app lives in `playground/` — its entry `playground/App.tsx` calls `mount(App)`; the root `App.tsx` is only a forwarding stub (the nsh toolchain resolves the entry next to the root `nsh.json`, so it must stay).
- **Manifest:** `nsh.json` — app name, id (`com.example.nshmd3e`), version, build number.
- **Tests:** `*.test.tsx` / `*.test.ts` files importing from `nsh/test`, all
  under `tests/`, which mirrors `src/` (`tests/components/<family>/` with suites
  named `<family>.test.tsx` or `<family>-*.test.tsx`, `tests/foundation/<module>.test.tsx`,
  and the cross-family `tests/library-*.test.tsx` suites). `src/` holds
  no tests; `node tools/check-structure.mjs` enforces the mirror.
- **Library layout:** `src/index.ts` is the only public entry — code outside
  `src/` imports from it, never from a component file (tests are the one
  exception: they pin internals by relative path). Inside `src/`:
  `foundation/` (`token/` = the token core: provider, `md.*` read chain,
 vocabulary, readers — it imports nothing outside itself; `theme/` = the
 shipped baseline and theme-building tools; plus style math, motion, shape,
 icon) and
  `components/<family>/` (one folder per component: `index.tsx` = family entry
  re-exporting `./tokens`, `tokens.ts` = the family's `md.comp.*` values,
  optional `data.ts`/`geometry.ts` modules), the baseline theme's `theme/tokens/*.json`
  and the vendored `color/`.
- **Component values and comments:** follow the material-3 skill's
  "Component conventions": values written directly in `tokens.ts` / the
  renderer, a `References` path list in each file header, and a one-line
  comment only for a choice the references leave open. `src/components/card/`
  is the reference family; every family follows this shape (no `token-data.ts`).
- **`.nsh/`** — generated editor types and build artifacts. Gitignored; never edit or commit.

The app has **no runtime npm dependencies**: imports like `nsh` and `nsh/test` resolve through the nsh toolchain itself (generated `.nsh/types`), never from `node_modules`. A root `package.json` exists only for repo tooling — pnpm-managed `devDependencies` (ESLint) — so don't add app code that imports from `node_modules`.

## Commands

```sh
pnpm lint           # ESLint (antfu config); `pnpm lint:fix` to autofix
pnpm install        # repo tooling only; `nsh` itself needs no node_modules
nsh check           # type check (TypeScript 7 native compiler, downloaded on first use)
pnpm test           # tools/test-par.sh: the parallel headless runner (~92s at 8 jobs;
                    # it prints the file/test totals and wall time)
nsh test <file>     # run one test file while iterating; --filter NAME narrows to named tests
nsh dev             # run with hot reload on this system's native host
nsh build           # bundle and compile to QuickJS bytecode
nsh run             # run in a development host (use --target for mobile/desktop/browser)
```

Always run `nsh check` and `tools/test-par.sh` after changes and ensure both pass
before committing. `tools/test-par.sh` runs `node tools/check-structure.mjs`
first: that static guard enforces the directory layout, the barrel's one-line-
per-family coverage, unique export names, the no-deep-import firewall, the
dependency direction (foundation never imports a component; `color/` stays
leaf-level), the `tests/` mirror (`src/` holds no test file), the absence of
family-to-family cycles, and the `as unknown as` firewall (an interop-boundary
assertion is allowlisted per file with a reason; a token tree is addressed with
`componentNode()`/`columnsAt()`, never a cast), so a layout or type-escape
mistake fails in ~30ms even when the tests would pass. Use `nsh test` directly only for a single file or `--filter`
iteration: bare `nsh test` runs every file serially and is much slower. Tests
opening animation-heavy demos (infinite loops, ripples, timers) use the manual
clock (`open(..., { clock: {} })` + `app.clock.runFor`) so steps don't burn the
engine's 2s settle-per-step; follow that pattern in new tests.

## Framework Conventions

- **State:** use `signal()` from `nsh`; read with `count()`, update with `count.update(fn)`. No React — `signal`, `mount`, `View`, `Text` are the core API.
- **Styling:** Tailwind-like utility classes via the `class` prop for layout/chrome (`flex-row`, `p-4`, `rounded-full`, `pt-[env(safe-area-inset-top)]`), and `style` objects for everything visual. Color/shape/type/spacing values come from the token data through `md.*` nodes and `spacing()` — `style={{ backgroundColor: md.sys.color.surface() }}`, `style={{ ...md.sys.type.bodyLarge() }}`.
- **Components:** `View` (container/interactive, use `role="button"` + `onPress` for buttons) and `Text` (all text must be inside `Text`).
- **Safe areas:** respect insets with `pt-[env(safe-area-inset-top)]` etc. at the root view.
- **Tests:** use `open("./App.tsx")` from `nsh/test`, then `app.texts()`, `app.press(label)` to drive the UI headlessly. Component fixtures live in `playground/fixtures/<name>.tsx` (no `.demo` suffix); a family test
opens them relative to its folder (`tests/components/<family>/` is 3 levels deep, so
`../../../playground/…`; `tests/foundation/` is 2 levels deep, so `../../playground/…`). The library-wide integration fixture is `playground/fixtures/library.tsx`, opened by the `tests/library-*.test.tsx` suites and the time-picker suite. The bundler reads the manifest next to the opened entry, so `playground/nsh.json` and `playground/fixtures/nsh.json` exist beside it; all three manifests carry **identity only** (`name/id/version/build`, held by `playground/manifests.test.ts`), while the system design tokens live in `src/foundation/theme/tokens/*.json` and each family's component values live in its `tokens.ts`. Catalog app tests live beside the app (`playground/*.test.tsx`); the component library's tests mirror it under `tests/`.

## Git

- Commits: short imperative subject line, no trailing period.
- `.nsh/`, `target/`, `.zcode/` and `artifacts/` stay out of version control. `artifacts/` is on-demand visual evidence (`node tools/catalog-visual.mjs`); the conformance baseline is the pinned Google spec (`.agents/skills/material-3/`) plus the headless suite, not committed screenshots. `tools/` holds the current gates (`check-structure.mjs`, `test-par.sh`) and the on-demand live checks (`catalog-visual.mjs`, `probe-buttons-a11y.mjs`, `typeface-motion-probe.mjs`); retired per-milestone probes survive only in git history, and their durable CDP lessons are summarised in `tools/README.md`.
- Bump `version` / `build` in `nsh.json` only when asked.
- Commit at each verified refactor milestone (user directive 2026-10-31):
  the coordinating agent owns architecture and designates ONE worker-fast
  agent for commits and verification (max 3 fast agents concurrent; Git
  write operations serialized). Commit only after `nsh check` +
  `tools/test-par.sh`
  are green; if known failures stay open, the milestone is NOT complete —
  record an explicit checkpoint in the commit message and commit only with
  explicit user authorization. Never push without separate user
  authorization.

## Project Skills

`.agents/skills/` holds repo-specific skills. The local Material skill and its reference snapshots are tracked in this repository:

- **nsh-development** — working on this nsh app: vendors the nsh framework source (git submodule, pinned to v0.3.0) plus its full docs under `source-code/website/docs/`. Consult it before guessing nsh APIs, component props, or CLI flags. If `source-code/` is missing after a fresh clone, run `git submodule update --init --depth 1`.
- **material-3** — local Material Design 3 / M3 Expressive reference skill. Load it when implementing or reviewing Material UI. `SKILL.md` indexes the pinned m3.material.io documentation mirror and AndroidX Material3 source under `references/`; consult those sources for foundations and component requirements, and use nsh-development for framework APIs.
