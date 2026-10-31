#!/usr/bin/env node
// Structural guard for the component library's layout (see src/CONVENTIONS.md
// "Repo layout"). Runs in `tools/test-par.sh` and can be run on its own:
//
//   node tools/check-structure.mjs
//
// What it enforces:
//   1. every `src/components/<family>/` has `index.tsx` (the family entry) and
//      at most one test, named `<family>.test.tsx`;
//   2. a family with `tokens.ts` re-exports it from its `index.tsx`;
//   3. `src/index.ts` exports every family folder exactly once, and every
//      non-test module of `src/foundation/` exactly once;
//   4. no exported name appears in two families (or a family and foundation) —
//      the barrel's `export *` lines must stay collision-free;
//   5. nothing outside `src/` imports a path under `src/` (the barrel is the
//      only public entry).
//
// It is deliberately text-based: no build, no TypeScript, runs in ~30ms, so it
// can gate every test run.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const SRC = join(ROOT, "src");
const problems = [];
const fail = (file, msg) => problems.push(`${relative(ROOT, file).split(sep).join("/")}: ${msg}`);

const read = (p) => readFileSync(p, "utf8");
const isFile = (p) => {
  try {
    return statSync(p).isFile();
  } catch {
    return false;
  }
};
const isDir = (p) => {
  try {
    return statSync(p).isDirectory();
  } catch {
    return false;
  }
};
const list = (p) => (isDir(p) ? readdirSync(p).sort() : []);

/** Every module file under `dir` (recursive), excluding tests. */
function modules(dir) {
  const out = [];
  for (const name of list(dir)) {
    const path = join(dir, name);
    if (isDir(path)) out.push(...modules(path));
    else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) out.push(path);
  }
  return out;
}

/** Names a module exports, following local re-exports; with `within`, only
 *  specifiers that resolve inside that directory (a family's public surface). */
function exportedNames(file, { seen = new Set(), within = null } = {}) {
  if (seen.has(file) || !isFile(file)) return new Set();
  seen.add(file);
  const text = read(file);
  const names = new Set();
  const declared = /^export\s+(?:declare\s+)?(?:const|function|class|enum|type|interface)\s+([A-Za-z_$][\w$]*)/gm;
  for (const m of text.matchAll(declared)) names.add(m[1]);
  const reexport = /^export\s+(?:type\s+)?\{([^}]*)\}(?:\s+from\s+"([^"]+)")?/gm;
  for (const m of text.matchAll(reexport)) {
    const target = m[2];
    if (target && !target.startsWith(".")) continue;
    if (target && within && !join(file, "..", target).startsWith(within)) continue;
    for (const spec of m[1].split(",")) {
      const name = spec.trim().replace(/^type\s+/, "").split(/\s+as\s+/).pop();
      if (name) names.add(name);
    }
  }
  for (const m of text.matchAll(/^export\s+\*\s+from\s+"(\.[^"]+)"/gm)) {
    let resolved = null;
    for (const ext of [".tsx", ".ts", "/index.tsx", "/index.ts"]) {
      const candidate = join(file, "..", m[1]) + ext;
      if (isFile(candidate)) {
        resolved = candidate;
        break;
      }
    }
    if (!resolved) continue;
    if (within && !resolved.startsWith(within)) continue;
    for (const n of exportedNames(resolved, { seen, within })) names.add(n);
  }
  return names;
}

// ---------------------------------------------------------------- components

const COMPONENTS = join(SRC, "components");
const famEntry = (fam) => join(COMPONENTS, fam, "index.tsx");

for (const fam of list(COMPONENTS)) {
  const dir = join(COMPONENTS, fam);
  if (!isDir(dir)) {
    fail(dir, "loose file — components live in a family folder");
    continue;
  }
  if (!isFile(famEntry(fam))) fail(dir, "missing index.tsx (the family entry)");
  const tests = list(dir).filter((n) => /\.test\.tsx?$/.test(n));
  if (tests.length > 1) fail(dir, `more than one test (${tests.join(", ")})`);
  for (const t of tests) {
    if (t !== `${fam}.test.tsx` && t !== `${fam}.test.ts`) fail(join(dir, t), `test should be named ${fam}.test.tsx`);
  }
  if (isFile(join(dir, "tokens.ts")) && !/^export\s+\*\s+from\s+"\.\/tokens"/m.test(read(famEntry(fam)))) {
    fail(famEntry(fam), 'has tokens.ts but does not `export * from "./tokens"`');
  }
}

// ------------------------------------------------------------------- barrel

const BARREL = join(SRC, "index.ts");
const barrel = read(BARREL);
const barrelFamilies = new Map();
for (const m of barrel.matchAll(/^export\s+\*\s+from\s+"\.\/components\/([^"]+)"/gm)) {
  barrelFamilies.set(m[1], (barrelFamilies.get(m[1]) ?? 0) + 1);
}
for (const fam of list(COMPONENTS)) {
  if (!isDir(join(COMPONENTS, fam))) continue;
  const n = barrelFamilies.get(fam) ?? 0;
  if (n === 0) fail(BARREL, `family "${fam}" is not exported`);
  if (n > 1) fail(BARREL, `family "${fam}" is exported ${n} times`);
}
for (const fam of barrelFamilies.keys()) {
  if (!isDir(join(COMPONENTS, fam))) fail(BARREL, `exports missing family "./components/${fam}"`);
}

const FOUNDATION = join(SRC, "foundation");
const foundationModules = modules(FOUNDATION).filter((p) => /\.tsx?$/.test(p));
// Foundation modules that stay internal (mechanism, not API): imported by the
// library and its tests, never re-exported from the barrel.
const INTERNAL_FOUNDATION = new Set(["calendar", "ripple", "theme-scope", "time", "typography"]);
const barrelFoundation = new Map();
for (const m of barrel.matchAll(/^export\s+\*\s+from\s+"\.\/foundation\/([^"]+)"/gm)) {
  barrelFoundation.set(m[1], (barrelFoundation.get(m[1]) ?? 0) + 1);
}
for (const path of foundationModules) {
  const name = path.slice(FOUNDATION.length + 1).replace(/\.tsx?$/, "");
  const n = barrelFoundation.get(name) ?? 0;
  if (INTERNAL_FOUNDATION.has(name) && n > 0) fail(BARREL, `internal foundation module "${name}" must not be exported`);
  if (!INTERNAL_FOUNDATION.has(name) && n === 0) fail(BARREL, `foundation module "${name}" is not exported`);
  if (n > 1) fail(BARREL, `foundation module "${name}" is exported ${n} times`);
}
for (const name of barrelFoundation.keys()) {
  if (!isFile(join(FOUNDATION, `${name}.ts`)) && !isFile(join(FOUNDATION, `${name}.tsx`))) {
    fail(BARREL, `exports missing foundation module "./foundation/${name}"`);
  }
}

// ------------------------------------------------------------- name clashes

const owners = new Map(); // exported name -> ["components/card", ...]
const claim = (name, owner) => {
  if (!owners.has(name)) owners.set(name, []);
  owners.get(name).push(owner);
};
// Declared exports only: a family may legitimately re-export another
// module's symbol (same symbol through two families is not a clash).
const declaredNames = (file) => {
  const names = new Set();
  for (const m of read(file).matchAll(/^export\s+(?:declare\s+)?(?:const|function|class|enum|type|interface)\s+([A-Za-z_$][\w$]*)/gm)) {
    names.add(m[1]);
  }
  return names;
};
for (const fam of list(COMPONENTS)) {
  const dir = join(COMPONENTS, fam);
  if (!isDir(dir)) continue;
  for (const name of exportedNames(famEntry(fam), { within: dir })) claim(name, `components/${fam}`);
}
for (const path of foundationModules) for (const name of declaredNames(path)) claim(name, "foundation");
for (const [name, where] of owners) {
  const unique = [...new Set(where)];
  if (unique.length > 1) problems.push(`export "${name}" is claimed by ${unique.join(", ")} — the barrel's export * lines would collide`);
}

// --------------------------------------------------------------- the firewall

function walk(dir) {
  const out = [];
  for (const name of list(dir)) {
    const path = join(dir, name);
    if (isDir(path)) out.push(...walk(path));
    else if (/\.tsx?$/.test(name)) out.push(path);
  }
  return out;
}

for (const path of walk(join(ROOT, "playground"))) {
  const text = read(path);
  for (const m of text.matchAll(/from\s+"((?:\.\.\/)+src\/[^"]+)"/g)) {
    fail(path, `deep import of the library (${m[1]}) — import from the barrel`);
  }
}
for (const path of ["App.tsx"].map((p) => join(ROOT, p)).filter(isFile)) {
  for (const m of read(path).matchAll(/from\s+"((?:\.\.\/)*src\/[^"]+)"/g)) {
    fail(path, `deep import of the library (${m[1]}) — import from the barrel`);
  }
}

// ----------------------------------------------------------------- the report

if (problems.length) {
  console.error(`structure: ${problems.length} problem(s)\n`);
  for (const p of problems) console.error("  " + p);
  console.error("");
  process.exit(1);
}

const famCount = list(COMPONENTS).filter((f) => isDir(join(COMPONENTS, f))).length;
console.log(`structure: ok (${famCount} families, ${foundationModules.length} foundation modules, ${owners.size} exported names)`);
