#!/usr/bin/env node
// Structural guard for the component library's layout (see src/CONVENTIONS.md
// "Repo layout"). Runs in `tools/test-par.sh` and can be run on its own:
//
//   node tools/check-structure.mjs
//
// What it enforces:
//   1. every `src/components/<family>/` has `index.tsx` (the family entry) and
//      no tests (`tests/components/<family>/<family>*.test.tsx` mirrors it);
//   2. a family with `tokens.ts` re-exports it from its `index.tsx`, its test
//      files are named after the family (`<family>.test.tsx` or `<family>-*`), and a suite
//      never imports another family's `tokens.json`;
//   3. `src/index.ts` exports every family folder exactly once, and every
//      non-test module of `src/foundation/` exactly once;
//   4. no exported name appears in two families (or a family and foundation) —
//      the barrel's `export *` lines must stay collision-free;
//   5. nothing outside `src/` imports a path under `src/` except the tests
//      under `tests/` (they pin internals; `playground/` and the app entry
//      still use the barrel only), and `src/` itself holds no test files;
//   6. dependency direction: `foundation/` never imports a component or the
//      barrel, the vendored `color/` stays leaf-level, and component families
//      may depend on each other one way only (no cycles).
//
// It is deliberately text-based: no build, no TypeScript, runs in ~30ms, so it
// can gate every test run.

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const ROOT = join(import.meta.dirname, '..')
const SRC = join(ROOT, 'src')
const problems = []
const fail = (file, msg) => problems.push(`${relative(ROOT, file).split(sep).join('/')}: ${msg}`)

const read = p => readFileSync(p, 'utf8')
function isFile(p) {
  try {
    return statSync(p).isFile()
  }
  catch {
    return false
  }
}
function isDir(p) {
  try {
    return statSync(p).isDirectory()
  }
  catch {
    return false
  }
}
function list(p) {
  return isDir(p)
    ? readdirSync(p).sort()
    : []
}

/** Every module file under `dir` (recursive), excluding tests. */
function modules(dir) {
  const out = []
  for (const name of list(dir)) {
    const path = join(dir, name)
    if (isDir(path))
      out.push(...modules(path))
    else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name))
      out.push(path)
  }
  return out
}

/**
 * Names a module exports, following local re-exports; with `within`, only
 *  specifiers that resolve inside that directory (a family's public surface).
 */
function exportedNames(file, { seen = new Set(), within = null } = {}) {
  if (seen.has(file) || !isFile(file))
    return new Set()
  seen.add(file)
  const text = read(file)
  const names = new Set()
  const declared = /^export\s+(?:declare\s+)?(?:const|function|class|enum|type|interface)\s+([A-Za-z_$][\w$]*)/gm
  for (const m of text.matchAll(declared)) names.add(m[1])
  const reexport = /^export\s+(?:type\s+)?\{([^}]*)\}(?:\s+from\s+["']([^"']+)["'])?/gm
  for (const m of text.matchAll(reexport)) {
    const target = m[2]
    if (target && !target.startsWith('.'))
      continue
    if (target && within && !join(file, '..', target).startsWith(within))
      continue
    for (const spec of m[1].split(',')) {
      const name = spec.trim().replace(/^type\s+/, '').split(/\s+as\s+/).pop()
      if (name)
        names.add(name)
    }
  }
  for (const m of text.matchAll(/^export\s+\*\s+from\s+["'](\.[^"']+)["']/gm)) {
    let resolved = null
    for (const ext of [
      '.tsx',
      '.ts',
      '/index.tsx',
      '/index.ts',
    ]) {
      const candidate = join(file, '..', m[1]) + ext
      if (isFile(candidate)) {
        resolved = candidate
        break
      }
    }
    if (!resolved)
      continue
    if (within && !resolved.startsWith(within))
      continue
    for (const n of exportedNames(resolved, { seen, within })) names.add(n)
  }
  return names
}

// ---------------------------------------------------------------- components

/** `import ... from '<module>'` → its bindings and module specifier. */
function importSpecifier(line) {
  const text = line.trim()
  if (!text.startsWith('import '))
    return null
  for (const quote of ['\'', '"']) {
    const sep = ` from ${quote}`
    const at = text.lastIndexOf(sep)
    if (at < 0)
      continue
    const end = text.indexOf(quote, at + sep.length)
    if (end < 0)
      continue
    return {
      bindings: text.slice('import '.length, at),
      module: text.slice(at + sep.length, end),
    }
  }
  return null
}

const COMPONENTS = join(SRC, 'components')
const famEntry = fam => join(COMPONENTS, fam, 'index.tsx')

for (const fam of list(COMPONENTS)) {
  const dir = join(COMPONENTS, fam)
  if (!isDir(dir)) {
    fail(dir, 'loose file — components live in a family folder')
    continue
  }
  if (!isFile(famEntry(fam)))
    fail(dir, 'missing index.tsx (the family entry)')
  // Tests live in the mirror folder, never beside the component.
  const testDir = join(ROOT, 'tests', 'components', fam)
  const tests = list(testDir).filter(n => /\.test\.tsx?$/.test(n))
  for (const t of tests) {
    // One suite or several is the family's call; the NAME must say whose it is.
    if (!t.startsWith(`${fam}.`) && !t.startsWith(`${fam}-`)) {
      fail(join(testDir, t), `test name should start with "${fam}." or "${fam}-"`)
    }
  }
  if (isFile(join(dir, 'tokens.ts')) && !/^export\s+\*\s+from\s+["']\.\/tokens["']/m.test(read(famEntry(fam)))) {
    fail(famEntry(fam), 'has tokens.ts but does not `export * from "./tokens"`')
  }
  // A suite reads only its own design data. Component code may read a sibling
  // family's rows one way (they are the values it renders); the tests must pin
  // them in the owner's suite instead, or the dependency hides in the wrong
  // place. (e.g. badge rows were pinned from chip.test.tsx until 2026-10.)
  // The data module is `token-data.ts`; the rule also matches the retired
  // `tokens.json` spelling so a partial revert cannot slip past it.
  for (const t of tests) {
    for (const m of read(join(testDir, t)).matchAll(/from\s+["'][^"']*src\/components\/([a-z0-9-]+)\/(?:tokens\.json|token-data(?:\.ts)?)["']/g)) {
      if (m[1] !== fam) {
        fail(join(testDir, t), `reads ${m[1]}'s design data — pin those rows in ${m[1]}'s own suite`)
      }
    }
  }
  // L1 component data is a TS data module now: plain values with a schema,
  // not JSON. The family keeps ONE definition module (./token-data.ts).
  if (isFile(join(dir, 'tokens.json')))
    fail(join(dir, 'tokens.json'), 'component design data lives in ./token-data.ts — JSON is retired for src/components')
  const dataModule = join(dir, 'token-data.ts')
  if (isFile(dataModule)) {
    const text = read(dataModule)
    // Data modules are pure: no runtime imports, no theme reads. A type-only
    // import is erased, so the module stays data (and JSON-exportable).
    for (const line of text.split('\n')) {
      const spec = importSpecifier(line)
      if (!spec)
        continue
      if (!spec.bindings.trim().startsWith('type '))
        fail(dataModule, `runtime import from "${spec.module}" — token data may only use type-only imports`)
      if (/\/(?:tokens|index)(?:\.tsx?)?$/.test(spec.module))
        fail(dataModule, `imports "${spec.module}" — the data module must not depend on the component/token layer (cycle)`)
    }
    // The data module is internal: the family entry exposes tokens, never the
    // raw data module (no new public barrel surface). Any re-export counts —
    // `export *`, a named list or a type-only list.
    if (/^[ \t]*export\s[^\n]*\bfrom\s+["']\.\/token-data(?:\.ts)?["']/m.test(read(famEntry(fam))))
      fail(famEntry(fam), 're-exports ./token-data — the data module stays family-internal')
  }
}

// ------------------------------------------------------------------- barrel

const BARREL = join(SRC, 'index.ts')
const barrel = read(BARREL)
const barrelFamilies = new Map()
for (const m of barrel.matchAll(/^export\s+\*\s+from\s+["']\.\/components\/([^"']+)["']/gm)) {
  barrelFamilies.set(m[1], (barrelFamilies.get(m[1]) ?? 0) + 1)
}
for (const fam of list(COMPONENTS)) {
  if (!isDir(join(COMPONENTS, fam)))
    continue
  const n = barrelFamilies.get(fam) ?? 0
  if (n === 0)
    fail(BARREL, `family "${fam}" is not exported`)
  if (n > 1)
    fail(BARREL, `family "${fam}" is exported ${n} times`)
}
for (const fam of barrelFamilies.keys()) {
  if (!isDir(join(COMPONENTS, fam)))
    fail(BARREL, `exports missing family "./components/${fam}"`)
}

const FOUNDATION = join(SRC, 'foundation')
const foundationModules = modules(FOUNDATION).filter(p => /\.tsx?$/.test(p))
// Foundation modules that stay internal (mechanism, not API): imported by the
// library and its tests, never re-exported from the barrel.
/**
 * Foundation modules that stay internal. `token-node` is the node machinery
 * behind `md.*`: its public surface (TokenNode, tokenPath, TOKEN_META) is
 * re-exported by ./foundation/material-theme, so listing it here keeps the
 * barrel from exporting the same names twice. `component-refs` is the shared
 * reference layer UNDER the component token tables (`colorRef`, `elevationRef`,
 * `typescaleRowFrom`/`typescaleColumns`): it is mechanism for `src/components/`,
 * not app-facing API, so it stays out of the barrel and the public surface
 * does not grow.
 */
const INTERNAL_FOUNDATION = new Set([
  'calendar',
  'component-refs',
  'ripple',
  'theme-resolve',
  'theme-scope',
  'time',
  'token-node',
])
const barrelFoundation = new Map()
for (const m of barrel.matchAll(/^export\s+\*\s+from\s+["']\.\/foundation\/([^"']+)["']/gm)) {
  barrelFoundation.set(m[1], (barrelFoundation.get(m[1]) ?? 0) + 1)
}
for (const path of foundationModules) {
  const name = path.slice(FOUNDATION.length + 1).replace(/\.tsx?$/, '')
  const n = barrelFoundation.get(name) ?? 0
  if (INTERNAL_FOUNDATION.has(name) && n > 0)
    fail(BARREL, `internal foundation module "${name}" must not be exported`)
  if (!INTERNAL_FOUNDATION.has(name) && n === 0)
    fail(BARREL, `foundation module "${name}" is not exported`)
  if (n > 1)
    fail(BARREL, `foundation module "${name}" is exported ${n} times`)
}
for (const name of barrelFoundation.keys()) {
  if (!isFile(join(FOUNDATION, `${name}.ts`)) && !isFile(join(FOUNDATION, `${name}.tsx`))) {
    fail(BARREL, `exports missing foundation module "./foundation/${name}"`)
  }
}

// -------------------------------------------------------------------- tests

const TESTS = join(ROOT, 'tests')
for (const path of walk(SRC)) {
  if (/\.test\.tsx?$/.test(path))
    fail(path, 'tests live outside src/ — `tests/` mirrors the layout')
}
for (const fam of list(join(TESTS, 'components'))) {
  if (!isDir(join(COMPONENTS, fam)))
    fail(join(TESTS, 'components', fam), `no component family "${fam}" in src/components`)
}

// ------------------------------------------------------------- name clashes

const owners = new Map() // exported name -> ["components/card", ...]
function claim(name, owner) {
  if (!owners.has(name))
    owners.set(name, [])
  owners.get(name).push(owner)
}
// Declared exports only: a family may legitimately re-export another
// module's symbol (same symbol through two families is not a clash).
function declaredNames(file) {
  const names = new Set()
  for (const m of read(file).matchAll(/^export\s+(?:declare\s+)?(?:const|function|class|enum|type|interface)\s+([A-Za-z_$][\w$]*)/gm)) {
    names.add(m[1])
  }
  return names
}
for (const fam of list(COMPONENTS)) {
  const dir = join(COMPONENTS, fam)
  if (!isDir(dir))
    continue
  for (const name of exportedNames(famEntry(fam), { within: dir })) claim(name, `components/${fam}`)
}
for (const path of foundationModules) {
  for (const name of declaredNames(path)) claim(name, 'foundation')
}
for (const [name, where] of owners) {
  const unique = [
    ...new Set(where),
  ]
  if (unique.length > 1)
    problems.push(`export "${name}" is claimed by ${unique.join(', ')} — the barrel's export * lines would collide`)
}

// --------------------------------------------------------------- the firewall

function walk(dir) {
  const out = []
  for (const name of list(dir)) {
    const path = join(dir, name)
    if (isDir(path))
      out.push(...walk(path))
    else if (/\.tsx?$/.test(name))
      out.push(path)
  }
  return out
}

for (const path of walk(join(ROOT, 'playground'))) {
  const text = read(path)
  for (const m of text.matchAll(/from\s+["']((?:\.\.\/)+src\/[^"']+)["']/g)) {
    fail(path, `deep import of the library (${m[1]}) — import from the barrel`)
  }
}
for (const path of ['App.tsx'].map(p => join(ROOT, p)).filter(isFile)) {
  for (const m of read(path).matchAll(/from\s+["']((?:\.\.\/)*src\/[^"']+)["']/g)) {
    fail(path, `deep import of the library (${m[1]}) — import from the barrel`)
  }
}

// ------------------------------------------------------- dependency direction

/** The import graph over `src` modules, collapsed to layers/areas. */
function areaOf(path) {
  const rel = relative(SRC, path).split(sep).join('/')
  if (rel.startsWith('components/'))
    return `components/${rel.split('/')[1]}`
  if (rel.startsWith('foundation/'))
    return 'foundation'
  if (rel.startsWith('color/'))
    return 'color'
  return 'root'
}

function resolveModule(fromFile, spec) {
  const base = join(fromFile, '..', spec)
  for (const candidate of [
    `${base}.ts`,
    `${base}.tsx`,
    join(base, 'index.ts'),
    join(base, 'index.tsx'),
  ]) {
    if (isFile(candidate))
      return candidate
  }
  return null
}

const edges = new Map() // area -> Set(area)
function note(a, b) {
  if (!edges.has(a))
    edges.set(a, new Set())
  edges.get(a).add(b)
}
for (const path of walk(SRC)) {
  if (/\.test\.tsx?$/.test(path))
    continue
  const from = areaOf(path)
  for (const line of read(path).split('\n')) {
    // Both quote styles: this repo writes single quotes, and a double-quote-only
    // pattern silently turned the direction/cycle graph into a no-op (fixed when
    // the component data moved to TS, 2026-11).
    const m = /^\s*import\s[^;]*from\s+["'](\.[^"']+)["']/.exec(line)
    if (!m)
      continue
    const target = resolveModule(path, m[1])
    if (!target)
      continue
    const to = areaOf(target)
    if (from !== to)
      note(from, to)
  }
}

// Direction rules: the layer beneath never reaches up.
for (const to of edges.get('foundation') ?? []) {
  if (to.startsWith('components/'))
    fail(SRC, `foundation imports ${to} — the dependency runs components → foundation`)
  if (to === 'root')
    fail(SRC, 'foundation imports the barrel — foundation is below it')
}
for (const to of edges.get('color') ?? []) {
  if (to.startsWith('components/') || to === 'foundation' || to === 'root') {
    fail(SRC, `the vendored color port imports ${to} — it must stay leaf-level`)
  }
}

// Families may depend on each other one way; a cycle means the split is wrong.
const families = [
  ...edges.keys(),
].filter(a => a.startsWith('components/'))
const reported = new Set()
function walkEdges(node, path) {
  for (const next of edges.get(node) ?? []) {
    if (!next.startsWith('components/'))
      continue
    if (path.includes(next)) {
      const cycle = [
        ...path.slice(path.indexOf(next)),
        next,
      ].map(a => a.replace('components/', ''))
      const key = [
        ...new Set(cycle),
      ].sort().join('>')
      if (!reported.has(key)) {
        reported.add(key)
        problems.push(`component families form a cycle: ${cycle.join(' → ')}`)
      }
      continue
    }
    walkEdges(next, [...path, next])
  }
}
for (const fam of families) walkEdges(fam, [fam])

const crossFamily = families.reduce((n, fam) => n + [
  ...(edges.get(fam) ?? []),
].filter(t => t.startsWith('components/')).length, 0)

// -------------------------------------------------------- type escapes

/**
 * `as unknown as` is the one assertion that erases BOTH sides of a type, so a
 * wrong cast compiles silently. It belongs at a real INTEROP boundary only:
 * the token Proxy (`token-node`), the vendored dynamic-color class, and the
 * widened JSON design data (`theme-resolve`, `shape`, `component-tokens`' own
 * tree erase). Those files are listed here; everything else must use the
 * token layer's checked path helpers (`componentNode` / `columnsAt`).
 *
 * Two narrower shapes are banned EVERYWHERE, because they were the token
 * narrowing copies this guard replaced:
 *   - `comp as unknown as …` / `c as unknown as …` (a `derive` reading its own
 *     tree: use `componentNode(comp, …)` or `columnsAt(…)(comp)`);
 *   - `as unknown as TokenNode<…>` outside `token-node` (a node address is a
 *     path, not a cast).
 */
const TYPE_ESCAPE_FILES = new Set([
  'foundation/component-refs.ts',
  'foundation/component-tokens.ts',
  'foundation/color-scheme.tsx',
  'foundation/shape.ts',
  'foundation/theme-resolve.ts',
  'foundation/token-node.ts',
  // The one family-level escape: its definition publishes transcript rows the
  // contract deliberately omits (the hub's `periodSelector.<side>.<state>.*`
  // copies `stateColors()` spreads in), so a structural assertion cannot check
  // the tree; the suite pins the published leaves instead.
  'components/time-picker/tokens.ts',
])
const ESCAPES = /\bas\s+unknown\s+as\b/g
/** Shapes that are banned even inside an allowed file. */
const NARROWING_ESCAPES = [
  {
    re: /\b(?:comp|c)\s+as\s+unknown\s+as\b/g,
    hint: 'address the node with componentNode()/columnsAt() instead of casting the derive tree',
    allow: new Set(),
  },
  {
    re: /\bas\s+unknown\s+as\s+TokenNode</g,
    hint: 'a node address is a path — use componentNode()/columnsAt()',
    // The Proxy target is the ONE place a raw node is manufactured.
    allow: new Set(['foundation/token-node.ts']),
  },
  {
    re: /\bas\s+unknown\s+as\s+unknown\s+as\b/g,
    hint: 'one `as unknown as` is one too many',
    allow: new Set(),
  },
]
for (const path of walk(SRC)) {
  const source = relative(SRC, path).split(sep).join('/')
  const text = read(path)
  const escapes = text.match(ESCAPES) ?? []
  if (escapes.length > 0 && !TYPE_ESCAPE_FILES.has(source)) {
    fail(path, '`as unknown as` is an interop-boundary assertion only — add the file to TYPE_ESCAPE_FILES with a reason, or use the token layer\'s path helpers')
  }
  for (const { re, hint, allow } of NARROWING_ESCAPES) {
    if (!allow.has(source) && re.test(text))
      fail(path, `token-tree narrowing cast (${re.source}) — ${hint}`)
    re.lastIndex = 0
  }
}

// ----------------------------------------------------------------- the report

if (problems.length) {
  console.error(`structure: ${problems.length} problem(s)\n`)
  for (const p of problems) console.error(`  ${p}`)
  console.error('')
  process.exit(1)
}

const famCount = list(COMPONENTS).filter(f => isDir(join(COMPONENTS, f))).length
console.log(`structure: ok (${famCount} families, ${foundationModules.length} foundation modules, ${owners.size} exported names, ${crossFamily} one-way family deps)`)
