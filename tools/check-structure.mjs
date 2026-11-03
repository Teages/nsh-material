#!/usr/bin/env node
// Structural guard for the component library's layout (see
// packages/native-shell-material/src/CONVENTIONS.md "Repo layout"). Runs in
// `tools/test-par.sh` and can be run on its own:
//
//   node tools/check-structure.mjs
//
// The library is the workspace package `packages/native-shell-material`
// (`@teages/native-shell-material`); the repo root is the catalog app that
// consumes it. Paths below are the package's unless said otherwise.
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
//   5. nothing outside the package imports a path under its `src/` except the
//      tests under its `tests/` (they pin internals; `playground/` and the app
//      entry use the published specifier `@teages/native-shell-material`
//      only), `src/` itself holds no test files, and the package.json keeps
//      the publishing contract that makes that specifier tree-shakeable
//      (`sideEffects: false`, `exports["."]` → `./src/index.ts`, no subpaths);
//   6. dependency direction: `foundation/token/` imports only itself,
//      components never import the baseline data or static motion presets,
//      `foundation/` never imports a component or the
//      barrel, the vendored `color/` stays leaf-level, and component families
//      may depend on each other one way only (no cycles).
//
// It is deliberately text-based: no build, no TypeScript, runs in ~30ms, so it
// can gate every test run.

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const ROOT = join(import.meta.dirname, '..')
const PKG = join(ROOT, 'packages', 'native-shell-material')
const SRC = join(PKG, 'src')
const PACKAGE_NAME = '@teages/native-shell-material'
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
  const testDir = join(PKG, 'tests', 'components', fam)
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
  // Component values live in ./tokens.ts (or a renderer constant); the old
  // design-data modules are retired, so their return is a layout error.
  for (const retired of ['token-data.ts', 'token-data.tsx']) {
    if (isFile(join(dir, retired)))
      fail(join(dir, retired), 'component values live in ./tokens.ts — token-data modules are retired for src/components')
  }
  for (const f of list(dir)) {
    if (f.endsWith('.json'))
      fail(join(dir, f), 'component values live in ./tokens.ts — JSON is retired for src/components')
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
 * Foundation modules that stay internal, by path under `src/foundation/`.
 * `token/token-node` is the node machinery behind `md.*`: its public surface
 * (TokenNode, tokenPath, TOKEN_META) is re-exported by token/material-theme,
 * so listing it here keeps the barrel from exporting the same names twice.
 * `token/token-definition` is the definition format both layers and the
 * component defaults share (re-exported where it is API). `token/component-refs`
 * is the shared reference layer UNDER the component token tables (`colorRef`,
 * `elevationRef`, `typescaleColumns`): mechanism for `src/components/`, not
 * app-facing API.
 */
const INTERNAL_FOUNDATION = new Set([
  'calendar',
  'ripple',
  'time',
  'token/component-refs',
  'token/token-definition',
  'token/token-node',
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

const TESTS = join(PKG, 'tests')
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

// A consumer reaches the library through its published specifier only: a
// relative path into the package's `src/` (which would bypass the package.json
// `exports` map in a real install) or a subpath of the specifier both fail.
const DEEP_IMPORT = [
  /from\s+["']((?:\.\.\/)+packages\/native-shell-material\/src\/[^"']+)["']/g,
  /from\s+["'](@teages\/native-shell-material\/[^"']+)["']/g,
  /from\s+["']((?:\.\.\/)+src\/[^"']+)["']/g,
  /from\s+["'](\.\.?\/[^"']*packages\/native-shell-material[^"']*)["']/g,
]
const CONSUMERS = [
  ...walk(join(ROOT, 'playground')),
  ...['App.tsx'].map(p => join(ROOT, p)).filter(isFile),
]
for (const path of CONSUMERS) {
  const text = read(path)
  for (const re of DEEP_IMPORT) {
    for (const m of text.matchAll(re))
      fail(path, `deep import of the library (${m[1]}) — import from "${PACKAGE_NAME}"`)
  }
}

// ------------------------------------------------------- publishing contract

const pkgJson = JSON.parse(read(join(PKG, 'package.json')))
if (pkgJson.name !== PACKAGE_NAME)
  fail(join(PKG, 'package.json'), `name must be "${PACKAGE_NAME}" (the specifier every consumer imports)`)
const sideEffects = Array.isArray(pkgJson.sideEffects)
  ? pkgJson.sideEffects
  : []
const testsSideEffectful = sideEffects.length === 2
  && sideEffects.includes('**/*.test.ts')
  && sideEffects.includes('**/*.test.tsx')
if (!testsSideEffectful) {
  fail(join(PKG, 'package.json'), 'sideEffects must be exactly ["**/*.test.ts", "**/*.test.tsx"] — the test files are imported for their side effects (`nsh test` runs 0 tests when the bundler can shake them), and every other module must stay shakeable (measured: a themed Button app is 165 KB with this, 555 KB without)')
}
const exportsField = pkgJson.exports?.['.']
const entry = typeof exportsField === 'string'
  ? exportsField
  : exportsField?.default
if (entry !== './src/index.ts' || exportsField?.types !== './src/index.ts') {
  fail(join(PKG, 'package.json'), 'exports["."] must point types and default at ./src/index.ts (nsh compiles the TSX itself; a build step would ship a second copy of the API)')
}
const subpaths = Object.keys(pkgJson.exports ?? {}).filter(k => k !== '.')
if (subpaths.length > 0)
  fail(join(PKG, 'package.json'), `exports must stay "." only (found ${subpaths.join(', ')}) — the barrel is the one public entry`)
if (!Array.isArray(pkgJson.files) || !pkgJson.files.includes('src'))
  fail(join(PKG, 'package.json'), 'files must ship src/ (the package is TSX source, not a build output)')
if (Object.keys(pkgJson.dependencies ?? {}).length > 0)
  fail(join(PKG, 'package.json'), 'the package has no runtime dependencies — nsh resolves `nsh` and `nsh/base` itself')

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

// The token core stands alone: `foundation/token/` (the provider and the read
// chain) imports nothing but itself and nsh. Theme data, the scheme generator
// (`color/`), style math and every other foundation module sit ABOVE it.
const TOKEN = join(FOUNDATION, 'token')
for (const path of walk(TOKEN)) {
  for (const line of read(path).split('\n')) {
    const m = /^\s*(?:import|export)\s[^;]*from\s+["'](\.[^"']+)["']/.exec(line)
    if (!m)
      continue
    const target = join(path, '..', m[1])
    if (!target.startsWith(TOKEN + sep))
      fail(path, `the token core imports ${m[1]} — foundation/token/ depends on nothing outside itself`)
  }
}

// Components read the PROVIDED theme. The baseline data (theme/static,
// theme/baseline, theme/tokens) and motion's static presets answer the shipped
// baseline whatever the app provides, so a component never imports them; it
// uses the token/read readers and the motion `*From(md)` twins instead.
const BASELINE_MODULES = /foundation\/theme\/(?:static|baseline|tokens\/)/
const STATIC_MOTION = /^(?:ENTER_OVERLAY|EXIT_OVERLAY|ENTER_TRANSIENT|DURATION|EASING_\w+|SPRING_\w+)$/
for (const path of walk(COMPONENTS)) {
  const text = read(path)
  for (const m of text.matchAll(/^import\s[^;]*?from\s+["']([^"']+)["']/gm)) {
    if (BASELINE_MODULES.test(m[1]))
      fail(path, `imports the baseline data (${m[1]}) — read the provided theme through foundation/token/read`)
    if (/foundation\/motion$/.test(m[1])) {
      const clause = /\{([^}]*)\}/.exec(m[0])?.[1] ?? ''
      for (const spec of clause.split(',')) {
        const name = spec.trim().replace(/^type\s+/, '').split(/\s+as\s+/)[0]
        if (STATIC_MOTION.test(name))
          fail(path, `imports the static motion preset ${name} — use its *From(md) twin (enterOverlayFrom, easingFrom, durationFrom, springPresetFrom)`)
      }
    }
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
 * widened JSON design data (`shape`, `component-tokens`' own tree erase). Those files are listed here; everything else must use the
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
  'foundation/shape.ts',
  'foundation/theme/color-scheme.tsx',
  'foundation/token/component-refs.ts',
  'foundation/token/component-tokens.ts',
  'foundation/token/token-node.ts',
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
    allow: new Set(['foundation/token/token-node.ts']),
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
