#!/bin/sh
# Proves the library is publishable BEFORE it is published.
#
# `pnpm test` proves the library against its own checkout. It says nothing
# about the artifact npm users actually get: the packed tarball, resolved
# through `package.json` (`exports`, `files`, `sideEffects`) from
# `node_modules`. This script closes that gap the way a consumer experiences
# it, with no package manager and no network:
#
#   1. `pnpm pack` the package (the same tarball `pnpm publish` uploads);
#   2. extract it into a throwaway app's node_modules (the shape pnpm's
#      workspace link or a registry install produces);
#   3. `nsh check` — the tarball's own sources must type-check against the
#      consumer's `.nsh/types` (this is what catches `files`/`exports` drift,
#      a missing module, or a path that only existed in the repo);
#   4. `nsh test` — a component must actually render from the installed copy;
#   5. a bundle budget: the smallest real app (a themed Button) must stay
#      small. Without the package.json `sideEffects` list the same app bundles
#      ~555 KB instead of ~165 KB (measured; an unthemed Button alone is
#      ~90 KB, the theme layers add ~75 KB), and nobody notices until apps
#      ship.
#
# Usage:
#   tools/pack-smoke.sh            # budget: 200 KB of JS for a themed Button app
#   BUDGET_KB=180 tools/pack-smoke.sh
#
# Run it after changing the package.json, before bumping the version, and in
# CI before `pnpm publish`.
set -eu
cd "$(dirname "$0")/.."

PKG=packages/native-shell-material
NAME=@teages/native-shell-material
BUDGET_KB=${BUDGET_KB:-200}

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
APP="$TMP/app"

step() { printf '\n\033[1m%s\033[0m\n' "$*"; }

step "1/5 packing $NAME"
TGZ=$(cd "$PKG" && pnpm pack --pack-destination "$TMP" --silent | tail -1)
[ -f "$TGZ" ] || TGZ="$TMP/$(basename "$TGZ")"
echo "   $(basename "$TGZ") ($(wc -c <"$TGZ" | tr -d ' ') bytes)"

step "2/5 installing it into a throwaway app"
mkdir -p "$APP/node_modules/@teages/native-shell-material"
tar -xzf "$TGZ" -C "$APP/node_modules/@teages/native-shell-material" --strip-components=1
cat >"$APP/nsh.json" <<'JSON'
{ "name": "pack-smoke", "id": "com.example.packsmoke", "version": "0.0.0", "build": 1 }
JSON
cat >"$APP/tsconfig.json" <<'JSON'
{ "extends": "./.nsh/tsconfig.json", "include": ["**/*.ts", "**/*.tsx"] }
JSON
cat >"$APP/App.tsx" <<'TSX'
import { Button, darkSys, lightSys, MaterialThemeProvider, materialRef } from "@teages/native-shell-material";
import { colorScheme, mount } from "nsh";

function App() {
  return (
    <MaterialThemeProvider reference={materialRef} system={colorScheme() === "dark" ? darkSys : lightSys}>
      <Button label="Save" />
    </MaterialThemeProvider>
  );
}

mount(App);
TSX
cat >"$APP/App.test.tsx" <<'TSX'
import { expect, open, test } from "nsh/test";

test("the installed copy renders a component", async () => {
  const app = await open("./App.tsx");
  expect(app.texts()).toEqual(["Save"]);
});
TSX

step "3/5 nsh check (the tarball's sources against this app's types)"
(cd "$APP" && nsh check)

step "4/5 nsh test (render from the installed copy)"
# No pipe: `set -e` must see `nsh test`'s own status, not a tail's.
(cd "$APP" && nsh test ./App.test.tsx >"$TMP/test.log" 2>&1) || { cat "$TMP/test.log"; exit 1; }
tail -1 "$TMP/test.log"

step "5/5 bundle budget"
(cd "$APP" && nsh build >/dev/null)
SIZE=$(wc -c <"$APP/.nsh/out/bundle.js" | tr -d ' ')
KB=$(( (SIZE + 1023) / 1024 ))
echo "   themed Button app: $KB KB of JS, budget $BUDGET_KB KB"
if [ "$KB" -gt "$BUDGET_KB" ]; then
  echo "   FAIL: over budget — check package.json's sideEffects (it must list the test files only) and that the barrel stays tree-shakeable" >&2
  exit 1
fi

printf '\n\033[32m✓ %s packs, type-checks, renders and stays within %s KB\033[0m\n' "$NAME" "$BUDGET_KB"
