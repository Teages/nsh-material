# playground/

The MD3 Expressive catalog app, as the private workspace package
`@teages/nsh-md3e-playground` (`pnpm-workspace.yaml`). Source and tests are
split: `src/` is the app, `tests/` is everything that only tests open. The
component library's test fixtures are **not** here — they live with the library.

## The app (`src/`)

`src/App.tsx` is the entry: it mounts the catalog shell (`src/shell.tsx`), the
adaptive chrome whose navigation state drives pages built from `src/registry/`
(the single source of truth for the index), `src/entries/` (one demo page per
catalog entry, in section-routed subdirectories `foundations/`, `styles/`,
`components/` mirroring the three destinations) and `src/ui/` (page
scaffolding).

`src/nsh.json` sits beside the entry because the bundler reads the manifest
**next to the opened entry**, not the app root found by walking up. It carries
identity only (`name`, `id`, `version`, `build`).

The repo root's `App.tsx` is only a forwarding stub to `src/App`: the nsh
toolchain resolves the app entry next to the root `nsh.json` (`nsh test` walks
up from a test file to the nearest `nsh.json`/`App.tsx`), so it must stay there.

## Tests (`tests/`)

`tests/<suite>.spec.tsx` are the catalog's own suites: they
`open('./playground/src/App.tsx')` and drive the shell headlessly. That
includes the PAGE-level component coverage (`component-demos.spec.tsx` for the
entry demo panels, `styles-motion-transitions.spec.tsx` for the Styles ›
Motion › Transitions page): the catalog page is this package's subject, so the
library never opens it.

The component library's own suites stay in
`packages/native-shell-material/tests/` and open the fixtures that ship beside
them (`packages/native-shell-material/tests/fixtures/`), so the library never
needs this app to run its suite. This package keeps exactly one fixture,
`tests/fixtures/catalog-theme.tsx`, which is about the catalog's theme
switching.

## `tests/fixtures/catalog-theme.tsx`

A screen this package's own `catalog-theme.spec.tsx` opens with
`open('./playground/tests/fixtures/catalog-theme.tsx')` (paths are
repo-root-relative). It is not a route; the catalog has its own demo panels in
`src/entries/`.

## Why fixtures/ has its own nsh.json

The bundler reads the manifest **next to the opened entry** (`capabilities`,
`appearance`, …), not the app root found by walking up, so each entry point
needs a manifest beside it: the four files are the root's `nsh.json`,
`src/nsh.json`, `tests/fixtures/nsh.json` and the library's
`packages/native-shell-material/tests/fixtures/nsh.json`.

They carry **identity only** — `name`, `id`, `version`, `build`. A manifest
describes an app, not its tokens: the library's values are its own design data
(the package's `src/foundation/theme/tokens/*.ts` and `src/foundation/shape-data.ts`) resolved through the `md.*` token tree, so an
entry cannot bundle with anything but the library's tokens and there is nothing
to keep in sync between the four files. `tests/manifests.spec.ts` holds that
shape.

Style demos read tokens into a `style`:
`style={{ backgroundColor: md.sys.color.surface() }}`,
`style={{ ...md.sys.type.bodyLarge() }}`, `spacing("space200")`. Layout and
letter-spacing chrome still uses the stock Tailwind utilities (`flex-row`,
`p-4`, `gap-2`, `rounded-full`, …), which are utility values with no design
decision of their own.
