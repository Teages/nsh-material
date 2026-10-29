# playground/

Component test fixtures for `src/md3/*.test.tsx`. Each `<name>.tsx` is a
screen that one or more tests open with `open("../playground/<name>.tsx")`
(paths in tests are written relative to the test file, e.g.
`../../playground/<name>.tsx` from `src/md3/`). They are not part of the
app; the catalog (`src/catalog/`) has its own demo panels.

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
