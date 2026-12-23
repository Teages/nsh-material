/**
 * Resolves the `nsh` CLI version from the root `nsh.json` (`manifest.nsh`)
 * instead of hardcoding `NSH_VERSION` in CI or Cloudflare Workers Builds.
 * Tags come from `git ls-remote`, which has no GitHub REST API rate limit.
 *
 * Range matching follows Rust's `semver::VersionReq` for stable versions:
 * bare comparators are caret, `^0.x` allows patch releases up to the next
 * minor, `~` allows patches up to the next minor, and partial `X` / `X.Y`
 * comparators compare on the specified prefix (`=1.2` matches 1.2.x,
 * `>1.2` requires minor > 2).
 */

import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const NSH_REPO = 'https://github.com/longbridge/nsh.git'
const INSTALL_COMMAND = 'curl -fsSL https://nsh.dev/install.sh | sh'

function versionParts(version) {
  if (typeof version === 'string') {
    const parsed = parseVersion(version)
    if (parsed === null)
      throw new Error(`Invalid version: ${JSON.stringify(version)}`)
    return parsed
  }
  if (
    version !== null
    && typeof version === 'object'
    && Number.isInteger(version.major)
    && Number.isInteger(version.minor)
    && Number.isInteger(version.patch)
  ) {
    return version
  }
  throw new Error(`Invalid version: ${JSON.stringify(version)}`)
}

/** Parse a strict stable semver string (`v?X.Y.Z`), or return null. */
export function parseVersion(text) {
  if (typeof text !== 'string')
    return null
  const match = /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(text)
  if (match === null)
    return null
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
  }
}

/** Ascending semver comparison: -1, 0, or 1. */
export function compareVersion(a, b) {
  const left = versionParts(a)
  const right = versionParts(b)
  if (left.major !== right.major) {
    return left.major < right.major
      ? -1
      : 1
  }
  if (left.minor !== right.minor) {
    return left.minor < right.minor
      ? -1
      : 1
  }
  if (left.patch !== right.patch) {
    return left.patch < right.patch
      ? -1
      : 1
  }
  return 0
}

function parseComparator(text, range) {
  if (text === '')
    throw new Error(`Invalid version range ${JSON.stringify(range)}: empty comparator.`)
  const match = /^(>=|<=|[><=^~])?\s*(\d[\d.]*)$/.exec(text)
  if (match === null) {
    if (/^(?:>=|<=|[><=^~])?\s*$/.test(text))
      throw new Error(`Invalid version range ${JSON.stringify(range)}: comparator ${JSON.stringify(text)} has no version.`)
    throw new Error(`Invalid version range ${JSON.stringify(range)}: unparseable comparator ${JSON.stringify(text)}.`)
  }
  const rawOp = match[1] ?? ''
  const rawVersion = match[2]
  if (!/^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*))?(?:\.(?:0|[1-9]\d*))?$/.test(rawVersion))
    throw new Error(`Invalid version range ${JSON.stringify(range)}: unparseable comparator ${JSON.stringify(text)}.`)
  const parts = rawVersion.split('.').map(Number)
  return {
    // A bare comparator is caret in Rust's semver crate.
    op: rawOp === ''
      ? '^'
      : rawOp,
    major: parts[0],
    minor: parts.length > 1
      ? parts[1]
      : null,
    patch: parts.length > 2
      ? parts[2]
      : null,
  }
}

function compileRange(range) {
  if (typeof range !== 'string' || range.trim() === '')
    throw new Error(`Invalid version range ${JSON.stringify(range)}: range is empty.`)
  const comparators = range.split(',').map(part => parseComparator(part.trim(), range))
  return comparators
}

function matchesComparator(cmp, ver) {
  const { op, major, minor, patch } = cmp
  const sameMajor = ver.major === major
  switch (op) {
    case '=':
      if (!sameMajor)
        return false
      if (minor !== null && ver.minor !== minor)
        return false
      if (patch !== null && ver.patch !== patch)
        return false
      return true
    case '>':
      if (ver.major !== major)
        return ver.major > major
      if (minor === null)
        return false
      if (ver.minor !== minor)
        return ver.minor > minor
      if (patch === null)
        return false
      if (ver.patch !== patch)
        return ver.patch > patch
      return false
    case '>=':
      return matchesComparator({ ...cmp, op: '=' }, ver) || matchesComparator({ ...cmp, op: '>' }, ver)
    case '<':
      if (ver.major !== major)
        return ver.major < major
      if (minor === null)
        return false
      if (ver.minor !== minor)
        return ver.minor < minor
      if (patch === null)
        return false
      if (ver.patch !== patch)
        return ver.patch < patch
      return false
    case '<=':
      return matchesComparator({ ...cmp, op: '=' }, ver) || matchesComparator({ ...cmp, op: '<' }, ver)
    case '~':
      if (!sameMajor)
        return false
      if (minor !== null && ver.minor !== minor)
        return false
      if (patch !== null && ver.patch !== patch)
        return ver.patch > patch
      return true
    case '^':
      if (!sameMajor)
        return false
      if (minor === null)
        return true
      if (patch === null) {
        if (major > 0)
          return ver.minor >= minor
        return ver.minor === minor
      }
      if (major > 0) {
        if (ver.minor !== minor)
          return ver.minor > minor
        if (ver.patch !== patch)
          return ver.patch > patch
        return true
      }
      if (minor > 0) {
        if (ver.minor !== minor)
          return false
        if (ver.patch !== patch)
          return ver.patch > patch
        return true
      }
      return ver.minor === minor && ver.patch === patch
    default:
      throw new Error(`Unsupported version operator ${JSON.stringify(op)}.`)
  }
}

/** Whether a version satisfies a Rust-semver comma-separated range. */
export function matchesRange(version, range) {
  const comparators = compileRange(range)
  const ver = versionParts(version)
  return comparators.every(cmp => matchesComparator(cmp, ver))
}

/** Extract tag names from `git ls-remote --tags --refs` output. */
export function parseTagsFromLsRemote(stdout) {
  if (typeof stdout !== 'string')
    return []
  const tags = []
  for (const line of stdout.split(/\r?\n/)) {
    const tab = line.indexOf('\t')
    if (tab === -1)
      continue
    const ref = line.slice(tab + 1).trim()
    if (!ref.startsWith('refs/tags/'))
      continue
    const name = ref.slice('refs/tags/'.length)
    if (name !== '' && !name.endsWith('^{}'))
      tags.push(name)
  }
  return tags
}

/** The highest stable `vX.Y.Z` tag matching `range`. */
export function selectReleaseTag(tags, range) {
  const comparators = compileRange(range)
  let bestVersion = null
  let bestTag = null
  for (const tag of tags) {
    if (typeof tag !== 'string' || !tag.startsWith('v'))
      continue
    const version = parseVersion(tag)
    if (version === null)
      continue
    if (!comparators.every(cmp => matchesComparator(cmp, version)))
      continue
    if (bestVersion === null || compareVersion(version, bestVersion) > 0) {
      bestVersion = version
      bestTag = tag
    }
  }
  if (bestTag === null)
    throw new Error(`No stable release tag matches ${JSON.stringify(range)}.`)
  return bestTag
}

/** Parse `nsh X.Y.Z ...` from `nsh --version` output. */
export function parseInstalledVersion(stdout) {
  if (typeof stdout !== 'string')
    return null
  const match = /^nsh\s+(\S+)/.exec(stdout.trim())
  if (match === null)
    return null
  return parseVersion(match[1])
}

/** Parse `--component <name>`, `--dry-run`, and an optional `-- <cmd...>`. */
export function parseArgs(argv) {
  const components = []
  let dryRun = false
  let command = null
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === '--') {
      command = argv.slice(index + 1)
      if (command.length === 0)
        throw new Error('Missing command after `--`.')
      break
    }
    if (arg === '--dry-run') {
      dryRun = true
      continue
    }
    if (arg === '--component') {
      const name = argv[index + 1]
      if (name === undefined || name === '' || name.startsWith('--'))
        throw new Error('`--component` requires a component name.')
      components.push(name)
      index += 1
      continue
    }
    if (arg.startsWith('--component=')) {
      const name = arg.slice('--component='.length)
      if (name === '')
        throw new Error('`--component` requires a component name.')
      components.push(name)
      continue
    }
    throw new Error(`Unknown argument: ${arg}`)
  }
  return { components, dryRun, command }
}

function readRange(root) {
  const manifestPath = path.join(root, 'nsh.json')
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  if (typeof manifest.nsh !== 'string' || manifest.nsh.trim() === '')
    throw new Error(`${manifestPath} has no \`nsh\` version range.`)
  return manifest.nsh
}

function resolveTag(range, root) {
  const result = spawnSync('git', [
    'ls-remote',
    '--tags',
    '--refs',
    NSH_REPO,
  ], {
    cwd: root,
    encoding: 'utf8',
  })
  if (result.error !== undefined)
    throw new Error(`Failed to run git ls-remote: ${result.error.message}`)
  if (result.status !== 0)
    throw new Error(`git ls-remote failed with status ${result.status}: ${(result.stderr ?? '').trim()}`)
  return selectReleaseTag(parseTagsFromLsRemote(result.stdout ?? ''), range)
}

function commandEnv(tag) {
  const home = os.homedir()
  const bins = [
    path.join(home, '.local/bin'),
    path.join(home, '.nsh/bin'),
  ]
  if (process.env.PATH !== undefined)
    bins.push(process.env.PATH)
  return {
    ...process.env,
    PATH: bins.join(path.delimiter),
    NSH_VERSION: tag,
  }
}

function installedVersion(env, root) {
  const result = spawnSync('nsh', ['--version'], {
    cwd: root,
    env,
    encoding: 'utf8',
  })
  if (result.error !== undefined || result.status !== 0)
    return null
  return parseInstalledVersion(result.stdout ?? '')
}

function formatVersion(version) {
  return `${version.major}.${version.minor}.${version.patch}`
}

function log(message) {
  process.stdout.write(`${message}\n`)
}

function ensureNsh(tag, env, root) {
  const wanted = parseVersion(tag)
  if (wanted === null)
    throw new Error(`Resolved tag is not a stable version: ${tag}`)
  const installed = installedVersion(env, root)
  if (installed !== null && compareVersion(installed, wanted) === 0) {
    log(`nsh ${tag} is already installed.`)
    return
  }
  log(`Installing nsh ${tag}...`)
  const install = spawnSync('sh', ['-c', INSTALL_COMMAND], {
    cwd: root,
    env,
    stdio: 'inherit',
  })
  if (install.error !== undefined)
    throw new Error(`Failed to run the nsh installer: ${install.error.message}`)
  if (install.status !== 0)
    throw new Error(`The nsh installer exited with status ${install.status}.`)
  const after = installedVersion(env, root)
  if (after === null || compareVersion(after, wanted) !== 0) {
    const found = after === null
      ? 'none'
      : formatVersion(after)
    throw new Error(`Expected nsh ${tag} after install, found ${found}.`)
  }
}

function runMain(argv) {
  const args = parseArgs(argv)
  const range = readRange(REPO_ROOT)
  const tag = resolveTag(range, REPO_ROOT)
  if (args.dryRun) {
    log(tag)
    return 0
  }
  const env = commandEnv(tag)
  ensureNsh(tag, env, REPO_ROOT)

  for (const component of args.components) {
    const result = spawnSync('nsh', ['component', 'add', component], {
      cwd: REPO_ROOT,
      env,
      stdio: 'inherit',
    })
    if (result.error !== undefined)
      throw new Error(`Failed to run nsh component add ${component}: ${result.error.message}`)
    if (result.status !== 0)
      throw new Error(`nsh component add ${component} exited with status ${result.status}.`)
  }

  if (args.command !== null) {
    const [command, ...rest] = args.command
    const result = spawnSync(command, rest, {
      cwd: REPO_ROOT,
      env,
      stdio: 'inherit',
    })
    if (result.error !== undefined) {
      console.error(`Failed to run ${command}: ${result.error.message}`)
      return 1
    }
    if (result.signal !== null)
      return 1
    return result.status ?? 1
  }
  return 0
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = runMain(process.argv.slice(2))
  }
  catch (error) {
    console.error(error instanceof Error
      ? error.message
      : String(error))
    process.exitCode = 1
  }
}
