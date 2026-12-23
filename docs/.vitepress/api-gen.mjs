/**
 * Builds what the API reference and the site search read:
 *
 *   node docs/.vitepress/api-gen.mjs        (pnpm -C docs api:build)
 *
 * - `generated/api.json`: per docs page, the public exports it documents
 *   (`catalog-api-map.mjs`), extracted from `src/index.ts` with the TypeScript
 *   checker — each component's props (name, type, required, default, JSDoc),
 *   each function's signature and each token tree's key paths.
 * - `generated/search-index.json`: one item per page — every catalog entry and
 *   the guide pages — with its title, description, headings, the symbols it
 *   documents and the ones it merely mentions.
 *
 * The barrel is read, not imported: the tree is only as good as the types, so
 * the checker resolves every JSDoc comment, inherited member and union the
 * compiler sees. The catalog registry is pure data transpiled through
 * `ts.transpileModule` so this script runs on any Node version without
 * experimental loader hooks or native `.ts` type-stripping. A name the map
 * lists that the barrel does not export, or a component or `*_TOKENS` constant
 * no page lists, fails the build.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import ts from 'typescript'

import { CATALOG_API, FAMILIES, GUIDE_PAGES } from './catalog-api-map.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const srcRoot = join(root, 'src')
const generated = join(root, 'docs/.vitepress/generated')

/** The deepest a token key path goes (`filled.container.color` is three). */
const TOKEN_KEY_DEPTH = 3
/** The most key paths one token tree lists. */
const TOKEN_KEY_CAP = 96
/** The longest a printed type or signature may be before it is cut with an ellipsis. */
const TYPE_LENGTH_CAP = 200

/** What the self-check found: a problem fails the build, a warning is only reported. */
const problems = []
const warnings = []
/** Every public export of the barrel, by name. */
const exportsByName = new Map()

// ---------------------------------------------------------------------------
// The registry: transpile & load pure TypeScript data modules via `typescript`
// so this script runs on any Node version (no `registerHooks` or native `.ts`
// type-stripping required).

const tsModuleCache = new Map()

/** Loads a pure-TS module graph (relative `.ts` imports only) using `ts.transpileModule`. */
function loadTsModule(filePath) {
  const resolved = existsSync(filePath)
    ? filePath
    : (existsSync(`${filePath}.ts`)
        ? `${filePath}.ts`
        : join(filePath, 'index.ts'))
  if (tsModuleCache.has(resolved))
    return tsModuleCache.get(resolved).exports

  const source = readFileSync(resolved, 'utf8')
  const { outputText } = ts.transpileModule(source, {
    fileName: resolved,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  })
  const mod = { exports: {} }
  tsModuleCache.set(resolved, mod)
  const dir = dirname(resolved)
  const localRequire = (specifier) => {
    if (!specifier.startsWith('.'))
      throw new Error(`loadTsModule: unsupported bare import "${specifier}" from ${resolved}`)
    return loadTsModule(resolve(dir, specifier))
  }
  const wrapper = vm.runInThisContext(`(function(exports, require, module) {\n${outputText}\n})`, {
    filename: resolved,
  })
  wrapper(mod.exports, localRequire, mod)
  return mod.exports
}

// ---------------------------------------------------------------------------
// The checker.

const tsconfig = join(root, 'tsconfig.json')
// The root config extends the nsh-generated one; generate it on fresh checkouts.
if (!existsSync(join(root, 'playgrounds/.nsh/tsconfig.json'))) {
  const run = spawnSync('nsh', [
    'check',
    join(root, 'playgrounds'),
  ], { cwd: root, encoding: 'utf8' })
  if (run.status !== 0)
    throw new Error(`nsh check playgrounds failed:\n${run.stderr}${run.stdout}`)
}
const parsed = ts.getParsedCommandLineOfConfigFile(tsconfig, { noEmit: true, skipLibCheck: true }, {
  ...ts.sys,
  onUnRecoverableConfigFileDiagnostic: diagnostic => (
    console.error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'))
  ),
})
if (!parsed)
  throw new Error(`could not read ${tsconfig}`)

const program = ts.createProgram([
  join(srcRoot, 'index.ts'),
], parsed.options)
const checker = program.getTypeChecker()
const barrel = program.getSourceFile(join(srcRoot, 'index.ts'))
if (!barrel)
  throw new Error('src/index.ts is not in the program')

/** One public export of the barrel, resolved through its `export … from` alias. */
class Export {
  constructor(name, symbol, declaration) {
    this.name = name
    this.symbol = symbol
    this.declaration = declaration
    /** The declaration's file under `src/` without its extension (`components/button/tokens-tree`): what the families match. */
    this.family = relative(srcRoot, declaration.getSourceFile().fileName).replace(/\.tsx?$/, '').replaceAll('\\', '/')
  }

  get isValue() {
    return (this.symbol.flags & ts.SymbolFlags.Value) !== 0
  }

  /** The variable or function this export declares, when it is a value with a type of its own. */
  get valueDeclaration() {
    return this.symbol.valueDeclaration ?? this.declaration
  }
}

for (const alias of checker.getExportsOfModule(checker.getSymbolAtLocation(barrel))) {
  const symbol = alias.flags & ts.SymbolFlags.Alias
    ? checker.getAliasedSymbol(alias)
    : alias
  const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0]
  if (!declaration)
    continue
  exportsByName.set(alias.name, new Export(alias.name, symbol, declaration))
}

// ---------------------------------------------------------------------------
// Reading the types.

const TYPE_FLAGS = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasForOutside

/** `true` when the type is an object or intersection whose members the table lists. */
function isObject(type) {
  return (type.flags & (ts.TypeFlags.Object | ts.TypeFlags.Intersection)) !== 0
    && type.getCallSignatures().length === 0
    && type.getConstructSignatures().length === 0
    && checker.getPropertiesOfType(type).length > 0
}

/** The type a symbol names at `location`, or undefined when the compiler has nothing for it. */
function typeOf(symbol, location) {
  const type = checker.getTypeOfSymbolAtLocation(symbol, location)
  return type || undefined
}

/** A type as a reader meets it in the source: the alias it was written as, unions spelled out. */
function typeText(type, location) {
  const text = checker.typeToString(type, location, TYPE_FLAGS).replace(/\s+/g, ' ')
  return text.length > TYPE_LENGTH_CAP
    ? `${text.slice(0, TYPE_LENGTH_CAP - 1)}…`
    : text
}

/** The parameter's type with its intersections spread, so inherited members are listed once. */
function objectTypeOf(type) {
  if (!type || !(type.flags & (ts.TypeFlags.Object | ts.TypeFlags.Intersection | ts.TypeFlags.Union)))
    return undefined
  if (type.flags & ts.TypeFlags.Union) {
    // `A | undefined`: the object members are the table's subject.
    const members = type.types.filter(part => !(part.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null)))
    if (members.length !== 1)
      return undefined
    return objectTypeOf(members[0])
  }
  return isObject(type)
    ? type
    : undefined
}

/**
 * A declaration's documentation: the comment's text with the JSDoc tags
 * separated, whitespace collapsed. Tags the table shows on their own
 * (`@default`, `@deprecated`) are returned beside the text.
 */
function documentation(symbol) {
  const parts = symbol.getDocumentationComment(checker)
  const text = ts.displayPartsToString(parts)
  const tags = symbol.getJsDocTags(checker)
  const defaultTag = tags.find(tag => tag.name === 'default' || tag.name === 'defaultvalue')
  return {
    description: text.replace(/\s+/g, ' ').trim(),
    defaultValue: defaultTag
      ? ts.displayPartsToString(defaultTag.text).replace(/\s+/g, ' ').trim()
      : undefined,
    deprecated: tags.some(tag => tag.name === 'deprecated'),
  }
}

/**
 * The default a JSDoc comment states in prose, lifted out of the description
 * it was found in — or not, when the parenthetical is a sentence:
 *
 * - `(default)`, `(default, pill)` after an item: the item's first token is
 *   the default (`sm 40 (default)` is `sm`) and only the marker goes.
 * - `(default: sm)`, `(default "horizontal")`: the spelled-out value.
 * - `Defaults to 40dp.`: the value; the sentence stays.
 */
function liftDefault(description) {
  const value = text => text.replace(/`/g, '').trim().replace(/^['"]|['"]$/g, '')
  const tidy = text => text.replace(/\s+([,.;:])/g, '$1').replace(/\s{2,}/g, ' ').trim()
  /** The description with `match` replaced by `replacement`. */
  const replaceAt = (match, replacement) => tidy(
    description.slice(0, match.index) + replacement + description.slice(match.index + match[0].length),
  )

  // `(default: …)`: a literal or a name is the value; otherwise the literal before it is.
  const explicit = /\(\s*default:\s*(?<spelled>\S[^)]*)\)/i.exec(description)
  if (explicit) {
    const spelled = explicit.groups.spelled.trim()
    const before = /(?<value>`[^`]+`|"[^"]+"|'[^']+')\s*$/.exec(description.slice(0, explicit.index))
    if (/^(?:[\w.-]+|`[^`]+`|"[^"]+"|'[^']+')$/.test(spelled)) {
      return {
        defaultValue: value(spelled),
        description: replaceAt(explicit, ''),
      }
    }
    if (before) {
      return {
        defaultValue: value(before.groups.value),
        description: replaceAt(explicit, `(${spelled})`),
      }
    }
    return { description }
  }
  // `(default "horizontal")`.
  const quoted = /\(\s*default\s+(?<value>`[^`]+`|"[^"]+"|'[^']+')\s*\)/i.exec(description)
  if (quoted) {
    return {
      defaultValue: value(quoted.groups.value),
      description: replaceAt(quoted, ''),
    }
  }

  // `sm 40 (default)`, `"modal" (default, sheet)`: the item before the marker
  // starts with the value. A phrase ("the text input (default)") states its
  // default in prose and is left whole.
  const marked = /\(\s*default(?:\s*,\s*(?<rest>\S[^)]*))?\)/i.exec(description)
  if (marked) {
    const before = description.slice(0, marked.index)
    const start = Math.max(
      before.lastIndexOf(':'),
      before.lastIndexOf(','),
      before.lastIndexOf(';'),
      before.lastIndexOf('('),
    ) + 1
    const item = before.slice(start).trim()
    const first = /^(?<value>`[^`]+`|"[^"]+"|'[^']+')|^(?<bare>[\w.-]+)/.exec(item)
    const bare = first?.groups.bare
    const isBareValue = Boolean(bare)
      && item.split(/\s+/).length <= 3
      && (
        /^(?:true|false|null|undefined)$/.test(bare)
        || /^\d+(?:\.\d+)?$/.test(bare)
        || (/^[a-z][a-z\d]{0,3}$/.test(bare) && !/^(?:the|a|an|of|or|and|to|in|on|at|is|it|as|by)$/.test(bare))
      )
    if (!first?.groups.value && !isBareValue)
      return { description }
    return {
      defaultValue: value(first.groups.value ?? bare),
      description: replaceAt(marked, marked.groups.rest
        ? `(${marked.groups.rest.trim()})`
        : ''),
    }
  }
  // `Defaults to 40dp.`, `defaults to nsh's `reduceMotion()``: the value; the sentence stays.
  const prose = /\bdefaults?\s+to\s+(?<value>`[^`]+`|"[^"]+"|'[^']+'|\S[^.,;)]*(?:\(\))?)/i.exec(description)
  return prose
    ? {
        defaultValue: value(prose.groups.value),
        description,
      }
    : { description }
}

/** One member row: a prop of a component, a member of a supporting type. */
function memberRow(prop) {
  const location = prop.valueDeclaration ?? prop.declarations?.[0]
  const type = typeOf(prop, location)
  const doc = documentation(prop)
  const lifted = doc.defaultValue
    ? doc
    : liftDefault(doc.description)
  const optional = (prop.flags & ts.SymbolFlags.Optional) !== 0
  // An optional member's `| undefined` is its optionality; the Required column says it.
  const printed = type
    ? typeText(type, location).replace(/\s*\|\s*undefined$/, '')
    : '?'
  const row = { name: prop.name, type: printed, required: !optional }
  if (lifted.defaultValue)
    row.defaultValue = lifted.defaultValue
  const description = [
    lifted.description,
    doc.deprecated ? '(deprecated)' : '',
  ].filter(Boolean).join(' ')
  if (description)
    row.description = description
  return row
}

/** Whether a source file is the library's own (`src/`), not a dependency's typings. */
function isLibraryFile(sourceFile) {
  return !relative(srcRoot, sourceFile.fileName).startsWith('..')
}

/** The interface an inherited member comes from, when it is declared outside the library. */
function externalBaseOf(prop) {
  const declaration = prop.declarations?.[0]
  const parent = declaration?.parent
  if (!declaration || isLibraryFile(declaration.getSourceFile()))
    return undefined
  return parent && (ts.isInterfaceDeclaration(parent) || ts.isTypeAliasDeclaration(parent))
    ? parent.name.text
    : undefined
}

/**
 * The members of an object type: own and inherited, then a string index
 * signature if any. Members the library does not declare (the nsh view props a
 * component's props extend) are left to `inherited`, which collects their types.
 */
function memberRows(type, location, inherited = new Set()) {
  const rows = []
  for (const prop of checker.getPropertiesOfType(type)) {
    const base = externalBaseOf(prop)
    if (base) {
      inherited.add(base)
      continue
    }
    rows.push(memberRow(prop))
  }
  const index = type.getStringIndexType()
  if (index) {
    rows.push({
      name: '[key: string]',
      type: typeText(index, location),
      required: false,
    })
  }
  return {
    rows,
    inherited: [...inherited],
  }
}

/** The signatures of a function or the overloads it is declared with. */
function signaturesOf(declaration) {
  const type = checker.getTypeAtLocation(declaration)
  const signatures = type.getCallSignatures()
  if (signatures.length > 0)
    return signatures
  // A `const` whose initializer is a function: the variable's type carries it.
  const variable = ts.isVariableDeclaration(declaration)
    ? declaration.initializer
    : undefined
  return variable
    ? checker.getTypeAtLocation(variable).getCallSignatures()
    : []
}

/** `name(params): ReturnType`, the parameter names the source declares. */
function signatureText(name, signature, location) {
  const text = checker.signatureToString(signature, location, TYPE_FLAGS).replace(/\s+/g, ' ')
  return text.length > TYPE_LENGTH_CAP
    ? `${name}${text.slice(0, TYPE_LENGTH_CAP - 1)}…`
    : `${name}${text}`
}

/**
 * What a value export is for the reference: a component (its first
 * parameter's members are the props table), a function (signatures only) or a
 * constant (its declared type).
 */
function describeValue(exported) {
  const declaration = exported.valueDeclaration
  const location = declaration
  const doc = documentation(exported.symbol)
  const item = { name: exported.name, kind: 'function', props: [] }
  if (doc.description)
    item.description = doc.description
  if (doc.deprecated)
    item.description = `${item.description ?? ''} (deprecated)`.trim()

  if (!isFunctionDeclarationOf(declaration)) {
    item.signature = `const ${exported.name}: ${typeText(checker.getTypeAtLocation(declaration), location)}`
    return item
  }

  const signatures = signaturesOf(declaration)
  if (signatures.length === 0) {
    item.signature = `function ${exported.name}`
    return item
  }

  // A component takes one props object; a helper's parameters are its signature.
  const first = signatures[0].getParameters()[0]
  const propsType = first
    ? objectTypeOf(typeOf(first, location))
    : undefined
  if (signatures.length === 1 && propsType && isPascalCase(exported.name)) {
    item.kind = 'component'
    item.propsType = typeText(propsType, location)
    const { rows, inherited } = memberRows(propsType, location)
    item.props = rows
    if (inherited.length > 0)
      item.inherited = inherited
    return item
  }
  item.signature = signatures
    .map(signature => signatureText(exported.name, signature, location))
    .join('\n')
  return item
}

function isPascalCase(name) {
  return /^[A-Z]/.test(name)
}

/** Whether a declaration is a function: a `function`, or a `const` bound to one. */
function isFunctionDeclarationOf(declaration) {
  return ts.isFunctionDeclaration(declaration)
    || (ts.isVariableDeclaration(declaration) && Boolean(declaration.initializer) && (
      ts.isArrowFunction(declaration.initializer) || ts.isFunctionExpression(declaration.initializer)
    ))
}

/** A type export: its members when it is an object type, its definition as written otherwise. */
function describeType(exported) {
  const declaration = exported.declaration
  const item = { name: exported.name, kind: 'type', props: [] }
  const doc = documentation(exported.symbol)
  if (doc.description)
    item.description = doc.description
  // A type-only symbol has no value type: its declared type is the declaration's.
  const type = checker.getTypeAtLocation(declaration)
  if (!type)
    return item
  if (isObject(type)) {
    item.propsType = exported.name
    const { rows, inherited } = memberRows(type, declaration)
    item.props = rows
    // The interface's own bases first, then the types its inherited members come from.
    const bases = [
      ...new Set([
        ...heritageOf(declaration),
        ...inherited,
      ]),
    ]
    if (bases.length > 0)
      item.inherited = bases
  }
  else {
    const written = typeNodeText(declaration)
    item.signature = `type ${exported.name} = ${written ?? typeText(type, declaration)}`
  }
  return item
}

/** The right-hand side of a type alias as its source writes it, on one line. */
function typeNodeText(declaration) {
  const node = ts.isTypeAliasDeclaration(declaration)
    ? declaration.type
    : undefined
  if (!node)
    return undefined
  const text = node.getText().replace(/\s+/g, ' ').trim()
  return text.length > TYPE_LENGTH_CAP
    ? `${text.slice(0, TYPE_LENGTH_CAP - 1)}…`
    : text
}

/** The types an interface extends, as their source names them. */
function heritageOf(declaration) {
  if (!ts.isInterfaceDeclaration(declaration))
    return []
  return (declaration.heritageClauses ?? [])
    .filter(clause => clause.token === ts.SyntaxKind.ExtendsKeyword)
    .flatMap(clause => clause.types.map(type => type.expression.getText()))
}

// ---------------------------------------------------------------------------
// Token trees.

/** The type helpers whose instantiation still describes the library's own tree (`Readonly<Record<…>>`). */
const UTILITY_TYPES = new Set([
  'Readonly',
  'Partial',
  'Required',
  'Record',
  'Pick',
  'Omit',
])

/**
 * Whether a node's type is one the library takes whole from a dependency
 * (`TextStyle`, `ElevationRow` of the host): a named type declared outside
 * `src/`, not a utility instantiation over the library's own members.
 */
function isExternalValueType(type) {
  const declaredAt = type.symbol?.declarations?.[0]
  const named = Boolean(declaredAt) && (
    ts.isInterfaceDeclaration(declaredAt) || ts.isTypeAliasDeclaration(declaredAt)
  )
  return named && !isLibraryFile(declaredAt.getSourceFile()) && !UTILITY_TYPES.has(declaredAt.name.text)
}

/** A token tree's nested shape: `true` for a leaf, an object of the members it overrides. */
function shapeOf(type, depth, seen, location) {
  if (depth >= TOKEN_KEY_DEPTH || !isObject(type) || seen.has(type.id))
    return true
  if (isExternalValueType(type))
    return true
  seen.add(type.id)
  const shape = {}
  for (const prop of checker.getPropertiesOfType(type)) {
    // A mapped type's member has no declaration of its own: read it at the constant.
    const member = typeOf(prop, prop.valueDeclaration ?? prop.declarations?.[0] ?? location)
    if (!member)
      continue
    shape[prop.name] = shapeOf(member, depth + 1, seen, location)
  }
  seen.delete(type.id)
  return Object.keys(shape).length === 0
    ? true
    : shape
}

/**
 * The key paths of a token tree, siblings with the same shape written as one
 * brace group (`{filled,tonal,outlined}.container.color`) so a five-variant
 * tree reads as one row per node.
 */
function tokenKeys(type, location) {
  const shape = shapeOf(type, 0, new Set(), location)
  const paths = []
  const walk = (node, prefix) => {
    if (paths.length >= TOKEN_KEY_CAP)
      return
    const groups = new Map()
    for (const [key, value] of Object.entries(node)) {
      const signature = JSON.stringify(value)
      if (!groups.has(signature))
        groups.set(signature, { keys: [], value })
      groups.get(signature).keys.push(key)
    }
    for (const { keys, value } of groups.values()) {
      const label = keys.length > 1
        ? `{${keys.join(',')}}`
        : keys[0]
      const path = prefix
        ? `${prefix}.${label}`
        : label
      paths.push(path)
      if (value !== true)
        walk(value, path)
    }
  }
  if (shape !== true)
    walk(shape, '')
  return paths
}

/**
 * The type a token constant is a tree of. A `ComponentDefaults<X>` annotation
 * (directly or through an alias such as `SysDefinition`) names the contract
 * `X`, whose members are the overrides: the annotation's own type is a union
 * with a function per member and lists none. A `Readonly<Record<K, V>>` names
 * its record. Otherwise the constant's type is the tree itself.
 */
function tokenTreeType(exported) {
  const declaration = exported.valueDeclaration
  const typeNode = ts.isVariableDeclaration(declaration)
    ? declaration.type
    : undefined
  if (typeNode && ts.isTypeReferenceNode(typeNode) && typeNode.typeArguments?.length === 1) {
    const argument = checker.getTypeFromTypeNode(typeNode.typeArguments[0])
    if (isObject(argument))
      return argument
  }
  const type = checker.getTypeAtLocation(declaration)
  if (!type)
    return undefined
  const candidates = type.flags & ts.TypeFlags.Union
    ? type.types
    : [type]
  for (const candidate of candidates) {
    const argument = candidate.aliasTypeArguments?.[0]
    if (candidate.aliasSymbol?.name === 'ComponentDefaults' && argument && isObject(argument))
      return argument
  }
  return candidates.find(isObject)
}

function describeToken(exported) {
  const doc = documentation(exported.symbol)
  const type = tokenTreeType(exported)
  const item = {
    name: exported.name,
    keys: type
      ? tokenKeys(type, exported.valueDeclaration ?? exported.declaration)
      : [],
  }
  if (doc.description)
    item.description = doc.description
  return item
}

// ---------------------------------------------------------------------------
// The API reference.

/** What an export is for the reference: a type, else a component, a function or a constant. */
function describe(exported) {
  return exported.isValue
    ? describeValue(exported)
    : describeType(exported)
}

/** The reference of one page from its map entry: components, types, functions and token trees, in that order. */
function apiEntry(pageId, mapped) {
  const components = []
  const tokens = []
  const imports = []
  const typeImports = []
  /** Lists the mapped names; a token is a tree, everything else a table or a signature. */
  const listed = (names, asToken = false) => {
    for (const name of names ?? []) {
      const exported = exportsByName.get(name)
      if (!exported) {
        problems.push(`${pageId}: "${name}" is not exported by src/index.ts`)
        continue
      }
      if (asToken) {
        if (!exported.isValue) {
          problems.push(`${pageId}: token tree "${name}" is a type, not a value`)
          continue
        }
        const tree = describeToken(exported)
        if (tree.keys.length > 0) {
          tokens.push(tree)
        }
        else {
          // A `*_TOKENS` constant that is not a tree (a scale, a table) is listed as a value.
          components.push(describeValue(exported))
        }
        imports.push(name)
        continue
      }
      const item = describe(exported)
      components.push(item)
      // A type goes to the type import; a component's props type goes there too.
      ;(item.kind === 'type'
        ? typeImports
        : imports).push(name)
      if (item.propsType && !typeImports.includes(item.propsType))
        typeImports.push(item.propsType)
    }
  }
  listed(mapped.components)
  listed(mapped.functions)
  listed(mapped.tokens, true)
  // A props type a listed component already tabulates is imported, not tabulated twice.
  const tabulated = new Set(components.flatMap(item => item.propsType
    ? [item.propsType]
    : []))
  listed((mapped.types ?? []).filter(name => !tabulated.has(name)))
  return {
    imports,
    typeImports,
    components,
    tokens,
  }
}

// ---------------------------------------------------------------------------
// Markdown.

/** Strips inline markdown: code spans, emphasis, links. */
function plainText(text) {
  return text
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/_{2,}([^_]+)_{2,}/g, '$1')
    .replace(/\s+#+\s*$/, '')
    .trim()
}

/**
 * The slug VitePress gives a heading (`@mdit-vue/shared`'s `slugify`), so a
 * search hit can link to the heading it matched.
 */
function slugify(text) {
  const rControl = /\p{Cc}/gu
  const rSpecial = /[\s~`!@#$%^&*()\-_+=[\]{}|\\;:"'“”‘’<>,.?/]+/g
  const rCombining = /[\u0300-\u036F]/g
  return text
    .normalize('NFKD')
    .replace(rCombining, '')
    .replace(rControl, '')
    .replace(rSpecial, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/^(\d)/, '_$1')
    .toLowerCase()
}

/** The `##` and `###` headings of a markdown page, outside code fences. */
function headingsOf(markdown) {
  const headings = []
  let fence = null
  for (const line of markdown.split('\n')) {
    const mark = /^\s*(`{3,}|~{3,})/.exec(line)
    if (mark) {
      fence = fence === null
        ? mark[1][0]
        : (mark[1][0] === fence
            ? null
            : fence)
      continue
    }
    if (fence !== null)
      continue
    const match = /^(#{2,3})\s+(\S.*)$/.exec(line)
    if (match) {
      const raw = match[2].trim()
      const custom = /\s*\{#([\w-]+)\}\s*$/.exec(raw)
      const text = plainText(custom
        ? raw.slice(0, custom.index)
        : raw)
      headings.push({
        level: match[1].length,
        text,
        anchor: custom
          ? custom[1]
          : slugify(text),
      })
    }
  }
  return headings
}

/** A page's frontmatter as a flat `key: value` record (quoted or bare scalars). */
function frontmatterOf(markdown) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(markdown)
  const out = {}
  if (!match)
    return out
  for (const line of match[1].split('\n')) {
    const pair = /^([A-Z_][\w-]*):\s*(\S.*)$/i.exec(line)
    if (!pair)
      continue
    out[pair[1]] = pair[2].trim().replace(/^['"]|['"]$/g, '')
  }
  return out
}

// ---------------------------------------------------------------------------
// The search index.

/**
 * The pages a declaration file is documented by: the longest family key that
 * prefixes its path (`foundation/token/keys` beats `foundation/token`).
 */
function pagesOfFamily(family) {
  let best
  let pages
  for (const [key, candidates] of Object.entries(FAMILIES)) {
    if (family !== key && !family.startsWith(`${key}/`))
      continue
    if (!best || key.length > best.length) {
      best = key
      pages = candidates
    }
  }
  return pages
}

/** Every public export attributed to a page through its source families, in the barrel's export order. */
function familySymbols(pageIds) {
  const names = []
  for (const exported of exportsByName.values()) {
    const pages = pagesOfFamily(exported.family)
    if (pages?.some(page => pageIds.includes(page)))
      names.push(exported.name)
  }
  return names
}

/**
 * What a page's symbols are: the ones the map lists, which the page documents,
 * and the rest of what its source families export, which the page merely
 * mentions (a low-level helper still finds its page, ranked below the pages
 * that document a match).
 */
function symbolsOf(pageId) {
  const mapped = CATALOG_API[pageId] ?? {}
  const symbols = [
    ...(mapped.components ?? []),
    ...(mapped.types ?? []),
    ...(mapped.functions ?? []),
    ...(mapped.tokens ?? []),
  ]
  const mentions = familySymbols([pageId]).filter(name => !symbols.includes(name))
  return { symbols, mentions }
}

// ---------------------------------------------------------------------------
// The documents, the self-check and the report.

/** Reads the registry, builds both documents, writes them and reports. */
function main() {
  const registry = loadTsModule(join(root, 'playgrounds/registry/index.ts'))
  const { ALL_ENTRIES, SECTIONS } = registry
  const sectionTitles = new Map(SECTIONS.map(section => [section.id, section.title]))
  const api = { entries: {} }
  for (const [pageId, mapped] of Object.entries(CATALOG_API)) {
    const entry = apiEntry(pageId, mapped)
    if (entry.components.length > 0 || entry.tokens.length > 0 || entry.imports.length > 0)
      api.entries[pageId] = entry
  }

  // Every exported component and `*_TOKENS` constant is listed on some page.
  const listedComponents = new Set()
  const listedTokens = new Set()
  for (const mapped of Object.values(CATALOG_API)) {
    for (const name of mapped.components ?? [])
      listedComponents.add(name)
    for (const name of mapped.tokens ?? [])
      listedTokens.add(name)
  }
  const mappedNames = new Set(Object.values(CATALOG_API).flatMap(mapped => [
    ...(mapped.components ?? []),
    ...(mapped.types ?? []),
    ...(mapped.functions ?? []),
    ...(mapped.tokens ?? []),
  ]))
  for (const exported of exportsByName.values()) {
    const pages = pagesOfFamily(exported.family)
    if (!pages && !mappedNames.has(exported.name))
      warnings.push(`${exported.name} (${exported.family}) is documented by no page`)
    if (exported.isValue && isPascalCase(exported.name) && !listedComponents.has(exported.name)) {
      const declaration = exported.valueDeclaration
      if (declaration && isFunctionDeclarationOf(declaration))
        problems.push(`component ${exported.name} (${exported.family}) is listed by no page's "components"`)
    }
    if (exported.isValue && exported.name.endsWith('_TOKENS') && !listedTokens.has(exported.name))
      problems.push(`token tree ${exported.name} (${exported.family}) is listed by no page's "tokens"`)
  }

  // Guide pages: a missing page is not an error (the docs may be written yet),
  // but a mapped guide page whose file is absent is reported.
  const guideItems = []
  for (const link of GUIDE_PAGES) {
    const file = join(root, 'docs', `${link.replace(/^\/|\/$/g, '')}${link.endsWith('/')
      ? '/index'
      : ''}.md`)
    if (!existsSync(file)) {
      warnings.push(`guide page ${link} has no markdown at ${relative(root, file)}`)
      continue
    }
    const markdown = readFileSync(file, 'utf8')
    const frontmatter = frontmatterOf(markdown)
    const { symbols, mentions } = symbolsOf(link)
    guideItems.push({
      id: link,
      title: frontmatter.title || (link === '/guide/'
        ? 'Guide'
        : plainText(link.split('/').filter(Boolean).pop() ?? link)),
      section: 'Guide',
      group: '',
      description: frontmatter.description || '',
      symbols,
      ...(mentions.length > 0
        ? { mentions }
        : {}),
      headings: headingsOf(markdown),
      link,
    })
  }

  const catalogItems = ALL_ENTRIES.map((entry) => {
    const { symbols, mentions } = symbolsOf(entry.id)
    const page = join(root, 'playgrounds', entry.id, 'page.md')
    return {
      id: entry.id,
      title: entry.title,
      section: sectionTitles.get(entry.section) ?? entry.section,
      group: entry.group,
      description: entry.description,
      symbols,
      ...(mentions.length > 0
        ? { mentions }
        : {}),
      headings: existsSync(page)
        ? headingsOf(readFileSync(page, 'utf8'))
        : [],
      link: `/${entry.section}/${entry.id}`,
    }
  })

  const sectionItems = SECTIONS.map((section) => {
    const groups = registry.groupsOf(section.id).map(group => group.title)
    return {
      id: `/${section.id}/`,
      title: section.title,
      section: section.title,
      group: '',
      description: `The ${section.title.toLowerCase()} of the catalog: ${groups.join(', ')}.`,
      symbols: [],
      headings: [],
      link: `/${section.id}/`,
    }
  })

  // The catalog leads, then the guide, then the section indexes: an exact tie
  // (a symbol two pages both document) lists the catalog page first.
  const searchIndex = [
    ...catalogItems,
    ...guideItems,
    ...sectionItems,
  ]

  // ---------------------------------------------------------------------------
  // Report and write.

  const count = (items, key) => items.reduce((sum, item) => sum + (item[key]?.length ?? 0), 0)
  const allComponents = Object.values(api.entries).flatMap(entry => entry.components)
  const allTokens = Object.values(api.entries).flatMap(entry => entry.tokens)
  const propCount = allComponents.reduce((sum, item) => sum + item.props.length, 0)
  const keyCount = allTokens.reduce((sum, token) => sum + token.keys.length, 0)

  const apiJson = `${JSON.stringify(api)}\n`
  const searchJson = `${JSON.stringify(searchIndex)}\n`

  mkdirSync(generated, { recursive: true })
  writeFileSync(join(generated, 'api.json'), apiJson)
  writeFileSync(join(generated, 'search-index.json'), searchJson)

  for (const warning of warnings)
    process.stdout.write(`api-gen: warning: ${warning}\n`)
  for (const problem of problems)
    process.stderr.write(`api-gen: ${problem}\n`)

  process.stdout.write(`${[
    `api: ${Object.keys(api.entries).length} pages, ${allComponents.length} components/types/functions, ${propCount} props, ${allTokens.length} token trees (${keyCount} key paths) → api.json ${(Number(apiJson.length) / 1024).toFixed(1)} KB`,
    `search: ${searchIndex.length} pages (${guideItems.length} guide, ${catalogItems.length} catalog, ${sectionItems.length} section), ${count(searchIndex, 'symbols')} symbols (+${count(searchIndex, 'mentions')} mentioned), ${count(searchIndex, 'headings')} headings → search-index.json ${(Number(searchJson.length) / 1024).toFixed(1)} KB`,
    `${exportsByName.size} exports checked; ${warnings.length} warnings, ${problems.length} problems`,
  ].join('\n')}\n`)

  if (problems.length > 0)
    process.exitCode = 1
}

main()
