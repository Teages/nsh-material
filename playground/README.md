# playground/

The MD3 Expressive playground app and the component-library test fixtures.

## The app

`App.tsx` is the entry: it mounts the catalog shell (`shell.tsx`), the
adaptive chrome whose navigation state drives pages built from `registry/`
(the single source of truth for the index), `entries/` (one demo page per
catalog entry) and `ui/` (page scaffolding). See `docs/catalog-rebuild.md`.

The repo root's `App.tsx` is only a forwarding stub: the nsh toolchain
resolves the app entry next to the root `nsh.json` (`nsh test` walks up
from a test file to the nearest `nsh.json`/`App.tsx`), so it must stay
there. The catalog app tests live beside the app (`playground/*.test.tsx`);
the component library's tests stay in `src/md3`.

## Component fixtures

Each component `<name>.tsx` (no `.demo` suffix) is a screen that one or
more `src/md3/*.test.tsx` files open with `open("../../playground/<name>.tsx")`
(paths are written relative to the test file). They are not part of the
app; the catalog has its own demo panels in `entries/`.

## Why playground/ has its own nsh.json

The bundler reads the manifest **next to the opened entry** (`theme`,
`tailwind`, `capabilities`), not the app root found by walking up. Before
this folder existed the fixtures sat at the repo root, next to `nsh.json`,
which is why they got the app's theme. This folder's `nsh.json` keeps that
true: its `"theme"` points at `../theme.json` and its `"tailwind"` block
mirrors the root `nsh.json`. **If you change the root manifest's `theme`
or `tailwind`, mirror the change here**, or fixtures will silently bundle
with default tokens (symptom: `parseHex` of `undefined` at runtime).

`fixture.tsx` and `button-role.fixture.tsx` stay at the repo root (they
predate this folder and `components.test.tsx` / the date-picker tests open
them by root-relative path).
