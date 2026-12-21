/**
 * High-signal repository boundary and nsh/MD3E correctness rules for ESLint.
 * Sibling `*.test.mjs` files cover them with ESLint's RuleTester.
 */

import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'

const posix = p => p.split(path.sep).join('/')
const toRel = (cwd, abs) => posix(path.relative(cwd, abs))
const EXTENSIONS = [
  '',
  '.ts',
  '.tsx',
  '/index.ts',
  '/index.tsx',
]
const IMPORT_PRESETS = [
  'nsh',
  'nsh/base',
  'nsh/test',
  'nsh-material',
]

function isFile(p) {
  return fs.existsSync(p) && !fs.statSync(p).isDirectory()
}

function isDir(p) {
  return fs.existsSync(p) && fs.statSync(p).isDirectory()
}

/** The file a relative specifier names, or null when nothing matches. */
function resolveTarget(fromFile, spec) {
  const base = path.resolve(path.dirname(fromFile), spec)
  for (const ext of EXTENSIONS) {
    const candidate = base + ext
    if (isFile(candidate))
      return posix(candidate)
  }
  return null
}

/** The specifier an import/export/dynamic-import node carries, or null. */
function specOf(node) {
  if (node.type === 'ImportExpression') {
    return typeof node.source.value === 'string'
      ? node.source.value
      : null
  }
  return node.source !== null && typeof node.source?.value === 'string'
    ? node.source.value
    : null
}

/** Visitors for every form that names a module. */
function importVisitors(visit) {
  const run = (node) => {
    const spec = specOf(node)
    if (spec !== null)
      visit(spec, node)
  }
  return {
    ImportDeclaration: run,
    ExportAllDeclaration: run,
    ExportNamedDeclaration: run,
    ImportExpression: run,
  }
}

function createReport(context, messageId) {
  return (node, data) => context.report({ node, messageId, data: data ?? {} })
}

// ---------------------------------------------------------------- foundation-independent

const foundationIndependent = {
  meta: {
    type: 'problem',
    docs: { description: 'src/foundation never imports a component or the public barrel.' },
    schema: [],
    messages: {
      component: '`src/foundation/` never imports a component: `{{spec}}` reaches `{{target}}`. The dependency runs one way, component → foundation.',
      barrel: '`src/foundation/` never imports the barrel (`nsh-material`, `src/index.ts`): `{{spec}}`. Import the specific foundation module instead.',
    },
  },
  create(context) {
    const cwd = context.cwd ?? process.cwd()
    const rel = toRel(cwd, context.filename)
    if (!rel.startsWith('src/foundation/'))
      return {}
    const component = createReport(context, 'component')
    const barrel = createReport(context, 'barrel')
    return importVisitors((spec, node) => {
      if (spec.startsWith('.')) {
        const target = resolveTarget(context.filename, spec)
        if (target === null)
          return
        const targetRel = toRel(cwd, target)
        if (targetRel.startsWith('src/components/'))
          component(node, { spec, target: targetRel })
        else if (targetRel === 'src/index.ts')
          barrel(node, { spec })
        return
      }
      if (spec === 'nsh-material')
        barrel(node, { spec })
    })
  },
}

// ---------------------------------------------------------------- import-allowlist

const importAllowlist = {
  meta: {
    type: 'problem',
    docs: { description: 'The library imports nsh and its subpaths, nsh-material and relative paths, nothing from node_modules.' },
    schema: [],
    messages: {
      bare: 'The library has no runtime npm dependency: a repo module imports only `nsh`, `nsh/base`, `nsh/test`, `nsh-material` or a relative path, never `{{spec}}`.',
    },
  },
  create(context) {
    const cwd = context.cwd ?? process.cwd()
    const rel = toRel(cwd, context.filename)
    if (!/^(?:src|tests|playgrounds|examples)\//.test(rel))
      return {}
    const report = createReport(context, 'bare')
    return importVisitors((spec, node) => {
      if (spec.startsWith('.') || IMPORT_PRESETS.includes(spec))
        return
      report(node, { spec })
    })
  },
}

// ---------------------------------------------------------------- no-src-import

const noSrcImport = {
  meta: {
    type: 'problem',
    docs: { description: 'A playground or the example app imports nsh-material, never a file under src/.' },
    schema: [],
    messages: {
      relative: 'A caller imports the module specifier (`nsh-material`), never a component file: `{{spec}}` reaches `{{target}}`. The barrel is the one public entry.',
    },
  },
  create(context) {
    const cwd = context.cwd ?? process.cwd()
    const rel = toRel(cwd, context.filename)
    if (!rel.startsWith('playgrounds/') && !rel.startsWith('examples/'))
      return {}
    const report = createReport(context, 'relative')
    return importVisitors((spec, node) => {
      if (!spec.startsWith('.'))
        return
      const target = resolveTarget(context.filename, spec)
      if (target === null)
        return
      const targetRel = toRel(cwd, target)
      if (targetRel.startsWith('src/'))
        report(node, { spec, target: targetRel })
    })
  },
}

// ---------------------------------------------------------------- family-graph

const importCache = new Map()

function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1')
}

/** Every module specifier a file on disk names (used to walk other files). */
function specifiersOf(file) {
  let specs = importCache.get(file)
  if (specs)
    return specs
  specs = []
  importCache.set(file, specs)
  if (!isFile(file))
    return specs
  const text = stripComments(fs.readFileSync(file, 'utf8'))
  for (const line of text.split('\n')) {
    const from = /\bfrom\s*['"]([^'"]+)['"]/.exec(line)
    if (from !== null) {
      specs.push(from[1])
      continue
    }
    const side = /^\s*import\s*['"]([^'"]+)['"]/.exec(line)
    if (side !== null)
      specs.push(side[1])
  }
  return specs
}

function filesUnder(dir, acc = []) {
  if (!isDir(dir))
    return acc
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name)
    if (entry.isDirectory())
      filesUnder(file, acc)
    else if (/\.tsx?$/.test(entry.name))
      acc.push(posix(file))
  }
  return acc
}

const familyCache = new Map()

/** Every OTHER family the family's files import (intra-family edges are not a cycle). */
function importsOfFamily(cwd, family) {
  const key = `${cwd}\0${family}`
  let families = familyCache.get(key)
  if (families)
    return families
  families = new Set()
  familyCache.set(key, families)
  for (const file of filesUnder(path.join(cwd, 'src/components', family))) {
    for (const spec of specifiersOf(file)) {
      if (!spec.startsWith('.'))
        continue
      const target = resolveTarget(file, spec)
      if (target === null)
        continue
      const parts = toRel(cwd, target).split('/')
      if (parts[0] !== 'src' || parts[1] !== 'components' || parts.length < 4 || parts[2] === family)
        continue
      families.add(parts[2])
    }
  }
  return families
}

/** The chain of families that leads from `start` back to `goal`, or null. */
function familyPath(start, goal, cwd, seen = new Set()) {
  if (start === goal)
    return [start]
  if (seen.has(start))
    return null
  seen.add(start)
  for (const next of importsOfFamily(cwd, start)) {
    const chain = familyPath(next, goal, cwd, seen)
    if (chain !== null)
      return [start, ...chain]
  }
  return null
}

const familyGraph = {
  meta: {
    type: 'problem',
    docs: { description: 'Component families depend on each other one way only: the family import graph is acyclic.' },
    schema: [],
    messages: {
      cycle: 'Component families depend on each other one way only: `{{spec}}` reaches `{{target}}`, which imports `{{from}}` back ({{cycle}}). Move the shared code into a module both families import.',
    },
  },
  create(context) {
    const cwd = context.cwd ?? process.cwd()
    const from = posix(context.filename)
    const rel = toRel(cwd, from)
    if (!rel.startsWith('src/components/'))
      return {}
    const family = rel.split('/')[2]
    const report = createReport(context, 'cycle')
    return importVisitors((spec, node) => {
      if (!spec.startsWith('.'))
        return
      const target = resolveTarget(from, spec)
      if (target === null)
        return
      const parts = toRel(cwd, target).split('/')
      if (parts[0] !== 'src' || parts[1] !== 'components' || parts.length < 4 || parts[2] === family)
        return
      const chain = familyPath(parts[2], family, cwd)
      if (chain === null)
        return
      const cycle = [
        family,
        ...chain.slice(0, -1),
      ]
      // One report per cycle: the alphabetically first family owns it.
      if (family !== [...cycle].sort()[0])
        return
      report(node, {
        spec,
        target: parts[2],
        from: family,
        cycle: [...cycle, family].join(' → '),
      })
    })
  },
}

// ---------------------------------------------------------------- layout-animation-guard

const layoutAnimationGuard = {
  meta: {
    type: 'problem',
    docs: { description: 'A file that animates with LayoutAnimation also calls layoutAnimationAllowed().' },
    schema: [],
    messages: {
      unguarded: 'Animate with `LayoutAnimation` only behind `layoutAnimationAllowed()` (reduced motion): `{{file}}` calls it unguarded.',
    },
  },
  create(context) {
    const cwd = context.cwd ?? process.cwd()
    const rel = toRel(cwd, context.filename)
    if (!rel.startsWith('src/'))
      return {}
    const report = createReport(context, 'unguarded')
    let uses = null
    let guarded = false
    return {
      Identifier(node) {
        if (node.name === 'LayoutAnimation' && uses === null)
          uses = node
      },
      CallExpression(node) {
        if (node.callee.type === 'Identifier' && node.callee.name === 'layoutAnimationAllowed')
          guarded = true
      },
      'Program:exit': (node) => {
        if (uses !== null && !guarded)
          report(node, { file: rel })
      },
    }
  },
}

// ---------------------------------------------------------------- manual-clock

const manualClock = {
  meta: {
    type: 'problem',
    docs: { description: 'Every test opens its app on the manual clock.' },
    schema: [],
    messages: {
      missing: 'Every test opens its app on the manual clock: `open(entry, { clock: {} })`. The app time then moves only as the test says (`app.clock.runFor`).',
      noClock: 'Every test opens its app on the manual clock: the options of this `open` carry no `clock`. Add `clock: {}`.',
    },
  },
  create(context) {
    const cwd = context.cwd ?? process.cwd()
    const rel = toRel(cwd, context.filename)
    if (!/^(?:tests|playgrounds)\/.*\.test\.tsx?$/.test(rel))
      return {}
    const missing = createReport(context, 'missing')
    const noClock = createReport(context, 'noClock')
    return {
      CallExpression(node) {
        if (node.callee.type !== 'Identifier' || node.callee.name !== 'open')
          return
        const options = node.arguments[1]
        if (options === undefined) {
          missing(node)
          return
        }
        if (options.type !== 'ObjectExpression')
          return
        const hasClock = options.properties.some(property => property.type === 'Property' && property.key.type === 'Identifier' && property.key.name === 'clock')
        if (!hasClock)
          noClock(options)
      },
    }
  },
}

// ---------------------------------------------------------------- no-theme-token-import

const THEME_DATA = /^src\/foundation\/theme\/(?:static|baseline)\.tsx?$|^src\/foundation\/theme\/tokens\//
const MOTION_CONSTANT = /^(?:SPRING_|EASING_|DURATION|ENTER_|EXIT_)/

const noThemeTokenImport = {
  meta: {
    type: 'problem',
    docs: { description: 'A component reads colours and motion through the token tree, not a theme data module.' },
    schema: [],
    messages: {
      theme: 'A component reads the theme through the token tree, never a data module: `{{spec}}` reaches `{{target}}`. Read `md.sys.*` / `md.comp.*`.',
      motion: 'A component reads motion through the token tree, never a foundation constant: `{{name}}` comes from `{{spec}}`. Read `md.sys.motion.*`.',
    },
  },
  create(context) {
    const cwd = context.cwd ?? process.cwd()
    const rel = toRel(cwd, context.filename)
    if (!rel.startsWith('src/components/'))
      return {}
    const theme = createReport(context, 'theme')
    const motion = createReport(context, 'motion')
    return {
      ImportDeclaration(node) {
        const spec = specOf(node)
        if (spec === null || !spec.startsWith('.'))
          return
        const target = resolveTarget(context.filename, spec)
        if (target === null)
          return
        const targetRel = toRel(cwd, target)
        if (THEME_DATA.test(targetRel)) {
          theme(node, { spec, target: targetRel })
          return
        }
        if (targetRel !== 'src/foundation/motion.ts')
          return
        for (const specifier of node.specifiers) {
          const name = specifier.local.name
          if (specifier.type === 'ImportSpecifier' && MOTION_CONSTANT.test(name))
            motion(specifier, { name, spec })
        }
      },
    }
  },
}

// ---------------------------------------------------------------- no-prop-destructuring

const noPropDestructuring = {
  meta: {
    type: 'problem',
    docs: { description: 'A component keeps `props` whole: a destructured parameter reads once and drops the caller update.' },
    schema: [],
    messages: {
      param: 'A component takes its props whole (`function {{name}}(props: {{name}}Props)`): a destructured parameter reads once and drops the caller\'s update.',
    },
  },
  create(context) {
    const cwd = context.cwd ?? process.cwd()
    const rel = toRel(cwd, context.filename)
    if (!rel.startsWith('src/components/') || !rel.endsWith('.tsx'))
      return {}
    const report = createReport(context, 'param')
    return {
      FunctionDeclaration(node) {
        const name = node.id?.name ?? ''
        if (!/^[A-Z]/.test(name) || node.params[0]?.type !== 'ObjectPattern')
          return
        report(node.params[0], { name })
      },
    }
  },
}

export default {
  meta: { name: 'nsh-material' },
  rules: {
    'family-graph': familyGraph,
    'foundation-independent': foundationIndependent,
    'import-allowlist': importAllowlist,
    'layout-animation-guard': layoutAnimationGuard,
    'manual-clock': manualClock,
    'no-prop-destructuring': noPropDestructuring,
    'no-src-import': noSrcImport,
    'no-theme-token-import': noThemeTokenImport,
  },
}
