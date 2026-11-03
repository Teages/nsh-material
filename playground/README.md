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
the component library's tests stay in `tests/`.

## Component fixtures

Each component `fixtures/<name>.tsx` (no `.demo` suffix) is a screen that
one or more `*.test.tsx` files open with
`open("../../../playground/fixtures/<name>.tsx")` (paths are written
relative to the test file; foundation tests sit one level shallower). They
are not routes; the catalog has its own demo panels in `entries/`. Two
fixtures are library-wide rather than per-family: `library.tsx` mounts the
whole interactive library (opened by the `tests/library-*.test.tsx` suites
and the time-picker suite), and `button-role.tsx` exercises the Button
toggle-role regression (opened by `tests/components/button/button.test.tsx`).

## Why fixtures/ has its own nsh.json

The bundler reads the manifest **next to the opened entry** (`capabilities`,
`appearance`, …), not the app root found by walking up, so each entry point
needs a manifest beside it: the three files are the root's `nsh.json`,
`playground/nsh.json` and `playground/fixtures/nsh.json`.

They carry **identity only** — `name`, `id`, `version`, `build`. A manifest
describes an app, not its tokens: the library's values are its own design data
(the package's `src/foundation/tokens/*.json`) resolved through the `md.*` token tree, so an
entry cannot bundle with anything but the library's tokens and there is nothing
to keep in sync between the three files. `playground/manifests.test.ts` holds
that shape.

Style demos read tokens into a `style`:
`style={{ backgroundColor: md.sys.color.surface() }}`,
`style={{ ...md.sys.type.bodyLarge() }}`, `spacing("space200")`. Layout and
letter-spacing chrome still uses the stock Tailwind utilities (`flex-row`,
`p-4`, `gap-2`, `rounded-full`, …), which are utility values with no design
decision of their own.
