/**
 * The root `nsh.json` is the module's contract: `nsh-material`, the nsh
 * version requirement it builds against, and the one public entry. Also checks that root
 * `package.json` stays tooling-only and app manifests carry their identity.
 * Run by `pnpm -C tools/manifest check` (part of `pnpm typecheck`).
 */

import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const NAME = 'nsh-material'
const NSH_RANGE = '>=0.11.0'
const EXPORTS = { 'nsh-material': 'src/index.ts' }
const APP_KEYS = new Set([
  'name',
  'id',
  'version',
  'build',
  'entry',
  'capabilities',
  'dependencies',
  'assets',
])
const MODULE_KEYS = new Set([
  'name',
  'version',
  'nsh',
  'exports',
])
const SKIPPED = new Set([
  '.agents',
  '.git',
  '.nsh',
  'artifacts',
  'node_modules',
  'target',
])

function sameExports(exports) {
  const keys = Object.keys(exports ?? {})
  return keys.length === 1 && keys[0] === NAME && exports[NAME] === EXPORTS[NAME]
}

/** What is wrong with the module manifest, as one line per problem. */
export function manifestProblems(manifest) {
  const problems = []
  if (manifest.name !== NAME)
    problems.push(`nsh.json names the module \`${NAME}\`: it says \`${manifest.name}\`.`)
  const range = manifest.nsh
  if (typeof range !== 'string' || range !== NSH_RANGE)
    problems.push(`nsh.json requires \`nsh ${NSH_RANGE}\`: it says \`${range}\`.`)
  if (!sameExports(manifest.exports))
    problems.push(`nsh.json exports exactly \`${JSON.stringify(EXPORTS)}\`: it says \`${JSON.stringify(manifest.exports)}\`.`)
  return problems
}

/** What is wrong with the root `package.json`: it is repo tooling, never the library. */
export function packageProblems(pkg) {
  const problems = []
  if (pkg.private !== true)
    problems.push('package.json is `private: true`: the module has no npm publish step, a release is a git tag.')
  if (pkg.dependencies !== undefined)
    problems.push('package.json carries no `dependencies`: the library has none, and `nsh` resolves through the toolchain.')
  return problems
}

/**
 * What is wrong with an app manifest: `nsh.json` beside an entry carries its
 * identity and nothing a nsh version would not read. The root manifest is the
 * module's, and is checked by `manifestProblems`.
 */
export function appManifestProblems(manifest) {
  const problems = []
  const allowed = manifest.id === undefined
    ? MODULE_KEYS
    : APP_KEYS
  for (const key of Object.keys(manifest)) {
    if (!allowed.has(key))
      problems.push(`an app manifest carries only ${[...APP_KEYS].join(', ')}: it carries \`${key}\`.`)
  }
  for (const key of ['name', 'id', 'version', 'build']) {
    if (manifest[key] === undefined)
      problems.push(`an app manifest names its identity: \`${key}\` is missing.`)
  }
  return problems
}

function walk(dir, out) {
  if (!fs.existsSync(dir))
    return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIPPED.has(entry.name))
      continue
    const file = path.join(dir, entry.name)
    if (entry.isDirectory())
      walk(file, out)
    else
      out.push(file)
  }
  return out
}

/** Every manifest the repo carries, as `[file, problems]`. */
export function repoProblems(root) {
  const files = walk(root, [])
  const found = []
  const add = (file, problems) => {
    if (problems.length > 0)
      found.push([file, problems])
  }
  add(path.join(root, 'nsh.json'), manifestProblems(JSON.parse(fs.readFileSync(path.join(root, 'nsh.json'), 'utf8'))))
  add(path.join(root, 'package.json'), packageProblems(JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))))
  for (const file of files) {
    if (path.basename(file) === 'nsh.json' && file !== path.join(root, 'nsh.json'))
      add(file, appManifestProblems(JSON.parse(fs.readFileSync(file, 'utf8'))))
  }
  return found
}

function main(root) {
  const problems = repoProblems(root)
  for (const [file, lines] of problems) {
    for (const line of lines)
      console.error(`${file}: ${line}`)
  }
  return problems.length === 0
    ? 0
    : 1
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  process.exitCode = main(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'))
