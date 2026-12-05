---
name: nsh-development
description: Retrieve nsh framework APIs, element props, Tailwind classes, reactivity, testing, and CLI behavior from the vendored `source-code/` submodule instead of guessing.
---

# nsh Development

- Never guess an nsh API, prop or CLI flag from memory; read `source-code/` (if it is empty, run `git submodule update --init --depth 1`).
- **Keep the pin in step:** the `source-code/` gitlink tracks the tag the installed CLI reports (`nsh --version`), so move the pin forward whenever the two disagree.
- **Reading order:** `source-code/website/{docs,modules,elements}/*.md` first, and a doc beats memory; when a doc is unclear, inspect the generated `.nsh/types/nsh/*.d.ts` or `source-code/crates/nsh-js/src/declarations.rs`.
- **Updating `nightly` (if used):** force-fetch the moving tag: `git fetch --depth 1 origin '+refs/tags/nightly:refs/tags/nightly' && git checkout --detach nightly`.
