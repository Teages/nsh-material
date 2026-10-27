# AGENTS.md

Guidance for coding agents working in this repository.

## Project Overview

This is an **nsh** app: a native application written in TypeScript/TSX, built and run by the `nsh` CLI. It compiles to QuickJS bytecode and runs on native hosts (AppKit on macOS, GTK on Linux, Win32 on Windows).

- **Entry point:** `App.tsx` — calls `mount(App)` at the bottom.
- **Manifest:** `nsh.json` — app name, id (`com.example.nshmd3e`), version, build number.
- **Tests:** `*.test.tsx` / `*.test.ts` files importing from `nsh/test`.
- **`.nsh/`** — generated editor types and build artifacts. Gitignored; never edit or commit.

There is **no package.json and no npm**: imports like `nsh` and `nsh/test` resolve through the nsh toolchain itself.

## Commands

```sh
nsh check   # type check (TypeScript 7 native compiler, downloaded on first use)
nsh test    # run headless tests (*.test.tsx importing nsh/test)
nsh dev     # run with hot reload on this system's native host
nsh build   # bundle and compile to QuickJS bytecode
nsh run     # run in a development host (use --target for mobile/desktop/browser)
```

Always run `nsh check` and `nsh test` after changes and ensure both pass before committing.

## Framework Conventions

- **State:** use `signal()` from `nsh`; read with `count()`, update with `count.update(fn)`. No React — `signal`, `mount`, `View`, `Text` are the core API.
- **Styling:** Tailwind-like utility classes via the `class` prop, including CSS variables like `rounded-(--radius)` and theme tokens (`bg-background`, `text-foreground`, `bg-primary`).
- **Components:** `View` (container/interactive, use `role="button"` + `onPress` for buttons) and `Text` (all text must be inside `Text`).
- **Safe areas:** respect insets with `pt-[env(safe-area-inset-top)]` etc. at the root view.
- **Tests:** use `open("./App.tsx")` from `nsh/test`, then `app.texts()`, `app.press(label)` to drive the UI headlessly.

## Git

- Commits: short imperative subject line, no trailing period.
- `.nsh/` and `target/` stay out of version control.
- Bump `version` / `build` in `nsh.json` only when asked.

## Project Skills

`.agents/skills/` holds repo-specific skills (install/restore with the `skills` CLI and `skills-lock.json`):

- **nsh-development** — working on this nsh app: vendors the nsh framework source (git submodule, pinned to v0.3.0) plus its full docs under `source-code/website/docs/`. Consult it before guessing nsh APIs, component props, or CLI flags. If `source-code/` is missing after a fresh clone, run `git submodule update --init --depth 1`.
- **material-3** — Google's Material Design 3 system (tokens, 30+ components, layout, theming, M3 Expressive, accessibility), with references under `references/`. Load it when implementing or auditing UI design in this app; installed via `npx skills add hamen/material-3-skill`. Note: it is written for Compose/Flutter/web — map its token and component guidance to nsh's Tailwind-style classes and theme tokens.
