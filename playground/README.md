# playground/

The MD3 Expressive playground app and the component-library test fixtures.

## The app

`App.tsx` is the entry: it mounts the catalog shell (`shell.tsx`), the
adaptive chrome whose navigation state drives pages built from `registry/`
(the single source of truth for the index), `entries/` (one demo page per
catalog entry, in section-routed subdirectories `foundations/`, `styles/`,
`components/` mirroring the three destinations) and `ui/` (page
scaffolding).

The repo root's `App.tsx` is only a forwarding stub: the nsh toolchain
resolves the app entry next to the root `nsh.json` (`nsh test` walks up
from a test file to the nearest `nsh.json`/`App.tsx`), so it must stay
there. The catalog app tests live beside the app (`playground/*.test.tsx`);
the component library's tests stay in `src`.

## Component fixtures

Each component `fixtures/<name>.tsx` (no `.demo` suffix) is a screen that
one or more `*.test.tsx` files open with
`open("../../../playground/fixtures/<name>.tsx")` (paths are written
relative to the test file; foundation tests sit one level shallower). They
are not routes; the catalog has its own demo panels in `entries/`. Two
fixtures are library-wide rather than per-family: `library.tsx` mounts the
whole interactive library (opened by `tests/library.test.tsx` and the
time-picker suite), and `button-role.tsx` exercises the Button toggle-role
regression (opened by `src/components/button/button.test.tsx`).

## Why fixtures/ has its own nsh.json

The bundler reads the manifest **next to the opened entry** (`theme`,
`tailwind`, `capabilities`), not the app root found by walking up. The
root's `nsh.json`, `playground/nsh.json` and `playground/fixtures/nsh.json`
all carry the same theme so every opened entry (the fixtures and the app)
bundles with the app tokens: their `"theme"` points at
`theme.json` (`../../theme.json` from `fixtures/`) and their `"tailwind"`
blocks are identical copies. **If you change the root manifest's `theme`
or `tailwind`, mirror the change in the other two**, or fixtures will
silently bundle with default tokens (symptom: `parseHex` of `undefined`
at runtime).
