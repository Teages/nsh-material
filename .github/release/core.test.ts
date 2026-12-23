/**
 * The release logic behind `.github/release/`: every rule that picks the next
 * version, every section of the changelog, the PR body the maintainer edits
 * and the notes the GitHub Release publishes, and the `nsh.json` bump.
 */

import type { ParsedCommit, RawCommit } from './core.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  bumpBetween,
  bumpNshManifest,
  CHANGELOG_END,
  CHANGELOG_START,
  compareSemver,
  computeBump,
  computeNextVersion,
  extractGitHubReleaseNotes,
  formatSemver,
  parseConventionalCommit,
  parseSemver,
  PR_ONLY_END,
  PR_ONLY_START,
  renderChangelog,
  renderReleasePrBody,
  sortVersionTags,
} from './core.ts'

let counter = 0

/** A commit with a distinct 7-character sha, named author and no body unless given. */
function raw(subject: string, extra: Partial<RawCommit> = {}): RawCommit {
  counter += 1
  return {
    sha: String(counter).padStart(7, '0'),
    subject,
    body: '',
    authorName: 'Ada Lovelace',
    ...extra,
  }
}

function parsed(subject: string, extra: Partial<RawCommit> = {}): ParsedCommit {
  const commit = parseConventionalCommit(raw(subject, extra))
  assert.ok(commit, `${subject} parses`)
  return commit
}

// ---------------------------------------------------------------------------
// Semver
// ---------------------------------------------------------------------------

test('parseSemver reads X.Y.Z and strips a leading v', () => {
  assert.deepEqual(parseSemver('1.2.3'), { major: 1, minor: 2, patch: 3 })
  assert.deepEqual(parseSemver('v0.10.0'), { major: 0, minor: 10, patch: 0 })
})

test('parseSemver keeps the prerelease identifiers', () => {
  assert.deepEqual(parseSemver('v0.2.0-alpha.1'), {
    major: 0,
    minor: 2,
    patch: 0,
    prerelease: 'alpha.1',
  })
  assert.deepEqual(parseSemver(' 1.0.0-rc.3 '), {
    major: 1,
    minor: 0,
    patch: 0,
    prerelease: 'rc.3',
  })
})

test('parseSemver throws on anything else', () => {
  for (const bad of [
    '',
    '1.2',
    'v1',
    '1.2.3.4',
    'next',
    '1.2.3-',
  ])
    assert.throws(() => parseSemver(bad), /Not a semver version/, bad)
})

test('formatSemver round-trips', () => {
  assert.equal(formatSemver(parseSemver('v0.1.0')), '0.1.0')
  assert.equal(formatSemver(parseSemver('1.2.3-rc.2')), '1.2.3-rc.2')
})

test('compareSemver orders prereleases below their release and numbers numerically', () => {
  const older = (a: string, b: string) => assert.ok(compareSemver(parseSemver(a), parseSemver(b)) < 0, `${a} < ${b}`)
  older('v0.9.0', 'v0.10.0')
  older('v1.0.0-rc.1', 'v1.0.0')
  older('v1.0.0-alpha.2', 'v1.0.0-beta.1')
  older('v1.0.0-alpha', 'v1.0.0-alpha.1')
  older('v1.0.0-rc.9', 'v1.0.0-rc.10')
  assert.equal(compareSemver(parseSemver('v1.0.0'), parseSemver('1.0.0')), 0)
})

test('sortVersionTags lists the newest first and drops tags that are not semver', () => {
  const tags = [
    'v0.10.0',
    'v1.0.0-rc.1',
    'v2',
    'v0.9.0',
    'v1.0.0',
    'v0.10.0-alpha.1',
    'v0.1.0',
  ]
  assert.deepEqual(sortVersionTags(tags), [
    'v1.0.0',
    'v1.0.0-rc.1',
    'v0.10.0',
    'v0.10.0-alpha.1',
    'v0.9.0',
    'v0.1.0',
  ])
})

test('bumpBetween names the step from one version to the next', () => {
  const from = parseSemver('1.2.3')
  assert.equal(bumpBetween(from, parseSemver('1.2.4')), 'patch')
  assert.equal(bumpBetween(from, parseSemver('1.3.0')), 'minor')
  assert.equal(bumpBetween(from, parseSemver('2.0.0')), 'breaking')
  assert.equal(bumpBetween(from, parseSemver('v1.2.3')), 'none')
})

// ---------------------------------------------------------------------------
// Conventional Commits
// ---------------------------------------------------------------------------

test('parseConventionalCommit reads the type, scope and description', () => {
  assert.deepEqual(
    parseConventionalCommit(raw('feat(button): add a loading prop')),
    {
      sha: '0000001',
      type: 'feat',
      scope: 'button',
      description: 'add a loading prop',
      breaking: false,
      authorName: 'Ada Lovelace',
    },
  )
})

test('parseConventionalCommit reads a breaking change from ! or a footer', () => {
  assert.equal(parsed('feat!: drop the legacy API').breaking, true)
  assert.equal(parsed('feat(api)!: drop the legacy API').breaking, true)
  assert.equal(parsed('feat: migrate', { body: 'Long story.\n\nBREAKING CHANGE: tokens rename\n' }).breaking, true)
  assert.equal(parsed('feat: migrate', { body: 'BREAKING-CHANGE: tokens rename' }).breaking, true)
  assert.equal(parsed('feat: migrate', { body: 'Mentions BREAKING CHANGE: inline only' }).breaking, false)
})

test('parseConventionalCommit strips a trailing PR ref', () => {
  const commit = parsed('fix: stop the flicker (#123)')
  assert.equal(commit.pr, 123)
  assert.equal(commit.description, 'stop the flicker')
  assert.equal(parsed('fix: keep (#123) in the text').pr, undefined)
})

test('parseConventionalCommit ignores merges, release chores and other subjects', () => {
  assert.equal(parseConventionalCommit(raw('Merge pull request #7 from x/feat')), null)
  assert.equal(parseConventionalCommit(raw('chore(release): v0.2.0')), null)
  assert.equal(parseConventionalCommit(raw('chore(release)!: v0.2.0')), null)
  assert.equal(parseConventionalCommit(raw('Fix clean docs build')), null)
  assert.equal(parseConventionalCommit(raw('feat no colon')), null)
  assert.ok(parseConventionalCommit(raw('chore: bump deps')))
})

test('parseConventionalCommit normalises the type and an empty scope', () => {
  const upper = parsed('FIX: stop the flicker')
  assert.equal(upper.type, 'fix')
  assert.equal(parsed('feat(): add a thing').scope, undefined)
})

test('parseConventionalCommit keeps the author identity', () => {
  const anonymous = parsed('feat: a')
  assert.equal('authorLogin' in anonymous, false)
  assert.equal(parsed('feat: a', { authorLogin: 'ada' }).authorLogin, 'ada')
})

test('computeBump picks the largest change', () => {
  assert.equal(computeBump([]), 'none')
  assert.equal(computeBump([
    parsed('fix: a'),
    parsed('perf: b'),
    parsed('refactor: c'),
    parsed('revert: d'),
  ]), 'patch')
  assert.equal(computeBump([
    parsed('fix: a'),
    parsed('feat: b'),
  ]), 'minor')
  assert.equal(computeBump([
    parsed('feat: a'),
    parsed('docs!: b'),
  ]), 'breaking')
})

test('computeBump releases nothing for docs, ci, test, chore, build and style alone', () => {
  const commits = [
    'docs: a',
    'ci: b',
    'test: c',
    'chore: d',
    'build: e',
    'style: f',
  ].map(s => parsed(s))
  assert.equal(computeBump(commits), 'none')
})

// ---------------------------------------------------------------------------
// Next version
// ---------------------------------------------------------------------------

test('an explicit version is released as written', () => {
  const input = {
    currentVersion: '0.9.0',
    hasExistingTags: true,
    bump: 'patch',
    explicitVersion: 'v1.0.0',
  } as const
  assert.equal(computeNextVersion(input), '1.0.0')
  assert.throws(
    () => computeNextVersion({ ...input, explicitVersion: 'one' }),
    /Not a semver version/,
  )
})

test('the first release is the manifest version whatever the commits say', () => {
  assert.equal(computeNextVersion({ currentVersion: '0.1.0', hasExistingTags: false, bump: 'none' }), '0.1.0')
  assert.equal(computeNextVersion({ currentVersion: '0.1.0', hasExistingTags: false, bump: 'breaking' }), '0.1.0')
  assert.equal(computeNextVersion({ currentVersion: 'v0.1.0-rc.1', hasExistingTags: false, bump: 'patch' }), '0.1.0')
})

test('the first release can be a prerelease of the manifest version', () => {
  assert.equal(computeNextVersion({
    currentVersion: '0.1.0',
    hasExistingTags: false,
    bump: 'none',
    prerelease: 'alpha',
  }), '0.1.0-alpha.1')
})

test('before 1.0.0 a breaking change is a minor bump and nothing reaches 1.0.0 on its own', () => {
  const at = (currentVersion: string, bump: 'breaking' | 'minor' | 'patch') => computeNextVersion({ currentVersion, hasExistingTags: true, bump })
  assert.equal(at('0.1.0', 'breaking'), '0.2.0')
  assert.equal(at('0.1.0', 'minor'), '0.2.0')
  assert.equal(at('0.1.0', 'patch'), '0.1.1')
  assert.equal(at('0.9.3', 'breaking'), '0.10.0')
  assert.equal(at('0.9.3', 'patch'), '0.9.4')
})

test('from 1.0.0 a breaking change is a major bump', () => {
  const at = (currentVersion: string, bump: 'breaking' | 'minor' | 'patch') => computeNextVersion({ currentVersion, hasExistingTags: true, bump })
  assert.equal(at('1.2.3', 'breaking'), '2.0.0')
  assert.equal(at('1.2.3', 'minor'), '1.3.0')
  assert.equal(at('1.2.3', 'patch'), '1.2.4')
})

test('nothing releases when no commit warrants one', () => {
  assert.equal(computeNextVersion({ currentVersion: '1.2.3', hasExistingTags: true, bump: 'none' }), null)
})

test('a prerelease can be cut from commits that alone would not release', () => {
  assert.equal(computeNextVersion({
    currentVersion: '1.2.3',
    hasExistingTags: true,
    bump: 'none',
    prerelease: 'alpha',
  }), '1.2.4-alpha.1')
  assert.equal(computeNextVersion({
    currentVersion: '1.2.3',
    hasExistingTags: true,
    bump: 'minor',
    prerelease: 'rc',
  }), '1.3.0-rc.1')
})

test('a prerelease graduates to its stable version', () => {
  const input = { currentVersion: '1.3.0-rc.1', hasExistingTags: true, bump: 'patch' } as const
  assert.equal(computeNextVersion(input), '1.3.0')
  assert.equal(computeNextVersion({ ...input, previousStableVersion: '1.2.0' }), '1.3.0')
})

test('a prerelease that grew a breaking change graduates to the larger step', () => {
  const input = {
    currentVersion: '1.3.0-rc.1',
    hasExistingTags: true,
    bump: 'breaking',
    previousStableVersion: '1.2.0',
  } as const
  assert.equal(computeNextVersion(input), '2.0.0')
  assert.equal(computeNextVersion({ ...input, prerelease: 'rc' }), '2.0.0-rc.1')
  // Without the stable release behind it the simple rule applies.
  assert.equal(computeNextVersion({ ...input, previousStableVersion: undefined }), '1.3.0')
})

test('the same prerelease identifier continues the line', () => {
  const input = {
    currentVersion: '1.3.0-rc.1',
    hasExistingTags: true,
    bump: 'patch',
    prerelease: 'rc',
  } as const
  assert.equal(computeNextVersion(input), '1.3.0-rc.2')
  assert.equal(computeNextVersion({ ...input, currentVersion: '0.2.0-alpha', prerelease: 'alpha' }), '0.2.0-alpha.1')
  assert.equal(computeNextVersion({ ...input, bump: 'none' }), '1.3.0-rc.2')
})

test('another prerelease identifier starts a new line on the same base', () => {
  assert.equal(computeNextVersion({
    currentVersion: '1.3.0-rc.2',
    hasExistingTags: true,
    bump: 'patch',
    prerelease: 'beta',
  }), '1.3.0-beta.1')
})

test('a prerelease identifier is validated', () => {
  assert.throws(
    () => computeNextVersion({
      currentVersion: '1.0.0',
      hasExistingTags: true,
      bump: 'patch',
      prerelease: 'rc.1',
    }),
    /Not a prerelease identifier/,
  )
})

// ---------------------------------------------------------------------------
// Changelog
// ---------------------------------------------------------------------------

test('renderChangelog groups commits by section in order and skips empty sections', () => {
  counter = 0
  const text = renderChangelog([
    parsed('docs!: drop the v0 guide'),
    parsed('fix: stop the flicker (#2)'),
    parsed('perf: faster list'),
    parsed('feat(list): virtualise rows'),
    parsed('revert: bring back the old icon'),
    parsed('feat: add a theme switch'),
    parsed('refactor: tidy tokens'),
  ])
  assert.equal(text, [
    '## What\'s Changed',
    '',
    '### ⚠️ Breaking Changes',
    '',
    '- drop the v0 guide (0000001)',
    '',
    '### 🚀 Features',
    '',
    '- **list:** virtualise rows (0000004)',
    '- add a theme switch (0000006)',
    '',
    '### 🩹 Fixes',
    '',
    '- stop the flicker (#2)',
    '',
    '### ⚡ Performance',
    '',
    '- faster list (0000003)',
    '',
    '### 💅 Refactors',
    '',
    '- tidy tokens (0000007)',
    '',
    '### ⏪ Reverts',
    '',
    '- bring back the old icon (0000005)',
    '',
    '### ❤️ Contributors',
    '',
    '- Ada Lovelace',
  ].join('\n'))
})

test('renderChangelog falls back when nothing renders', () => {
  assert.equal(renderChangelog([], { initial: true }), 'Initial release.')
  assert.equal(renderChangelog([], {}), 'Maintenance release.')
  assert.equal(renderChangelog([
    parsed('ci: lint'),
  ], { initial: true }), 'Initial release.')
})

test('contributors are unique, prefer the GitHub login and skip bots', () => {
  counter = 0
  const text = renderChangelog([
    parsed('feat: a', { authorName: 'Ada Lovelace', authorLogin: 'ada' }),
    parsed('fix: b', { authorName: 'Ada Lovelace' }),
    parsed('fix: c', { authorName: 'Ada Lovelace', authorLogin: 'ada' }),
    parsed('docs: d', { authorName: 'Grace Hopper' }),
    parsed('chore: e', { authorName: 'GitHub Actions', authorLogin: 'github-actions[bot]' }),
    parsed('chore: f', { authorName: 'renovate[bot]' }),
  ])
  assert.equal(text, [
    '## What\'s Changed',
    '',
    '### 🚀 Features',
    '',
    '- a (0000001)',
    '',
    '### 🩹 Fixes',
    '',
    '- b (0000002)',
    '- c (0000003)',
    '',
    '### 📖 Documentation',
    '',
    '- d (0000004)',
    '',
    '### ❤️ Contributors',
    '',
    '- @ada',
    '- Grace Hopper',
  ].join('\n'))
})

// ---------------------------------------------------------------------------
// PR body and release notes
// ---------------------------------------------------------------------------

test('a first PR body carries the notes prompt and both marked blocks', () => {
  const body = renderReleasePrBody({ version: '0.2.0', changelog: 'Initial release.' })
  assert.equal(body, [
    '<!-- Write release notes above the changelog; anything above the marker is preserved across updates and published in the GitHub Release. -->',
    '',
    '<!-- release:changelog:start -->',
    'Initial release.',
    '<!-- release:changelog:end -->',
    '',
    '<!-- release:pr-only:start -->',
    '## Release v0.2.0',
    '',
    'This draft PR bumps `nsh.json` to `0.2.0`. Review the diff and write the release notes above the changelog — everything above the marker is kept across updates and published. Then **mark the PR as ready and merge it**: that tags `v0.2.0` and publishes the GitHub Release. This footer is not published.',
    '<!-- release:pr-only:end -->',
    '',
  ].join('\n'))
})

test('the maintainer\'s notes above the marker survive an update verbatim', () => {
  const existing = [
    '## Migrating to v0.2.0',
    '',
    'Rename `md.sys.color.primary` → `md.sys.color.primary`.',
    '',
    CHANGELOG_START,
    'stale',
    CHANGELOG_END,
    '',
    PR_ONLY_START,
    'stale footer',
    PR_ONLY_END,
  ].join('\n')
  const body = renderReleasePrBody({ version: '0.2.0', changelog: 'new', existingBody: existing })
  assert.ok(body.startsWith('## Migrating to v0.2.0\n\nRename `md.sys.color.primary` → `md.sys.color.primary`.\n\n<!-- release:changelog:start -->\nnew\n<!-- release:changelog:end -->'))
  assert.equal(body.includes('stale'), false)
  assert.equal(body.includes('Write release notes above'), false)
})

test('the footer names a prerelease as such', () => {
  const body = renderReleasePrBody({ version: '0.2.0-rc.1', changelog: 'Initial release.' })
  assert.match(body, /publishes the prerelease GitHub Release/)
  assert.match(body, /`v0\.2\.0-rc\.1`/)
})

test('extractGitHubReleaseNotes keeps the notes and changelog only', () => {
  const notes = extractGitHubReleaseNotes([
    'Intro.',
    '',
    '<!-- a comment -->',
    '',
    CHANGELOG_START,
    '### 🚀 Features',
    '',
    '- a (0000001)',
    CHANGELOG_END,
    '',
    '',
    '',
    PR_ONLY_START,
    '## Release v0.2.0',
    '',
    'merge me',
    PR_ONLY_END,
  ].join('\n'))
  assert.equal(notes, [
    'Intro.',
    '',
    '### 🚀 Features',
    '',
    '- a (0000001)',
  ].join('\n'))
})

test('the release notes are the PR body minus its scaffolding', () => {
  counter = 0
  const changelog = renderChangelog([
    parsed('feat: a thing (#9)'),
  ])
  // A body without the marker (a hand-opened PR) is the maintainer's too: it becomes the intro.
  const body = renderReleasePrBody({ version: '0.2.0', changelog, existingBody: '### Highlights\n\nFaster.\n' })
  assert.equal(
    extractGitHubReleaseNotes(body),
    [
      '### Highlights',
      '',
      'Faster.',
      '',
      '## What\'s Changed',
      '',
      '### 🚀 Features',
      '',
      '- a thing (#9)',
      '',
      '### ❤️ Contributors',
      '',
      '- Ada Lovelace',
    ].join('\n'),
  )
  assert.equal(extractGitHubReleaseNotes(''), '')
})

// ---------------------------------------------------------------------------
// Manifest
// ---------------------------------------------------------------------------

const MANIFEST = '{\n  "name": "nsh-material",\n  "version": "0.1.0",\n  "nsh": ">=0.11.0"\n}\n'

test('bumpNshManifest changes only the version and keeps the file format', () => {
  assert.equal(bumpNshManifest(MANIFEST, '0.2.0'), '{\n  "name": "nsh-material",\n  "version": "0.2.0",\n  "nsh": ">=0.11.0"\n}\n')
})

test('bumpNshManifest returns the same text when the version already matches', () => {
  assert.equal(bumpNshManifest(MANIFEST, '0.1.0'), MANIFEST)
})

test('bumpNshManifest keeps a file without a trailing newline as such', () => {
  assert.equal(bumpNshManifest(MANIFEST.trimEnd(), '1.0.0'), MANIFEST.trimEnd().replace('"0.1.0"', '"1.0.0"'))
})
