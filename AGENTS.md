# AGENTS.md

## Layout

`nsh-material` is an **nshm** (NSH module, TSX source, no build step) exported from `src/index.ts` via root `nsh.json`:

- `src/foundation/token/` — reactive `md.*` token core (`useMaterialTheme`, `useCompTokens`, provider, overrides)
- `src/foundation/theme/` — shipped MD3 baseline layers (`baseline.ts`, `color-scheme.tsx`, `tokens/{color,sys,spacing}.ts`)
- `src/foundation/` — shared primitives (`motion`, `style`, `shape`, `icon`, `ripple`, `roving-focus`, `modal-surface`)
- `src/color/` — vendored Material Color Utilities port (used by `foundation/theme/`)
- `src/components/<family>/` — one directory per component family (`index.tsx` public entry + `tokens.ts` component tokens + layered helpers); re-exported from `src/index.ts`
- `playgrounds/` — single nsh app (`playgrounds/nsh.json`) with one self-contained entry per catalog item; see `playgrounds/README.md`
- `tests/` — `nsh test` suites mirroring `src/` (`tests/foundation/`, `tests/components/<family>/`, plus caller/multi-component screens in `tests/fixtures/`)
- `examples/todo/` — standalone consumer app; `docs/` — VitePress docs site embedding playgrounds
- `tools/` — repo tooling as workspace packages: `tools/eslint-rules/` (custom architecture rule specs), `tools/manifest/` (`nsh.json` contract check), `tools/nsh/` (resolves and installs the `nsh` CLI from root `nsh.json`), `tools/screenshots/` (playground PNG capture)

## Adding a Component Family

1. Check the `material-design`, `material-implementation`, and `nsh-development` skills before writing code.
2. Create `src/components/<family>/` with `tokens.ts` (`ComponentDefaults` / `colorRef` / `typescaleColumns`), layered logic/render files, and `index.tsx` (binds `useMaterialTheme` / `useCompTokens`, re-exports public API and tokens). Export the family from `src/index.ts`.
3. Keep `props` un-destructured (`function Foo(props: FooProps)`), read visual/motion values from `md.*` / `useCompTokens`, put keyboard focus rings in `focusVisibleStyle`, and guard `LayoutAnimation` with `layoutAnimationAllowed()`.
4. Add a playground under `playgrounds/<id>/` (register in `playgrounds/registry/`) and behavior suites under `tests/components/<family>/`.

## Testing

- Component behaviour belongs in `tests/`; `playgrounds/<id>/<id>.test.tsx` asserts only its `render` wiring in 2 to 4 tests: `ctx.testID`, `ctx.emit`, a knob reaching the subject.
- Prop combinations go through `tests/components/<family>/<family>-playground.test.tsx` (via `tests/playground.ts`), the whole domain rather than one row. Caller-owned flows, multi-component and focus tests, app-root overlays, unknobbed slots, `onLayout` probes and first-Tab keyboard tests go to `tests/fixtures/<family>.tsx`. A playground takes no test-only knob, probe or app-owned flow.
- One declaration per contract: a suite split for parallelism repeats no assertion.
- Never test the wiring: not token resolution, rendered colour, type, geometry, scheme flip, override or pixel, not even an nsh engine guarantee (`focus-visible`); `tokens.ts`, `tests/foundation/` and the lint own those. Test interaction, gating, state machines, anatomy, a11y, event order, derived math and the rule that picks a declared row in `nsh test` suites; visual evidence is `tools/screenshots/`.

## Commands

```sh
pnpm lint        # ESLint, the rule specs and the manifest/release specs (pnpm fmt autofixes)
pnpm typecheck   # manifest contract, then nsh check on every app plus the docs tsc
pnpm test        # library suite, then playgrounds
nsh test <path>  # one test file or a playground directory (a suite directory has no App.tsx: use --filter NAME)
nsh dev playgrounds/<id>/App.tsx  # run one playground
```

The root `package.json` holds only these aggregate scripts. Every other command lives in its workspace package and runs with `pnpm -C <dir> <script>`:

```sh
pnpm -C docs dev | build | preview | play:build   # VitePress docs, its playground bundles
pnpm -C examples/todo dev                         # example app
pnpm -C tests test                                # library suite only
pnpm -C playgrounds test                          # playground suites only
pnpm -C tools/screenshots screenshots             # PNGs into artifacts/screenshots/
pnpm -C tools/manifest check                      # `nsh.json` contract
pnpm -C tools/eslint-rules test                   # architecture rule specs
```

One `nsh` command per app directory at a time: parallel runs overwrite `.nsh/`.

## Git

- Follow [Conventional Commits](https://www.conventionalcommits.org/) (`type(scope?): summary`, e.g. `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `ci:`, `chore:`; append `!` for breaking changes) on all future commits.
- Verify with `pnpm typecheck` and `pnpm test`; commit per verified milestone through one designated worker, at most 3 fast workers concurrently, git writes serialized. Known failures open: commit only as an explicit checkpoint note in the commit message, with user authorization; never push without separate authorization.
- Bump `version`/`build` in `playgrounds/nsh.json` only when asked. Release: never tag by hand. A push to `main` opens a Draft `release/vX.Y.Z` PR that bumps root `nsh.json` (`.github/release/`; Conventional Commits pick the version); write notes above the changelog marker, then mark it ready and merge — that tags `vX.Y.Z` and publishes the GitHub Release.
