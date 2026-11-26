# playground/

The MD3 Expressive catalog app — a self-contained nsh app that consumes the
`nsh-material` nshm by path (`nsh.json` → `nsh.lock`). Source and tests are
split: `src/` is the app, `tests/` is everything that only tests open. The
component library's test fixtures are **not** here — they live with the library.

## The app (`App.tsx` + `src/`)

`App.tsx` (at the package root, beside this README) is the entry: it mounts
the catalog shell (`src/shell.tsx`), the
adaptive chrome whose navigation state drives pages built from `src/registry/`
(the single source of truth for the index), `src/entries/` (one demo page per
catalog entry, in section-routed subdirectories `foundations/`, `styles/`,
`components/` mirroring the three destinations) and `src/ui/` (page
scaffolding).

`nsh.json` sits beside the entry — this directory is the app root — because
the bundler reads the manifest **next to the opened entry**, not the app root
found by walking up. It carries the app's identity (`name`, `id`, `version`,
`build`) and its one nshm dependency, `{"nsh-material": {"path": ".."}}`;
`nsh.lock` beside it pins what that resolves to, and is committed.

## Tests (`tests/`)

`tests/<suite>.test.tsx` are the catalog's own suites: they
`open('./App.tsx')` and drive the shell headlessly. That
includes the PAGE-level component coverage (`component-demos.test.tsx` for the
entry demo panels, `styles-motion-transitions.test.tsx` for the Styles ›
Motion › Transitions page): the catalog page is this package's subject, so the
library never opens it.

The component library's own suites stay in
`packages/native-shell-material/tests/` and open the fixtures that ship beside
them (`packages/native-shell-material/tests/fixtures/`), so the library never
needs this app to run its suite. This package keeps exactly one fixture,
`tests/fixtures/catalog-theme.tsx`, which is about the catalog's theme
switching.

## `tests/fixtures/catalog-theme.tsx`

A screen this package's own `catalog-theme.test.tsx` opens with
`open('./fixtures/catalog-theme.tsx')` (`nsh test` resolves an entry relative
to the test file, and that suite sits in `tests/`).
It is not a route; the catalog has its own demo panels in
`src/entries/`.

## Why fixtures/ has its own nsh.json

The bundler reads the manifest **next to the opened entry** (`capabilities`,
`appearance`, …), not the app root found by walking up, so each entry point
needs a manifest beside it: this package's `nsh.json`,
`tests/fixtures/nsh.json` and the library's
`packages/native-shell-material/tests/fixtures/nsh.json`.

They carry **identity only** — `name`, `id`, `version`, `build` — except for
the nshm dependency: this package's `nsh.json` and `tests/fixtures/nsh.json`
list the module by path (`..` and `../../..`), each with the `nsh.lock` that
resolves it beside the manifest. A manifest
describes an app, not its tokens: the library's values are its own design data
(the package's `src/foundation/theme/tokens/*.ts` and `src/foundation/shape-data.ts`) resolved through the `md.*` token tree, so an
entry cannot bundle with anything but the library's tokens and there is nothing
to keep in sync between the manifests.

Style demos read tokens into a `style`:
`style={{ backgroundColor: md.sys.color.surface() }}`,
`style={{ ...md.sys.type.bodyLarge() }}`, `spacing("space200")`. Layout and
letter-spacing chrome still uses the stock Tailwind utilities (`flex-row`,
`p-4`, `gap-2`, `rounded-full`, …), which are utility values with no design
decision of their own.
