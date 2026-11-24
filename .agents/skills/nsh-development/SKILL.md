---
name: nsh-development
description: Develop, test, and package nsh (Native Shell) apps — the native UI framework written in TSX with signals, built by the `nsh` CLI for iOS, Android, macOS, Windows, Linux, GPUI and the web. Use when writing or reviewing App.tsx / *.test.tsx, using View/Text components, signals, Tailwind classes, nsh.json manifests, or running nsh check/test/dev/build/package/publish. nsh is too new for reliable pre-trained knowledge — this skill points to the framework's own source code and docs as the source of truth.
---

# nsh (Native Shell) Development

Your pre-trained knowledge of **nsh** is likely missing or outdated — it is a young framework. **Always retrieve from the vendored source code** in this skill instead of guessing API shapes, component props, or CLI flags.

## Source of Truth: `source-code/`

This skill vendors the nsh repository as a **git submodule** of the app repo, pinned to the `nightly` tag (2026-11-24 tip, `21080f1` — reports as `nsh 0.6.0 (21080f1 nightly 2026-11-24)`, matching the installed CLI), at `source-code/` (shallow clone, detached HEAD). All paths below resolve against the skill directory. Keep the pin in step with the installed CLI (`nsh --version`): the release notes of a new tag list its breaking changes.

If `source-code/` is empty (fresh clone without submodule init):

```bash
git submodule update --init --depth 1
```

| Path | Contents |
|------|----------|
| `source-code/website/docs/*.md` | **The full nsh documentation** (~50 files) — read these first for any API or concept question |
| `source-code/website/modules/*.md` | The module reference (`nsh`, `nsh/base`, `nsh/mobile`, `nsh/desktop`, `nsh/i18n`, …): every export and prop |
| `source-code/website/elements/*.md` | One page per element/component (`view`, `text`, `scroll`, `list`, `menu`, …) |
| `source-code/crates/nsh-js/` | The JS/TSX runtime: components, signals, JSX runtime, `nsh/test` |
| `source-code/crates/nsh-js/third_party/llrt-types/` | Standard library typings available inside apps |
| `source-code/crates/nsh-cli/src/templates/` | App templates (`nsh init`) — the canonical starter structure |
| `source-code/examples/` | Working example apps |
| `source-code/crates/nsh-engine/`, `nsh-core/`, `nsh-bundler/`, `nsh-package/` | Rust engine, bundling, packaging internals |

### Doc index for common tasks

- JSX, components, props: `source-code/website/docs/jsx-and-components.md`
- Styling & Tailwind classes: `source-code/website/docs/styling.md`, `tailwind.md`
- State & signals: `source-code/website/docs/reactivity.md`
- Layout: `source-code/website/docs/layout.md`
- CLI commands & flags: `source-code/website/docs/cli.md`
- Testing: `source-code/website/docs/testing-and-trace.md`
- Project structure & `nsh.json`: `source-code/website/docs/project-structure.md`
- Packaging & signing: `source-code/website/docs/packaging.md`, `signed-packages.md`
- Sandbox & capabilities: `source-code/website/docs/sandbox-and-capabilities.md`
- Platform specifics (iOS/Android/desktop/web/GPUI): `source-code/website/docs/<platform>.md`
- Architecture overview: `source-code/website/docs/architecture.md`

When a doc and your memory disagree, **the doc wins**. When the docs are unclear, read the actual implementation under `source-code/crates/nsh-js/` (TS-facing types) — exported `.d.ts` and `tokens.d.ts` describe the exact component/prop surface.

## Updating the Vendored Source

The submodule is pinned to a tag. To move to a newer release:

```bash
cd source-code
git fetch --tags --depth 1 origin tag vX.Y.Z
git checkout vX.Y.Z
cd ../..
git add .agents/skills/nsh-development/source-code   # record the new pinned commit
git commit
```

For a newer `nightly` tip the local tag copy is stale — force-update it, then
check out the new tip commit:

```bash
cd source-code
git fetch --depth 1 origin '+refs/tags/nightly:refs/tags/nightly'
git checkout --detach nightly
```

Record the new tag/commit in this file so future sessions know the version.

## Working on an nsh App (host machine)

- `nsh check` — type check (always run after changes)
- `nsh test` — headless tests: `*.test.tsx` importing `nsh/test`, driven via `open()`, `app.press()`, `app.texts()`
- `nsh dev` / `nsh run` — run with hot reload
- `nsh build` / `nsh package` / `nsh publish` — bundle, package, sign

There is no npm/package.json in a pure TSX app: imports like `nsh` resolve through the nsh toolchain.
