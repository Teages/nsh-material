/**
 * The module contract in the root `nsh.json` (AGENTS.md: "Keep the module's
 * contract exact"): the name, the nsh version requirement it builds against,
 * and the one public entry.
 */

import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { appManifestProblems, manifestProblems, packageProblems } from './manifest.mjs'

// The repo root, not the working directory: `pnpm -C tools/manifest test` runs this
// file from `tools/manifest/`.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const manifest = () => JSON.parse(fs.readFileSync(path.join(root, 'nsh.json'), 'utf8'))
const pkg = () => JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))

test('the real nsh.json keeps the module contract', () => {
  assert.deepEqual(manifestProblems(manifest()), [])
})

test('a manifest that renames the module is reported', () => {
  const problems = manifestProblems({
    ...manifest(),
    name: 'nsh-other',
  })
  assert.equal(problems.length, 1)
  assert.match(problems[0], /nsh-material/)
})

test('a manifest outside the nsh 0.11 requirement is reported', () => {
  const problems = manifestProblems({
    ...manifest(),
    nsh: '^0.10',
  })
  assert.equal(problems.length, 1)
  assert.match(problems[0], />=0\.11\.0/)
})

test('a manifest with another export is reported', () => {
  const problems = manifestProblems({
    ...manifest(),
    exports: { 'nsh-material': 'src/main.ts' },
  })
  assert.equal(problems.length, 1)
  assert.match(problems[0], /src\/index\.ts/)
  assert.equal(manifestProblems({
    ...manifest(),
    exports: { 'nsh-material': 'src/index.ts', 'nsh-material/tokens': 'src/tokens.ts' },
  }).length, 1)
})

test('the real package.json is repo tooling', () => {
  assert.deepEqual(packageProblems(pkg()), [])
})

test('a package.json that could publish or carry a runtime dependency is reported', () => {
  assert.match(packageProblems({
    ...pkg(),
    private: false,
  })[0], /private/)
  assert.match(packageProblems({
    ...pkg(),
    dependencies: { nsh: '>=0.11.0' },
  })[0], /dependencies/)
})

test('every real app manifest carries its identity and known keys', () => {
  for (const file of [
    'playgrounds/nsh.json',
    'playgrounds/nsh.lock',
    'tests/nsh.json',
    'tests/fixtures/nsh.json',
    'examples/todo/nsh.json',
  ])
    assert.ok(fs.existsSync(path.join(root, file)), file)
  for (const file of [
    'playgrounds/nsh.json',
    'tests/nsh.json',
    'tests/fixtures/nsh.json',
    'examples/todo/nsh.json',
  ]) {
    const app = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'))
    assert.deepEqual(appManifestProblems(app), [], file)
  }
})

test('an app manifest with an unknown key or no identity is reported', () => {
  const app = {
    name: 'x',
    id: 'com.example.x',
    version: '1.0.0',
    build: 1,
  }
  assert.deepEqual(appManifestProblems(app), [])
  assert.deepEqual(appManifestProblems({
    ...app,
    assets: ['fonts/'],
  }), [])
  assert.match(appManifestProblems({ ...app, theme: 'dark' })[0], /theme/)
  assert.match(appManifestProblems({ name: 'x' }).join('\n'), /`id` is missing/)
})
