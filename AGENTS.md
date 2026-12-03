# AGENTS.md

Guidance for coding agents working in this repository.

## Project Overview

This is an **nshm** (NSH module) repository: the root is the published module **`nsh-material`**, and the per-component playgrounds, the docs site that embeds them, and the repo tooling live inside it. `nsh` code is written in TypeScript/TSX, built and run by the `nsh` CLI. It compiles to QuickJS bytecode and runs on native hosts (AppKit on macOS, GTK on Linux, Win32 on Windows).

- **The module:** the repo root's `nsh.json` (`name`, `version`, `nsh`, `exports`) is the distribution contract — `nsh-material` → `src/index.ts`. Apps install it from a git tag (`nsh add github:Teages/nsh-md3e`) and pin it in `nsh.lock`; there is no npm package.
- **Library:** the repository root's `src/` — TSX source with **no build step** (nsh compiles it): the 43 component families, `foundation/`, and the suites under `tests/`. The specifier `nsh-material` resolves through the root manifest and the consuming app's `nsh.lock`; the example app is `examples/todo/`.
- **Playgrounds:** `playgrounds/` — one nsh app per catalog entry (58: Foundations / Styles / Components, the m3.material.io information architecture), each putting its component behind **knobs** so a person, a test or an agent observes any combination of its props without writing code, plus one **example** per knob worth seeing side by side (the subject once per value of it, declared as data). Every state is a flat set of parameters (`view`, `scheme`, the knobs' names, the stage's), so the docs embeds, the player page, a test's `host.params` and the bar's view menu all speak the same address. `playgrounds/README.md` is the full contract; in short: `playgrounds/<entry id>/` holds `entry.ts` (the registry entry: metadata, the knob view's knobs, its examples — pure data), `playground.tsx` (the declaration: `definePlayground(entry, { knobs, render })`), `App.tsx` (mounts it), `<entry id>.test.tsx` and an optional `page.md` (the docs page's prose); `kit/` is the framework (the bar and its panel, the stage, the event strip); `registry/` only orders the entries and pins the fixed inventory. The whole directory is ONE app: `playgrounds/nsh.json` (`"entry": "App.tsx"`, which lists every playground) names `{"nsh-material": {"path": ".."}}` and `playgrounds/nsh.lock` pins it — a nested entry resolves it because the manifest's `"entry"` sits above every playground.
- **Manifests:** every opened entry carries an `nsh.json` beside it or above it (`name`, `id`, `version`, `build`), because the bundler reads the one next to the opened entry, else the nearest one above whose `"entry"` covers it: `playgrounds/nsh.json` (the playgrounds, id `com.example.nshmd3e.playgrounds`), `examples/todo/nsh.json` (the example app, id `com.example.nshmaterialtodo`), `tests/nsh.json` (the suite's harness app, id `com.example.nshmaterial.tests`) and `tests/fixtures/nsh.json` for the fixtures' app. The playgrounds and the example declare the module by path (`..`, `../..`) and carry the `nsh.lock` that resolves it beside the manifest; the suite's harness imports `../src` relatively, so it needs no dependency. The root `nsh.json` is the module's manifest, not an app: it names no `entry`, no `App.tsx` sits at the root, and `tests/` is the app `nsh check tests` / `nsh test tests` run against (its `App.tsx` is the harness no test opens).
- **Tests:** `*.test.tsx` / `*.test.ts` files — `describe`/`expect`/`open`/
  `test` all imported from `nsh/test` — under
  `tests/`, which mirrors `src/`
  (`tests/components/<family>/` with suites named `<family>.test.tsx` or
  `<family>-*.test.tsx`, `tests/foundation/<module>.test.tsx`, and the
  cross-family `tests/library-*.test.tsx` suites). `src/` holds no tests. Each
  playground's own test sits beside it (`playgrounds/<entry id>/<entry id>.test.tsx`)
  and the framework's is `playgrounds/kit/kit.test.tsx`.
  They run on **`nsh test`** (`nsh-testing`), nsh's own headless runner: each
  test file runs on an engine of its own, and files run `--jobs` at a time, so
  each test-owning directory is one run of its own — `pnpm test` runs
  `nsh test tests`, then `nsh test playgrounds`, and `pnpm test:library` /
  `pnpm test:playgrounds` run one side. There is no pool, no config file and no
  watch mode; `nsh test --filter NAME` filters by name (0.8.0 has no `-t` short flag).
- **Library layout:** `src/index.ts` is the only
  public entry — the playgrounds import the module specifier (`nsh-material`),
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

The library has **no runtime npm dependencies**: imports like `nsh` and `nsh/test` resolve through the nsh toolchain itself (generated `.nsh/types`), never from `node_modules`, and the playgrounds reach the library through `playgrounds/nsh.json`'s `"path": ".."` dependency and `playgrounds/nsh.lock`, not through a package manager. Repo tooling (ESLint, the TypeScript compiler) lives in the root `devDependencies`; don't add app or library *runtime* code that imports from `node_modules` (tests import nothing from `node_modules` at all: `nsh/test` comes from the toolchain).

## Commands

```sh
pnpm lint           # ESLint (antfu config); `pnpm fmt` to autofix and format
pnpm install        # root tooling only (ESLint, TypeScript, VitePress); nsh needs no node_modules
pnpm typecheck      # `nsh check tests`, `nsh check playgrounds`, `nsh check examples/todo/App.tsx`, `nsh check screenshots`
pnpm test           # `nsh test tests`, then `nsh test playgrounds`
pnpm test:library   # only the library's suite
pnpm test:playgrounds  # only the playgrounds' suites (one file per entry, plus the kit's and the registry's)
pnpm dev            # `nsh dev examples/todo/App.tsx`; one playground: `nsh dev playgrounds/<id>/App.tsx`
pnpm play:build     # what the docs embed: one bundle per playground and the shared runtime (docs/.vitepress/play.mjs)
pnpm docs:dev       # `pnpm play:build`, then VitePress at http://localhost:5173/
pnpm docs:build     # the site; it fails while an entry lacks a built playground (DOCS_REQUIRE_PLAYGROUNDS=1)
pnpm screenshots    # `nsh test screenshots --target macos`: one native PNG per playground
                    # into artifacts/screenshots/ (on demand; asserts nothing, not in `pnpm test`)
nsh test <path>     # one test file or one playground's directory while iterating;
                    # `nsh test --filter NAME` filters by test name
echo 'await app.press("id:expand"); console.log(app.texts())' | nsh test playgrounds/<id>/App.tsx   # steps on stdin, no test file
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
version its release tag will carry, requires `nsh ^0.8`, and exports exactly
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
  `tests/fixtures/test-theme.tsx`. `nsh test` resolves an `open()` entry
  **relative to the running test file** (not the module that calls `open`),
  so a library suite writes `./fixtures/…` (or `../../fixtures/…` from
  `tests/components/<family>/`), opens a family's playground through
  `openPlayground(id, params, options)` from `tests/playground.ts` (which
  assumes the `tests/components/<family>/` depth; `root` overrides it), and a
  playground's own test writes `./App.tsx` through `openPlayground` from
  `playgrounds/kit/testing.ts` (the manual clock, launch parameters, and
  third the window's size). The
  library-wide integration fixture is `tests/fixtures/library.tsx`, opened by
  the `tests/library-*.test.tsx` suites and the time-picker suite. The
  bundler reads the manifest next to the opened entry, else the nearest one
  above whose `"entry"` covers it, so `playgrounds/nsh.json`,
  `examples/todo/nsh.json`, `tests/nsh.json` and `tests/fixtures/nsh.json`
  are the manifests; they carry identity (`name/id/version/build`), and the
  two whose entries import the specifier (`playgrounds/nsh.json` and
  `examples/todo/nsh.json`) also list `nsh-material` by path with an
  `nsh.lock` beside them, while the system design tokens live in
  `src/foundation/theme/tokens/*.ts` (values
  only; provenance is an upstream reference path in each module's header) and
  each family's component values live in its `tokens.ts`. The component
  library's tests mirror its source under `tests/`; each playground's sit
  beside it.
- **Playground vs component (revised 2026-11-27):** a test that asserts a
  COMPONENT belongs in the library's suite; a playground's test file asserts
  only what the playground itself adds — the wiring of its `render`: the
  subject takes `ctx.testID`, an interaction reaches `ctx.emit` (the event
  strip, or the `playground.event` posts), a knob reaches the subject where
  the tree shows it. WHICH screen a library test drives depends on what it
  asserts:
  - **Prop combinations go through the playground.** What a set of prop
    values does — press/change routing per instance, the gates (`disabled`,
    `loading`, `readOnly`, …), which slots render, the role or name a prop
    leaves, the platform press branches, a live prop flip on one mounted
    instance — is asserted in `tests/components/<family>/<family>-playground.test.tsx`
    by opening the family's playground with `openPlayground` from
    `tests/playground.ts`. The combination is an address
    (`{ view: 'size', variant: 'tonal', disabled: true }`: an example sweeps
    one knob, the others held), a live flip is the panel's control
    (`id:expand`, then `id:knob-<name>[-<option>]`), and a result is read from
    the subject's tree (`id:subject`, `id:subject-<slug>`) or from
    `events(app, name)` — each `playground.event` post carries its instance's
    caption. Sweep the domain (every variant × every size) rather than one
    hand-picked row: that breadth is the reason this path exists. Reference:
    `tests/components/button/button-playground.test.tsx`.
  - **Everything a playground cannot hold stays on a fixture**
    (`tests/fixtures/<family>.tsx`): a caller-owned flow beyond what the
    component needs to be driven, a theme provider or override, several
    components together (keyboard traversal across controls, focus
    restoration, overlays rooted at the app root, `library.tsx`'s
    integration), a JSX slot prop no knob carries, an `onLayout` frame probe,
    and keyboard tests that start from the first Tab (the playground's bar
    buttons come first). When a migration leaves a fixture row unused, delete
    the row; delete the fixture once no suite opens it.
  - A playground may gain a knob or an example only when the playground rules
    below already call for it (a prop that changes what the component renders
    or how it behaves, a controlled value's state living in the `render`) —
    never a test-only knob, a probe or a theme override. Its addresses (knob
    names, example ids, caption slugs) are now a contract the library's suite
    reads: renaming one is a breaking change for `tests/`.
  The framework's own contract (the bar and
  panel, the view menu, the stage, examples, what an embedding page is told)
  is `playgrounds/kit/kit.test.tsx`'s, and the catalog's data invariants
  against the fixed inventory are `playgrounds/registry/registry.test.tsx`'s.
- **Playgrounds (2026-11-27):** a playground shows the component and nothing
  a caller would own — no theme override around the subject, no app-owned flow
  beyond what the component needs to be driven (a controlled value's state
  lives in the `render`). Its knobs are the component's props that change what
  it renders or how it behaves, named after them, and a prop the component
  reads once (in its body) gets `{ remount: true }`. An example sweeps ONE
  knob. The entry (`entry.ts`) is pure data — the docs import it — and
  `definePlayground` refuses an entry whose knobs or examples disagree with
  the declaration. `playgrounds/README.md` has the rest (knob kinds, test ids,
  addresses).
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
- **Test ownership (audited 2026-11-04):** one declaration per contract. A suite split for parallelism (`slider-a`/`slider-b`, `dialog-*`, `menu-*`, `snackbar-*`, `fab-menu-*`, a playground's entries) must not repeat a declaration in the other half — two halves re-testing the same fixture/actions are a duplicate, not coverage.
- **Never test the wiring (user directive 2026-11-04):** `comp.x.row → md.sys.color.y → md.ref.palette.y40 → #hex` is a pure declaration resolution, and the declarative `tokens.ts` / theme layers ARE the spec. No family test may probe a rendered color/type/geometry to re-prove a row resolves to its declared role, and no per-family `*-override.tsx` fixture may re-prove that an override wins — the token core owns both (`tests/foundation/component-tokens.test.tsx`, `comp-tokens-direct.test.tsx`, `material-theme.test.tsx`, `token-node.test.tsx`). Scheme flips (`appearance:` / `theme switching:`) and per-family token path/leaf-kind inventories are the same replay: the global walks in `tests/foundation/token-naming.test.tsx` own the row addresses and the form rule (every `*.color` leaf must be a role reference, a `derive`, `null` or `transparent`). What a family suite keeps is what a declaration cannot answer: interactions, gating, state machines, anatomy/slots, a11y strings, event ordering, the pure math whose expectation comes from an independent derivation, and the RULE that picks a declared row (the slot → line-count derivation stays; the line-count → height-row table does not — trust the comp declaration). Painted pixels are nobody's assertion: `screenshots/` captures them on demand for a human to compare with the pinned pages, and the renderer-side "does this component read its token tree" is review plus the no-literal-colour lint, not a probe.

## Git

- Commits: short imperative subject line, no trailing period.
- `.nsh/`, `target/`, `.zcode/` and `artifacts/` stay out of version control. `artifacts/` is on-demand visual evidence (`pnpm screenshots`, i.e. `nsh test screenshots --target macos`, writing `artifacts/screenshots/`); the conformance baseline is the pinned Google spec (`.agents/skills/material-design/` pages plus the AndroidX source under `.agents/skills/material-implementation/`) plus the headless suite, not committed screenshots. The suite gate is `pnpm test` (`nsh test` per test-owning directory), and there is no browser/tooling script directory: `nsh test --target <host>` runs a test on a real host with `app.screenshot`, `app.layout`, `app.accessibility` and `app.viewStyle`, so an assertion lives in a suite and a picture is evidence (`screenshots/`), never a portable probe script.
- Releasing the library: bump `version` in the root `nsh.json`, then tag the release commit `vX.Y.Z` (the tag must match that version) and push the tag — an nshm's versions are its git tags, and consumers reach it with `nsh upgrade`.
- The docs site's build output stays out of version control, and is gitignored: `docs/public/play/` (what `pnpm play:build` bundles), `docs/.vitepress/generated/` (the playground index `play.mjs` writes for the pages to read), `docs/.vitepress/dist/` and `docs/.vitepress/cache/` (VitePress).
- Bump `version` / `build` in `playgrounds/nsh.json` only when asked (the playgrounds' manifest; the library's version lives in the root `nsh.json`).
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

- **nsh-development** — working on this nsh app: vendors the nsh framework source (git submodule, pinned to v0.8.0) plus its full docs under `source-code/website/docs/`. Consult it before guessing nsh APIs, component props, or CLI flags. If `source-code/` is missing after a fresh clone, run `git submodule update --init --depth 1`.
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
