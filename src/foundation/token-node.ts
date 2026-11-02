/**
 * Token nodes — the ONE value-access model every `md.*` layer speaks.
 *
 * ## The model
 *
 * A token is a PATH, not a pre-built tree of leaves:
 *
 * ```ts
 * md.title                 // a node; nothing is read
 * md.title.fontWeight      // a node; nothing is read
 * md.title.fontWeight()    // the value of that path
 * md.title()               // the aggregated object at that path
 * ```
 *
 * Property access only EXTENDS the path; calling the node resolves the value
 * in the scope the node was built for. That is what removes the schema from
 * the runtime: there is no "is this object a group or an object-valued leaf?"
 * question, because an object is BOTH — `md.title.fontWeight()` reads one
 * field and `md.title()` aggregates the object, and the two always agree.
 *
 * Nothing about the shape of a definition is analyzed up front: a node is
 * created on demand, cached by path, and its children are created when they
 * are first reached. TypeScript owns path validity and value types (a node's
 * type maps an object value to a node per field, so a wrong field is a
 * compile error); the runtime only addresses paths.
 *
 * ## Resolution
 *
 * One read of `path`:
 * - walk the scope chain (./theme-scope), NEAREST first, collecting every
 *   assignment of that exact final path (a resetting scope stops the walk);
 * - a scalar/array/`null` assignment wins outright — and so does a native
 *   `AnimatedNode`, which is a LEAF even though it is an object (the token
 *   layer hands the node back by identity; nsh, not this resolver, runs it);
 * - otherwise the value is an OBJECT: its keys are the union of the default's
 *   keys, the reference/derivation's own keys and every assignment's keys at
 *   that path or below it — each field resolved by the same rule. Overrides
 *   therefore merge field by field (absent fields keep inheriting), while
 *   arrays are replaced whole;
 * - a default may be a literal, a reference (a function returning a NODE) or a
 *   derivation (`derive(...)`), and a sub-path under a reference/derivation
 *   reads through the resolved parent (so `md.title.fontWeight()` works for an
 *   object-valued reference too);
 * - no scope assigns it and no default exists: a COMPONENT namespace reads
 *   `undefined` (an omitted optional token is absent, and TypeScript owns path
 *   validity), while the closed `sys`/`ref` namespaces still throw — there a
 *   typo is the only way to reach an undeclared path.
 *
 * ## Identity and metadata
 *
 * Nodes are cached per (definition/namespace, scope, path): `md.title ===
 * md.title`. Metadata lives under a SYMBOL, never under a string key, so a
 * contract field named `path`, `name`, `length` or `call` is a token like any
 * other — the node exposes no function properties to shadow it.
 */

import type { Accessor } from 'nsh'
import type { ThemeScopeNode } from './theme-scope'

import { AnimatedNode } from 'nsh'
import { pathValue } from './theme-scope'

/**
 * A token: call it for the value at its path; keep it (do not call it) to
 * pass a live reference to a sub-tree. For an object value the node also maps
 * every field to a node, so `node.field()` reads one field and `node()` reads
 * the whole effective object.
 *
 * Arrays are ONE value: an override replaces the whole array (never merged by
 * index), but the indexes a tuple declares — and every index of a plain array —
 * are readable as nodes. Array METHODS are not token paths, so none of
 * `push`/`map`/`length` is exposed here (a tuple's out-of-range index is a type
 * error the same way).
 */
export type TokenNode<T> = Accessor<T> & ArrayChildren<T> & ObjectChildren<T>

/**
 * An optional value (`X | undefined`) keeps X's children; the node's CALL
 * still returns `X | undefined`. `[T] extends [...]` keeps the check from
 * distributing over the union, which would collapse it to `unknown`.
 */
type NonMaybe<T> = [T] extends [null | undefined] ? never : Exclude<T, null | undefined>

/**
 * `undefined` when the PARENT may be absent, `never` when it cannot be: a
 * missing parent means its fields read as absent too, so the child's value type
 * must carry `undefined` as well (spec: absence propagates down the path).
 */
type Uncertain<T> = [T] extends [NonMaybe<T>] ? never : undefined

/**
 * Fields are REQUIRED node members (a node is the handle, not the value), and
 * each child's VALUE carries the parent's possible absence.
 */
type ObjectChildren<T> = [NonMaybe<T>] extends [never]
  ? unknown
  : NonMaybe<T> extends readonly unknown[]
    ? unknown
    // A native animation node is a LEAF: its fields are nsh's graph, not
    // token paths, so none of them is addressable or overridable here.
    : [NonMaybe<T>] extends [AnimatedNode]
        ? unknown
        : [NonMaybe<T>] extends [object]
            ? { readonly [K in keyof NonMaybe<T>]-?: TokenNode<NonMaybe<T>[K] | Uncertain<T>> }
            : unknown

type ArrayChildren<T> = [NonMaybe<T>] extends [never]
  ? unknown
  : NonMaybe<T> extends readonly unknown[]
    ? number extends NonMaybe<T>['length']
      ? { readonly [index: number]: TokenNode<NonMaybe<T>[number] | Uncertain<T>> }
      : {
          readonly [K in Extract<keyof NonMaybe<T>, `${number}`>]-?: TokenNode<
            NonMaybe<T>[K] | Uncertain<T>
          >;
        }
    : unknown

/** A node's metadata (never a contract key — see the module header). */
export const TOKEN_META: unique symbol = Symbol('md.token')

export interface TokenMeta {
  /** The final long path (`comp.card.filled.container`). */
  readonly path: string
  /** The path segments, in order. */
  readonly segments: readonly string[]
}

/** The final long path of a node (`"comp.card.filled.container"`). */
export function tokenPath(node: TokenNode<unknown>): string {
  return (node as unknown as { [TOKEN_META]: TokenMeta })[TOKEN_META].path
}

/**
 * A token's default at one path. A definition's own data decides which form
 * applies; the resolver only asks.
 */
export type TokenDefaultNode
  /** A literal value (an object literal is ALSO a group — both readings work). */
  = | { readonly kind: 'value', readonly value: unknown }
  /**
   * A namespace whose children are known but whose value is not materialized
   * (the system layers: `md.sys.color.*`).
   */
    | { readonly kind: 'group', readonly keys: readonly string[] }
  /** `derive((md) => …)` — a computed value, evaluated in the reading scope. */
    | { readonly kind: 'derive', readonly run: () => unknown }
  /** A reference: a function returning the NODE to read in this scope. */
    | { readonly kind: 'reference', readonly node: () => TokenNode<unknown> }

/**
 * A namespace's defaults at a path (see ./material-theme and
 * ./component-tokens for the two implementations).
 */
export interface TokenDefaults {
  /** The default at `path`, or undefined when the path is not a token. */
  at: (path: readonly string[]) => TokenDefaultNode | undefined
}

/** One token namespace bound to one scope. */
export interface TokenNamespace {
  /** The namespace's own prefix (`sys`, `ref`, `comp.card`). */
  readonly segments: readonly string[]
  /** The scope this namespace resolves in (null = above every provider). */
  readonly scope: ThemeScopeNode | null
  readonly defaults: TokenDefaults
  /**
   * Whether a path with NO default reads `undefined` instead of throwing.
   * Component-token namespaces opt in: a definition is an open contract whose
   * optional tokens may be omitted, and its path validity is a COMPILE-TIME
   * concern, so an undeclared path there is simply absent. The closed system
   * namespaces (`sys`, `ref`) leave it off so a typo stays loud.
   */
  readonly unknownIsAbsent?: boolean
  /**
   * What ONE scope itself provides for `path` (undefined = it says nothing and
   * the walk continues). The default reads the scope's overrides; the system
   * namespaces also answer from their color SCHEME, because a scheme is a bulk
   * assignment at that scope — which is why a nearer `scheme` beats a farther
   * per-token override.
   */
  scopeValue?: (scope: ThemeScopeNode, path: readonly string[]) => unknown
}

/** A scope's own answer, or undefined (an override, or a namespace hook). */
function scopeValueAt(ns: TokenNamespace, scope: ThemeScopeNode, path: readonly string[]): unknown {
  if (ns.scopeValue !== undefined)
    return ns.scopeValue(scope, path)
  return pathValue(scope.overrides(), [
    ...ns.segments,
    ...path,
  ])
}

/**
 * One scope's answer for `path`: the DEEPEST path prefix it assigns, indexed
 * down to `path`. An object assignment is a partial subtree, so
 * `{ title: { fontWeight: 700 } }` answers `title.fontWeight` too — that is
 * what makes "override one field of an object" and "override a leaf" the same
 * rule. An ancestor SCALAR (or array) assignment means the deeper path does
 * not exist in that scope.
 */
function scopeAnswer(ns: TokenNamespace, scope: ThemeScopeNode, path: readonly string[]): Answer | undefined {
  for (let depth = path.length; depth >= 0; depth -= 1) {
    const value = scopeValueAt(ns, scope, path.slice(0, depth))
    if (value === undefined)
      continue
    if (depth === path.length)
      return { value }

    // Below an assignment, only a RECORD can still be partially answered.
    // A `null`, a scalar, an array or a native AnimatedNode REPLACES the
    // subtree, so everything under it is absent: `title = null` must make
    // `title.weight()` read `undefined`, never fall back to the default's 500.
    let cursor: unknown = value
    let blocked = false
    let missing = false
    for (const segment of path.slice(depth)) {
      if (Array.isArray(cursor)) {
        // An array is one value: an index it does not have is ABSENT, not
        // inheritable (the default's element must not resurface).
        const index = Number(segment)
        if (index >= cursor.length || cursor[index] === undefined) {
          blocked = true
          break
        }
        cursor = cursor[index]
        continue
      }
      if (!isRecord(cursor)) {
        blocked = true
        break
      }
      // A record assignment is a partial subtree: an absent (or explicitly
      // `undefined`) field keeps inheriting, so this scope says nothing.
      if (!(segment in cursor) || cursor[segment] === undefined) {
        missing = true
        break
      }
      cursor = cursor[segment]
    }
    if (!missing) {
      return {
        value: blocked ? undefined : cursor,
      }
    }
  }
  return undefined
}

/** Every scope's answer for `path`, nearest first (stops at a reset). */
function assignedValues(ns: TokenNamespace, path: readonly string[]): Answer[] {
  const values: Answer[] = []
  for (let scope = ns.scope; scope !== null; scope = scope.parent) {
    const answer = scopeAnswer(ns, scope, path)
    if (answer !== undefined)
      values.push(answer)
    if (scope.reset())
      break
  }
  return values
}

/**
 * An nsh native animation node. It is an OBJECT at the value level, but a
 * token LEAF: the graph belongs to nsh, so the token layer must never walk it,
 * aggregate its fields, or take it apart while resolving. `instanceof` is the
 * class the runtime exports (the `__av` field the prop decoder reads is its
 * encoding, not a JS property the token layer should sniff for), so this is
 * the real native identity, not a structural guess.
 */
function isAnimated(value: unknown): value is AnimatedNode {
  return value instanceof AnimatedNode
}

/**
 * A plain object (not an array, not `null`, not a native animation node) —
 * the only aggregatable value. An AnimatedNode is a scalar leaf whose identity
 * is returned as-is.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && !isAnimated(value)
}

/**
 * Indexes a record OR an array by one path segment (arrays are values, but a
 * declared index is still a readable node).
 */
function indexInto(value: unknown, key: string): unknown {
  if (isRecord(value))
    return value[key]
  if (Array.isArray(value))
    return value[Number(key)]
  return undefined
}

/**
 * A parent value handed down while aggregating an object (so a field read
 * never re-enters its own parent).
 */
interface Base {
  readonly value: unknown
}

/**
 * One scope's answer. The value may legitimately be `undefined` (a replaced
 * array no longer has that index), which is why "no answer" is the absence of
 * the wrapper rather than an `undefined` value.
 */
interface Answer {
  readonly value: unknown
}

/** The resolution at `path` (see the module header). */
function resolve(
  ns: TokenNamespace,
  path: readonly string[],
  base: Base | undefined,
): unknown {
  const assigned = assignedValues(ns, path)

  // 1. A scalar assignment wins outright. A record assignment is merged below.
  const nearest: unknown = assigned.length > 0
    ? assigned[0].value
    : undefined
  if (assigned.length > 0 && !isRecord(nearest))
    return nearest

  const def = ns.defaults.at(path)

  // 2. The base value: the default, or the parent's field while aggregating.
  let baseValue: unknown
  if (def === undefined) {
    baseValue = base?.value
  }
  else if (def.kind === 'value') {
    baseValue = def.value
  }
  else if (def.kind === 'group') {
    baseValue = undefined
  }
  else if (def.kind === 'derive') {
    baseValue = def.run()
  }
  else {
    baseValue = def.node()()
  }

  // 3. An object: aggregate the union of its keys, field by field.
  const keys: string[] = []
  const seen = new Set<string>()
  const add = (key: string) => {
    if (seen.has(key))
      return
    seen.add(key)
    keys.push(key)
  }
  if (def?.kind === 'group') {
    for (const key of def.keys) add(key)
  }
  if (isRecord(baseValue)) {
    for (const key of Object.keys(baseValue)) add(key)
  }
  for (const answer of assigned) {
    if (isRecord(answer.value)) {
      for (const key of Object.keys(answer.value)) add(key)
    }
  }

  if (keys.length > 0) {
    const out: Record<string, unknown> = {}
    const parent = isRecord(baseValue)
      ? baseValue
      : undefined
    for (const key of keys) {
      out[key] = resolve(ns, [...path, key], {
        value: parent === undefined
          ? undefined
          : parent[key],
      })
    }
    return out
  }

  // 4. A scalar default (or an empty record assignment over it).
  if (baseValue !== undefined || def !== undefined)
    return baseValue

  // 5. A field of an object produced by a reference/derivation/default VALUE:
  //    read through the resolved parent (this is what makes `md.title.field()`
  //    work when `title` is one object-valued leaf rather than a group). Only a
  //    leaf default may be indexed this way.
  if (base !== undefined)
    return undefined
  if (path.length > 0) {
    const key = path[path.length - 1]
    const parentDef = ns.defaults.at(path.slice(0, -1))
    if (parentDef !== undefined && parentDef.kind !== 'group') {
      const parent = resolve(ns, path.slice(0, -1), undefined)
      return indexInto(parent, key)
    }
  }

  // 6. No default anywhere. A component definition is an open, contract-first
  //    namespace: an omitted optional token (or a path only TypeScript could
  //    reject) is ABSENT, not illegal. The closed system namespaces keep the
  //    throw so a typo cannot read `undefined` silently.
  if (ns.unknownIsAbsent === true)
    return undefined
  throw new Error(`${[
    ...ns.segments,
    ...path,
  ].join('.')} is not a token`)
}

/**
 * The node at one path of a namespace (its root when `path` is `[]`). Nodes
 * are cached under the (namespace, path) tree they were reached through, so
 * repeated access is identity-stable for as long as that tree lives.
 */
export function tokenNodeAt(ns: TokenNamespace, path: readonly string[] = []): TokenNode<unknown> {
  return nodeAt(ns, path, new Map())
}

function nodeAt(
  ns: TokenNamespace,
  path: readonly string[],
  cache: Map<string, TokenNode<unknown>>,
): TokenNode<unknown> {
  const meta: TokenMeta = {
    path: [
      ...ns.segments,
      ...path,
    ].join('.'),
    segments: [
      ...ns.segments,
      ...path,
    ],
  }
  const read = () => resolve(ns, path, undefined)
  // The callable target exists for the `apply` trap; its OWN string properties
  // are never exposed (a contract field must not be shadowed by `name`/
  // `length`/`call`), which is why `get` builds a child for every string key.
  const target = function token(): unknown {
    return read()
  }
  const child = (key: string): TokenNode<unknown> => {
    // Keyed by the FULL path: one cache is shared by the whole tree, so a
    // bare segment would alias `filled.container` into `tonal.container`.
    const id = [...path, key].join('.')
    let existing = cache.get(id)
    if (existing === undefined) {
      existing = nodeAt(ns, [...path, key], cache)
      cache.set(id, existing)
    }
    return existing
  }
  return new Proxy(target, {
    apply: () => read(),
    get(t, key, receiver) {
      if (key === TOKEN_META)
        return meta
      if (typeof key !== 'string')
        return Reflect.get(t, key, receiver)
      return child(key)
    },
  }) as unknown as TokenNode<unknown>
}
