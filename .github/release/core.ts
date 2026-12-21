/**
 * Pure release logic for `.github/release/`: semver, Conventional Commits,
 * the next-version rule, the changelog and PR body, the GitHub Release notes
 * and the `nsh.json` bump. Nothing here touches git or GitHub —
 * `update-pr.ts` and `tag-release.ts` do, and `core.test.ts` covers this file.
 */

// ---------------------------------------------------------------------------
// Semver
// ---------------------------------------------------------------------------

export interface Semver {
  major: number
  minor: number
  patch: number
  /** The whole prerelease identifier list (`alpha.1`); absent on a stable version. */
  prerelease?: string
}

const SEMVER_RE = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/

/** `X.Y.Z` or `X.Y.Z-id.N`, with or without a leading `v`; throws on anything else. */
export function parseSemver(version: string): Semver {
  const match = SEMVER_RE.exec(version.trim())
  if (!match)
    throw new Error(`Not a semver version: ${JSON.stringify(version)}`)
  const parsed: Semver = {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
  }
  if (match[4] !== undefined)
    parsed.prerelease = match[4]
  return parsed
}

export function formatSemver(version: Semver): string {
  const core = `${version.major}.${version.minor}.${version.patch}`
  return version.prerelease === undefined
    ? core
    : `${core}-${version.prerelease}`
}

/** Semver precedence: `-1` when `a` is older than `b`, `1` when newer, `0` when equal. */
export function compareSemver(a: Semver, b: Semver): number {
  for (const part of ['major', 'minor', 'patch'] as const) {
    if (a[part] !== b[part]) {
      return a[part] < b[part]
        ? -1
        : 1
    }
  }
  const left = a.prerelease?.split('.') ?? []
  const right = b.prerelease?.split('.') ?? []
  // A prerelease sorts below the release it leads to.
  if (left.length === 0 || right.length === 0)
    return right.length - left.length
  for (let i = 0; i < Math.min(left.length, right.length); i++) {
    const x = left[i]
    const y = right[i]
    if (x === y)
      continue
    const xNumber = /^\d+$/.test(x)
    const yNumber = /^\d+$/.test(y)
    if (xNumber && yNumber) {
      return Number(x) < Number(y)
        ? -1
        : 1
    }
    if (xNumber !== yNumber) {
      return xNumber
        ? -1
        : 1
    }
    return x < y
      ? -1
      : 1
  }
  return left.length - right.length
}

/**
 * The `v*` tags that name a semver version, newest first. `git tag --sort`
 * is not semver (it lists `v1.0.0-rc.1` above `v1.0.0`), so the order lives here.
 */
export function sortVersionTags(tags: readonly string[]): string[] {
  return tags
    .filter(tag => SEMVER_RE.test(tag.trim()))
    .sort((a, b) => compareSemver(parseSemver(b), parseSemver(a)))
}

// ---------------------------------------------------------------------------
// Bumps
// ---------------------------------------------------------------------------

export type BumpKind = 'breaking' | 'minor' | 'patch' | 'none'
type ReleaseBump = Exclude<BumpKind, 'none'>

const BUMP_RANK: Record<BumpKind, number> = {
  none: 0,
  patch: 1,
  minor: 2,
  breaking: 3,
}
const TYPE_BUMP = new Map<string, BumpKind>([
  ['feat', 'minor'],
  ['fix', 'patch'],
  ['perf', 'patch'],
  ['refactor', 'patch'],
  ['revert', 'patch'],
])

/** The bump that takes `from` to `to`: `'none'` when they are equal. */
export function bumpBetween(from: Semver, to: Semver): BumpKind {
  if (to.major !== from.major)
    return 'breaking'
  if (to.minor !== from.minor)
    return 'minor'
  return to.patch === from.patch
    ? 'none'
    : 'patch'
}

function applyBump(base: Semver, bump: ReleaseBump): Semver {
  if (bump === 'breaking')
    return { major: base.major + 1, minor: 0, patch: 0 }
  if (bump === 'minor')
    return { major: base.major, minor: base.minor + 1, patch: 0 }
  return { major: base.major, minor: base.minor, patch: base.patch + 1 }
}

/** Before 1.0.0 a breaking change is a minor bump, so no release jumps to 1.0.0 on its own. */
function safeBump(base: Semver, bump: ReleaseBump): ReleaseBump {
  return base.major === 0 && bump === 'breaking'
    ? 'minor'
    : bump
}

// ---------------------------------------------------------------------------
// Conventional Commits
// ---------------------------------------------------------------------------

export interface RawCommit {
  sha: string
  subject: string
  body: string
  authorName: string
  authorLogin?: string
}

export interface ParsedCommit {
  sha: string
  type: string
  scope?: string
  description: string
  breaking: boolean
  /** The PR a trailing `(#123)` names. */
  pr?: number
  authorName: string
  authorLogin?: string
}

const SUBJECT_RE = /^([a-z]+)(?:\(([^)]*)\))?(!)?:\s+(\S.*)$/i
const PR_REF_RE = /\s*\(#(\d+)\)\s*$/
const BREAKING_RE = /^BREAKING[ -]CHANGE:/m

/** One Conventional Commit, or `null` for a merge, a release chore or any other subject. */
export function parseConventionalCommit(raw: RawCommit): ParsedCommit | null {
  const subject = raw.subject.trim()
  if (subject.startsWith('Merge '))
    return null
  const match = SUBJECT_RE.exec(subject)
  if (!match)
    return null
  const type = match[1].toLowerCase()
  const scope = match[2] || undefined
  if (type === 'chore' && scope === 'release')
    return null
  const text = match[4].trim()
  const prRef = PR_REF_RE.exec(text)
  const description = prRef === null
    ? text
    : text.slice(0, prRef.index).trimEnd()
  const commit: ParsedCommit = {
    sha: raw.sha,
    type,
    description,
    breaking: match[3] === '!' || BREAKING_RE.test(raw.body),
    authorName: raw.authorName,
  }
  // Optional fields are absent, not `undefined`, so `deepEqual` sees them exactly.
  if (scope !== undefined)
    commit.scope = scope
  if (prRef !== null)
    commit.pr = Number(prRef[1])
  if (raw.authorLogin)
    commit.authorLogin = raw.authorLogin
  return commit
}

/** The largest change in `commits`; `docs`, `ci`, `test`, `chore`, `build` and `style` never release on their own. */
export function computeBump(commits: readonly ParsedCommit[]): BumpKind {
  let bump: BumpKind = 'none'
  for (const commit of commits) {
    const candidate = commit.breaking
      ? 'breaking'
      : TYPE_BUMP.get(commit.type) ?? 'none'
    if (BUMP_RANK[candidate] > BUMP_RANK[bump])
      bump = candidate
  }
  return bump
}

// ---------------------------------------------------------------------------
// Next version
// ---------------------------------------------------------------------------

export interface NextVersionInput {
  /** `nsh.json#version` on the base branch. */
  currentVersion: string
  hasExistingTags: boolean
  bump: BumpKind
  /** A prerelease identifier (`alpha`, `rc`): cut `X.Y.Z-<id>.N` instead of a stable version. */
  prerelease?: string
  /** A version to release as-is, such as `1.0.0`; skips every rule below. */
  explicitVersion?: string
  /** The newest stable tag behind `currentVersion`: tells whether a prerelease grew a larger bump. */
  previousStableVersion?: string
}

/**
 * The version the next release PR bumps to, or `null` when there is nothing to release.
 *
 * - The first release of a repository is `currentVersion` as written, whatever
 *   the commits say.
 * - Otherwise `docs`/`chore`-only commits release nothing (a manual dispatch
 *   turns `bump: 'none'` into a patch first), and before 1.0.0 a breaking
 *   change is a minor bump.
 * - A prerelease of `X.Y.Z` graduates to `X.Y.Z`, continues as `-id.N+1` when
 *   the same identifier is asked for again, or starts `-<other>.1`.
 */
export function computeNextVersion(input: NextVersionInput): string | null {
  if (input.explicitVersion)
    return formatSemver(parseSemver(input.explicitVersion))
  const current = parseSemver(input.currentVersion)
  const id = input.prerelease
    ? validatePrereleaseId(input.prerelease)
    : undefined
  const base = stable(current)
  if (!input.hasExistingTags) {
    return id === undefined
      ? formatSemver(base)
      : `${formatSemver(base)}-${id}.1`
  }
  if (input.bump === 'none' && id === undefined)
    return null
  if (current.prerelease !== undefined)
    return continuePrerelease(current.prerelease, current, input.bump, id, input.previousStableVersion)
  const bump: ReleaseBump = input.bump === 'none'
    ? 'patch'
    : input.bump
  const bumped = applyBump(base, safeBump(base, bump))
  return id === undefined
    ? formatSemver(bumped)
    : `${formatSemver(bumped)}-${id}.1`
}

function stable(version: Semver): Semver {
  return { major: version.major, minor: version.minor, patch: version.patch }
}

function validatePrereleaseId(id: string): string {
  if (!/^[0-9A-Z-]+$/i.test(id))
    throw new Error(`Not a prerelease identifier: ${JSON.stringify(id)}`)
  return id
}

function prereleaseIdOf(prerelease: string): string {
  return prerelease.split('.')[0]
}

function prereleaseCountOf(prerelease: string): number {
  const last = prerelease.split('.').at(-1) ?? ''
  return /^\d+$/.test(last)
    ? Number(last)
    : 0
}

/**
 * The stable version a prerelease grows into. `X.Y.Z-id.N` graduates to `X.Y.Z`
 * unless the commits since demand a larger step than the one that took the
 * previous stable release to `X.Y.Z` (`1.2.0` → `1.3.0-rc.1` plus a breaking
 * change is `2.0.0`, not `1.3.0`).
 */
function graduationBase(current: Semver, bump: BumpKind, previousStableVersion: string | undefined): Semver {
  const own = stable(current)
  if (previousStableVersion === undefined || bump === 'none')
    return own
  const previousStable = parseSemver(previousStableVersion)
  if (BUMP_RANK[bump] <= BUMP_RANK[bumpBetween(previousStable, own)])
    return own
  return applyBump(previousStable, safeBump(previousStable, bump))
}

function continuePrerelease(
  prerelease: string,
  current: Semver,
  bump: BumpKind,
  id: string | undefined,
  previousStableVersion: string | undefined,
): string {
  const base = graduationBase(current, bump, previousStableVersion)
  const baseText = formatSemver(base)
  if (id === undefined)
    return baseText
  const sameLine = baseText === formatSemver(stable(current)) && id === prereleaseIdOf(prerelease)
  return sameLine
    ? `${baseText}-${id}.${prereleaseCountOf(prerelease) + 1}`
    : `${baseText}-${id}.1`
}

// ---------------------------------------------------------------------------
// Changelog, PR body, release notes
// ---------------------------------------------------------------------------

export const CHANGELOG_START = '<!-- release:changelog:start -->'
export const CHANGELOG_END = '<!-- release:changelog:end -->'
export const PR_ONLY_START = '<!-- release:pr-only:start -->'
export const PR_ONLY_END = '<!-- release:pr-only:end -->'

const NOTES_PROMPT = '<!-- Write release notes above the changelog; anything above the marker is preserved across updates and published in the GitHub Release. -->'

const SECTIONS: ReadonlyArray<readonly [heading: string, holds: (commit: ParsedCommit) => boolean]> = [
  [
    '### ⚠️ Breaking Changes',
    commit => commit.breaking,
  ],
  [
    '### 🚀 Features',
    commit => commit.type === 'feat' && !commit.breaking,
  ],
  [
    '### 🩹 Fixes',
    commit => commit.type === 'fix' && !commit.breaking,
  ],
  [
    '### ⚡ Performance',
    commit => commit.type === 'perf' && !commit.breaking,
  ],
  [
    '### 💅 Refactors',
    commit => commit.type === 'refactor' && !commit.breaking,
  ],
  [
    '### 📖 Documentation',
    commit => commit.type === 'docs' && !commit.breaking,
  ],
  [
    '### ⏪ Reverts',
    commit => commit.type === 'revert' && !commit.breaking,
  ],
]

function renderItem(commit: ParsedCommit): string {
  // The PR when the subject carries one, else the commit itself.
  const ref = commit.pr === undefined
    ? `(${commit.sha.slice(0, 7)})`
    : `(#${commit.pr})`
  const text = commit.scope === undefined
    ? `- ${commit.description}`
    : `- **${commit.scope}:** ${commit.description}`
  return `${text} ${ref}`
}

const BOT_RE = /\[bot\]/

function isBot(commit: ParsedCommit): boolean {
  return BOT_RE.test(commit.authorName) || (commit.authorLogin !== undefined && BOT_RE.test(commit.authorLogin))
}

/** One line per contributor, `@login` when GitHub knows one for the author's name. */
function renderContributors(commits: readonly ParsedCommit[]): string {
  const loginByName = new Map<string, string | undefined>()
  for (const commit of commits) {
    if (isBot(commit))
      continue
    loginByName.set(commit.authorName, commit.authorLogin ?? loginByName.get(commit.authorName))
  }
  const handles = [...loginByName]
    .map(([name, login]) => (login === undefined
      ? name
      : `@${login}`))
    .sort((a, b) => a.localeCompare(b))
  if (handles.length === 0)
    return ''
  return [
    '### ❤️ Contributors',
    '',
    ...handles.map(handle => `- ${handle}`),
  ].join('\n')
}

/** The block between the changelog markers: grouped commits, then contributors. */
export function renderChangelog(commits: readonly ParsedCommit[], options: { initial?: boolean } = {}): string {
  const sections = SECTIONS
    .map(([heading, holds]) => [
      heading,
      commits.filter(holds),
    ] as const)
    .filter(([, items]) => items.length > 0)
  if (sections.length === 0)
    return options.initial ? 'Initial release.' : 'Maintenance release.'
  const lines = ['## What\'s Changed']
  for (const [heading, items] of sections)
    lines.push('', heading, '', ...items.map(renderItem))
  const contributors = renderContributors(commits)
  if (contributors !== '')
    lines.push('', contributors)
  return lines.join('\n')
}

function prOnlyFooter(version: string): string {
  const kind = version.includes('-')
    ? ' prerelease'
    : ''
  return [
    `## Release v${version}`,
    '',
    `This draft PR bumps \`nsh.json\` to \`${version}\`. Review the diff and write the release notes above the changelog — everything above the marker is kept across updates and published. Then **mark the PR as ready and merge it**: that tags \`v${version}\` and publishes the${kind} GitHub Release. This footer is not published.`,
  ].join('\n')
}

/** What stays above the changelog: the maintainer's text when there is any, else the prompt. */
function introOf(existing: string): string {
  const start = existing.indexOf(CHANGELOG_START)
  if (start !== -1)
    return existing.slice(0, start).trimEnd()
  if (existing === '')
    return NOTES_PROMPT
  return existing
}

/**
 * The body of the Draft `release/v<version>` PR. Text above the changelog
 * marker in `existingBody` is the maintainer's and survives every update
 * (so does a body that has no marker yet: it was never this script's);
 * a first-time body gets a comment saying so.
 */
export function renderReleasePrBody(input: { version: string, changelog: string, existingBody?: string }): string {
  const intro = introOf(input.existingBody?.trim() ?? '')
  const lines: string[] = []
  if (intro !== '')
    lines.push(intro, '')
  lines.push(CHANGELOG_START, input.changelog, CHANGELOG_END, '')
  lines.push(PR_ONLY_START, ...prOnlyFooter(input.version).split('\n'), PR_ONLY_END, '')
  return lines.join('\n')
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** What the GitHub Release publishes: the maintainer's notes and the changelog, without the PR-only footer or any HTML comment. */
export function extractGitHubReleaseNotes(prBody: string): string {
  const footer = new RegExp(`${escapeRegExp(PR_ONLY_START)}[\\s\\S]*?${escapeRegExp(PR_ONLY_END)}`, 'g')
  return prBody
    .replace(footer, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

// ---------------------------------------------------------------------------
// Manifest
// ---------------------------------------------------------------------------

/** `nsh.json` with `version` set to `nextVersion`: the same text when it already says so, else 2-space JSON with the file's trailing newline kept. */
export function bumpNshManifest(jsonText: string, nextVersion: string): string {
  const manifest = JSON.parse(jsonText)
  if (manifest.version === nextVersion)
    return jsonText
  const trailing = jsonText.endsWith('\n')
    ? '\n'
    : ''
  return `${JSON.stringify({ ...manifest, version: nextVersion }, null, 2)}${trailing}`
}
