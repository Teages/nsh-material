/**
 * The nsh version resolver: strict stable tags, Rust-semver ranges, and the
 * `git ls-remote` / `nsh --version` parsers. Also checks the root `nsh.json`
 * range selects the expected stable release.
 */

import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  compareVersion,
  matchesRange,
  parseArgs,
  parseInstalledVersion,
  parseTagsFromLsRemote,
  parseVersion,
  selectReleaseTag,
} from './install.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

test('parseVersion accepts strict stable versions with or without a leading v', () => {
  assert.deepEqual(parseVersion('v0.10.1'), { major: 0, minor: 10, patch: 1 })
  assert.deepEqual(parseVersion('1.2.3'), { major: 1, minor: 2, patch: 3 })
  assert.equal(parseVersion('v0.11.0-alpha.1'), null)
  assert.equal(parseVersion('nightly'), null)
  assert.equal(parseVersion('0.10'), null)
  assert.equal(parseVersion('01.2.3'), null)
  assert.equal(parseVersion(''), null)
})

test('compareVersion orders semver triples ascending', () => {
  assert.equal(compareVersion(parseVersion('v0.10.1'), parseVersion('v0.10.1')), 0)
  assert.equal(compareVersion(parseVersion('v0.10.0'), parseVersion('v0.10.1')), -1)
  assert.equal(compareVersion(parseVersion('v0.10.1'), parseVersion('v0.10.0')), 1)
  assert.equal(compareVersion(parseVersion('v0.9.9'), parseVersion('v0.10.0')), -1)
  assert.equal(compareVersion(parseVersion('v0.11.0'), parseVersion('v1.0.0')), -1)
  assert.equal(compareVersion(parseVersion('v1.0.0'), parseVersion('v0.99.99')), 1)
})

test('matchesRange implements caret ranges for 0.x and 1.x', () => {
  assert.equal(matchesRange('0.10.0', '^0.10'), true)
  assert.equal(matchesRange('0.10.1', '^0.10'), true)
  assert.equal(matchesRange('0.11.0', '^0.10'), false)
  assert.equal(matchesRange('0.9.9', '^0.10'), false)
  assert.equal(matchesRange('0.10.1', '^0.10.0'), true)
  assert.equal(matchesRange('0.0.3', '^0.0.3'), true)
  assert.equal(matchesRange('0.0.4', '^0.0.3'), false)
  assert.equal(matchesRange('0.0.2', '^0.0.3'), false)
  assert.equal(matchesRange('0.0.9', '^0'), true)
  assert.equal(matchesRange('0.99.99', '^0'), true)
  assert.equal(matchesRange('1.0.0', '^0'), false)
  assert.equal(matchesRange('1.2.3', '^1.2.3'), true)
  assert.equal(matchesRange('1.5.0', '^1.2.3'), true)
  assert.equal(matchesRange('1.2.2', '^1.2.3'), false)
  assert.equal(matchesRange('2.0.0', '^1.2.3'), false)
  assert.equal(matchesRange('1.2.0', '^1.2'), true)
  assert.equal(matchesRange('1.9.0', '^1.2'), true)
  assert.equal(matchesRange('2.0.0', '^1.2'), false)
  assert.equal(matchesRange('0.10.4', '0.10'), true)
  assert.equal(matchesRange('0.11.0', '0.10'), false)
})

test('matchesRange implements tilde ranges', () => {
  assert.equal(matchesRange('0.11.0', '~0.11.0'), true)
  assert.equal(matchesRange('0.11.9', '~0.11.0'), true)
  assert.equal(matchesRange('0.12.0', '~0.11.0'), false)
  assert.equal(matchesRange('0.11.4', '~0.11'), true)
  assert.equal(matchesRange('0.12.0', '~0.11'), false)
  assert.equal(matchesRange('1.0.0', '~1'), true)
  assert.equal(matchesRange('1.9.9', '~1'), true)
  assert.equal(matchesRange('2.0.0', '~1'), false)
})

test('matchesRange supports explicit operators and partial X.Y forms', () => {
  assert.equal(matchesRange('0.11.0', '>=0.11.0'), true)
  assert.equal(matchesRange('0.11.1', '>=0.11.0'), true)
  assert.equal(matchesRange('0.10.9', '>=0.11.0'), false)
  assert.equal(matchesRange('0.10.0', '>=0.10'), true)
  assert.equal(matchesRange('0.9.9', '>=0.10'), false)
  assert.equal(matchesRange('0.11.0', '>0.10'), true)
  assert.equal(matchesRange('0.10.1', '>0.10'), false)
  assert.equal(matchesRange('0.10.9', '<0.11'), true)
  assert.equal(matchesRange('0.11.0', '<0.11'), false)
  assert.equal(matchesRange('0.10.9', '<=0.10'), true)
  assert.equal(matchesRange('0.11.0', '<=0.10'), false)
  assert.equal(matchesRange('0.11.0', '=0.11.0'), true)
  assert.equal(matchesRange('0.11.1', '=0.11.0'), false)
  assert.equal(matchesRange('0.11.4', '=0.11'), true)
  assert.equal(matchesRange('0.12.0', '=0.11'), false)
  assert.equal(matchesRange('0.10.1', '>=0.10.0, <0.11.0'), true)
  assert.equal(matchesRange('0.10.0', '>=0.10.0, <0.11.0'), true)
  assert.equal(matchesRange('0.11.0', '>=0.10.0, <0.11.0'), false)
  assert.equal(matchesRange('0.9.9', '>=0.10.0, <0.11.0'), false)
})

test('matchesRange throws on empty or unparseable ranges and comparators', () => {
  assert.throws(() => matchesRange('0.11.0', ''), /empty/)
  assert.throws(() => matchesRange('0.11.0', '   '), /empty/)
  assert.throws(() => matchesRange('0.11.0', 'not-a-range'), /unparseable/)
  assert.throws(() => matchesRange('0.11.0', '^'), /no version/)
  assert.throws(() => matchesRange('0.11.0', '>=0.10.0,'), /empty comparator/)
  assert.throws(() => matchesRange('0.11.0', '^0.10.0.1'), /unparseable/)
})

test('parseTagsFromLsRemote extracts tag names and skips other refs', () => {
  const stdout = [
    '3e4f3efb462c42b49bea9f06c514d068eddc31b2\trefs/tags/v0.10.1',
    '02c8f4fbae450c705340178e1ce34e49a44961c8\trefs/tags/v0.11.0',
    '52896396d7afde161072d67f10fe0b2cf56addd0\trefs/tags/v0.11.0-alpha.1',
    'f78eace7af23a9c1c72605c7ee46204f57f3e8e6\trefs/tags/nightly',
    'fff\trefs/heads/main',
    '',
  ].join('\r\n')
  assert.deepEqual(parseTagsFromLsRemote(stdout), [
    'v0.10.1',
    'v0.11.0',
    'v0.11.0-alpha.1',
    'nightly',
  ])
  assert.deepEqual(parseTagsFromLsRemote(''), [])
})

test('parseInstalledVersion reads stable nsh --version output', () => {
  assert.deepEqual(parseInstalledVersion('nsh 0.11.0\n'), { major: 0, minor: 11, patch: 0 })
  assert.deepEqual(parseInstalledVersion('nsh 0.10.1 built 2026-01-01'), { major: 0, minor: 10, patch: 1 })
  assert.equal(parseInstalledVersion('nsh 0.11.0-alpha.1'), null)
  assert.equal(parseInstalledVersion('something else 0.11.0'), null)
  assert.equal(parseInstalledVersion(''), null)
})

test('selectReleaseTag picks the highest stable tag matching the range', () => {
  const tags = [
    'nightly',
    'v0.10.0',
    'v0.10.1',
    'v0.10.2-rc.1',
    'v0.11.0',
    'v0.9.0',
  ]
  assert.equal(selectReleaseTag(tags, '^0.10'), 'v0.10.1')
  assert.equal(selectReleaseTag(tags, '>=0.11.0'), 'v0.11.0')
  assert.equal(selectReleaseTag(['v0.10.1', 'v0.10.0'], '^0.10'), 'v0.10.1')
})

test('selectReleaseTag throws when no stable tag matches', () => {
  assert.throws(
    () => selectReleaseTag(['nightly', 'v0.11.0-alpha.1', 'v0.11.0'], '^0.10'),
    /No stable release tag matches/,
  )
  assert.throws(() => selectReleaseTag([], '^0.10'), /No stable release tag matches/)
})

test('parseArgs reads repeatable components, dry-run, and the command after --', () => {
  assert.deepEqual(parseArgs([]), { components: [], dryRun: false, command: null })
  assert.deepEqual(parseArgs(['--component', 'web']), {
    components: ['web'],
    dryRun: false,
    command: null,
  })
  assert.deepEqual(parseArgs([
    '--component',
    'web',
    '--component',
    'native',
  ]), {
    components: ['web', 'native'],
    dryRun: false,
    command: null,
  })
  assert.deepEqual(parseArgs(['--dry-run']), {
    components: [],
    dryRun: true,
    command: null,
  })
  assert.deepEqual(parseArgs([
    '--component',
    'web',
    '--',
    'pnpm',
    '-C',
    'docs',
    'build',
  ]), {
    components: ['web'],
    dryRun: false,
    command: ['pnpm', '-C', 'docs', 'build'],
  })
  assert.throws(() => parseArgs(['--component']), /requires a component name/)
  assert.throws(() => parseArgs(['--unknown']), /Unknown argument/)
})

test('the root nsh.json range resolves to the expected stable tag', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'nsh.json'), 'utf8'))
  assert.equal(
    selectReleaseTag([
      'v0.10.0',
      'v0.10.1',
      'v0.11.0',
      'v0.12.0',
    ], manifest.nsh),
    'v0.12.0',
  )
})
