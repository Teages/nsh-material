/**
 * High-signal playground rules: a playground does not import sibling entries,
 * its `entry.ts` is pure data (type-only imports for Node/docs), its subject
 * stays inside `render` without stale signals/props, and it carries `ctx.testID`.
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
/** The directories under `playgrounds/` that are shared, not an entry. */
const SHARED = [
  'kit',
  'registry',
]

function isFile(p) {
  return fs.existsSync(p) && !fs.statSync(p).isDirectory()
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

/** The property a node names, whether spelled `key: …` or `'key': …`. */
function propertyName(node) {
  if (node.type !== 'Property')
    return undefined
  if (node.key.type === 'Identifier')
    return node.key.name
  return typeof node.key.value === 'string'
    ? node.key.value
    : undefined
}

/** The property an object expression holds under `name`, or null. */
function propertyOf(object, name) {
  if (object?.type !== 'ObjectExpression')
    return null
  for (const property of object.properties) {
    if (property.type === 'Property' && propertyName(property) === name)
      return property
  }
  return null
}

/** The function a node holds (`f` or `(x) => …`), or null. */
function functionOf(node) {
  if (node?.type === 'ArrowFunctionExpression' || node?.type === 'FunctionExpression')
    return node
  return null
}

/** Depth-first walk over a node's own fields (never `parent`). */
function walk(node, visit) {
  if (node === null || typeof node !== 'object')
    return
  if (Array.isArray(node)) {
    for (const item of node) walk(item, visit)
    return
  }
  if (typeof node.type !== 'string')
    return
  visit(node)
  for (const [key, value] of Object.entries(node)) {
    if (key === 'parent' || key === 'loc' || key === 'range')
      continue
    if (value !== null && typeof value === 'object')
      walk(value, visit)
  }
}

/** The `props` reads inside a node, by knob name. */
function propsReads(node) {
  const names = new Set()
  walk(node, (inner) => {
    if (inner.type === 'MemberExpression' && inner.object.type === 'Identifier' && inner.object.name === 'props') {
      names.add(inner.property.type === 'Identifier'
        ? inner.property.name
        : inner.property.value)
    }
  })
  return names
}

/** The `playgrounds/<id>` a file lives in, or null when it is not an entry's file. */
function entryOf(cwd, filename) {
  const parts = toRel(cwd, filename).split('/')
  if (parts[0] !== 'playgrounds' || parts.length < 3)
    return null
  if (SHARED.includes(parts[1]))
    return null
  return {
    id: parts[1],
    rel: parts.slice(2).join('/'),
  }
}

// ---------------------------------------------------------------- no-sibling-entry-imports

const noSiblingEntryImports = {
  meta: {
    type: 'problem',
    docs: { description: 'A playground imports its own directory, the kit and the registry, never a sibling entry.' },
    schema: [],
    messages: {
      sibling: 'A playground is self-contained: `{{spec}}` reaches `playgrounds/{{other}}/`, a sibling entry. Put the shared value in `playgrounds/kit/`, or repeat it in each entry.',
    },
  },
  create(context) {
    const cwd = context.cwd ?? process.cwd()
    const entry = entryOf(cwd, context.filename)
    if (entry === null)
      return {}
    const report = createReport(context, 'sibling')
    return importVisitors((spec, node) => {
      if (!spec.startsWith('.'))
        return
      const target = resolveTarget(context.filename, spec)
      if (target === null)
        return
      const parts = toRel(cwd, target).split('/')
      if (parts[0] !== 'playgrounds' || parts.length < 3)
        return
      const other = parts[1]
      if (other === entry.id || SHARED.includes(other))
        return
      report(node, { spec, other })
    })
  },
}

// ---------------------------------------------------------------- entry-type-imports

const entryTypeImports = {
  meta: {
    type: 'problem',
    docs: { description: 'An entry.ts carries `import type` only: it is pure data, and the docs import it in Node.' },
    schema: [],
    messages: {
      runtime: '`entry.ts` is pure data: the docs site imports it in Node, so it runs no import of its own. `{{spec}}` is a runtime import; carry the `Entry` type with `import type { Entry } from \'../registry/model\'`.',
    },
  },
  create(context) {
    const cwd = context.cwd ?? process.cwd()
    const entry = entryOf(cwd, context.filename)
    if (entry === null || entry.rel !== 'entry.ts')
      return {}
    const report = createReport(context, 'runtime')
    return importVisitors((spec, node) => {
      if (node.type === 'ImportDeclaration' && node.importKind === 'type')
        return
      report(node, { spec })
    })
  },
}

// ---------------------------------------------------------------- render-scope

/**
 * Each knob of a `knobs: { … }` literal, with whether it remounts: the option
 * object is the knob's own (`{ remount: true }`) or the last argument of its
 * builder (`toggle(false, { remount: true })`).
 */
function knobRemounts(knobs) {
  const remounts = new Map()
  for (const property of knobs.properties) {
    if (property.type !== 'Property')
      continue
    const name = propertyName(property)
    if (name === undefined)
      continue
    const value = property.value
    const options = value.type === 'CallExpression'
      ? value.arguments[value.arguments.length - 1]
      : value
    const remount = propertyOf(options, 'remount')
    remounts.set(name, remount?.value.type === 'Literal' && remount.value.value === true)
  }
  return remounts
}

/**
 * The subject a `definePlayground` call declares: its `render` property (and
 * function) and the knob remounts beside it, or null when the module has none.
 */
function declarationOf(program) {
  let found = null
  walk(program, (node) => {
    if (found !== null || node.type !== 'CallExpression' || node.callee.type !== 'Identifier' || node.callee.name !== 'definePlayground')
      return
    const subject = node.arguments[1]
    if (subject?.type !== 'ObjectExpression')
      return
    const render = propertyOf(subject, 'render')
    const fn = functionOf(render?.value)
    if (render === null || fn === null)
      return
    const knobs = propertyOf(subject, 'knobs')
    found = {
      property: render,
      fn,
      knobs: knobs === null
        ? null
        : knobRemounts(knobs.value),
    }
  })
  return found
}

const renderScope = {
  meta: {
    type: 'problem',
    docs: { description: 'A playground\'s subject is declared inside `render`: no destructured props, no module-scope signal or JSX, and a knob that seeds a signal remounts.' },
    schema: [],
    messages: {
      destructured: 'The subject reads its props in JSX (`variant={props.variant}`): each one follows its control. Do not destructure the `props` argument, which copies the value once.',
      topSignal: 'A playground\'s state lives inside `render(_props, ctx)`: a `signal(...)` at module scope is created once, outside the theme root and shared by every mount. Move it into `render`.',
      topJsx: 'JSX is built inside `render(_props, ctx)`: module-scope JSX is built before the theme root exists and throws `No Material theme`. Move it into `render`, or into a function `render` calls.',
      liveSignal: 'A knob that seeds a signal remounts: `signal(props.{{name}})` copies the value once, when the view mounts, so the knob carries `{ remount: true }`. Otherwise a later change to it never reaches the signal.',
    },
  },
  create(context) {
    const cwd = context.cwd ?? process.cwd()
    const entry = entryOf(cwd, context.filename)
    if (entry === null || entry.rel !== 'playground.tsx')
      return {}
    const destructured = createReport(context, 'destructured')
    const topSignal = createReport(context, 'topSignal')
    const topJsx = createReport(context, 'topJsx')
    const liveSignal = createReport(context, 'liveSignal')
    const atModuleScope = node => node.parent?.type === 'VariableDeclaration' && node.parent.parent?.type === 'Program'
    return {
      Program(node) {
        const render = declarationOf(node)
        if (render === null)
          return
        if (render.fn.params[0]?.type === 'ObjectPattern')
          destructured(render.property)
        if (render.knobs === null)
          return
        walk(render.fn.body, (inner) => {
          if (inner.type !== 'CallExpression' || inner.callee.type !== 'Identifier' || inner.callee.name !== 'signal')
            return
          for (const argument of inner.arguments) {
            for (const name of propsReads(argument)) {
              if (render.knobs.get(name) !== true)
                liveSignal(inner, { name })
            }
          }
        })
      },
      VariableDeclarator(node) {
        if (!atModuleScope(node))
          return
        if (node.init?.type === 'CallExpression' && node.init.callee.type === 'Identifier' && node.init.callee.name === 'signal')
          topSignal(node.init)
        else if (node.init?.type === 'JSXElement' || node.init?.type === 'JSXFragment')
          topJsx(node.init)
      },
      ExpressionStatement(node) {
        if (node.parent?.type !== 'Program')
          return
        if (node.expression.type === 'CallExpression' && node.expression.callee.type === 'Identifier' && node.expression.callee.name === 'signal')
          topSignal(node.expression)
      },
    }
  },
}

// ---------------------------------------------------------------- render-test-id

const renderTestId = {
  meta: {
    type: 'problem',
    docs: { description: 'A subject carries `ctx.testID`, the id the stage and a test address it by.' },
    schema: [],
    messages: {
      missing: 'A subject carries `ctx.testID`: the stage names it `subject` in the knob view and `subject-<value>` in an example, and a test addresses it by that id. `render` of `{{id}}` never reads it.',
    },
  },
  create(context) {
    const cwd = context.cwd ?? process.cwd()
    const entry = entryOf(cwd, context.filename)
    if (entry === null || entry.rel !== 'playground.tsx')
      return {}
    const report = createReport(context, 'missing')
    return {
      Program(node) {
        const render = declarationOf(node)
        if (render === null)
          return
        const ctx = render.fn.params[1]
        const name = ctx?.type === 'Identifier'
          ? ctx.name
          : null
        let carried = false
        walk(render.fn.body, (inner) => {
          if (name === null || inner.type !== 'MemberExpression')
            return
          if (inner.object.type === 'Identifier' && inner.object.name === name && inner.property.name === 'testID')
            carried = true
        })
        if (!carried)
          report(render.property, { id: entry.id })
      },
    }
  },
}

export default {
  meta: { name: 'nsh-material-playgrounds' },
  rules: {
    'entry-type-imports': entryTypeImports,
    'no-sibling-entry-imports': noSiblingEntryImports,
    'render-scope': renderScope,
    'render-test-id': renderTestId,
  },
}
