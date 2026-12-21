/**
 * The `tag-and-release` job of `.github/workflows/release.yml`: runs when a
 * `release/v<version>` PR merges. Tags the merge commit `v<version>` and
 * publishes the GitHub Release from the PR body (the maintainer's notes plus
 * the changelog, without the PR-only footer). Idempotent: a tag or a Release
 * that exists already is left alone, so a re-run finishes a half-done job.
 */

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import process from 'node:process'
import { extractGitHubReleaseNotes, formatSemver, parseSemver } from './core.ts'

const BOT = { name: 'github-actions[bot]', email: '41898282+github-actions[bot]@users.noreply.github.com' }

interface RunOptions {
  /** The command's stdin. */
  input?: string
  /** Return `''` instead of throwing when the command exits non-zero. */
  allowFailure?: boolean
  /** Keep the command's stderr out of the log (probes that are expected to fail). */
  quiet?: boolean
}

/** One command, its stdout captured and its stderr streamed to the log. */
function run(command: string, options: RunOptions, ...args: string[]): string {
  const stderr = options.quiet ? 'pipe' : 'inherit'
  try {
    return execFileSync(command, args, {
      encoding: 'utf8',
      input: options.input,
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['pipe', 'pipe', stderr],
    }).trim()
  }
  catch (error) {
    if (options.allowFailure)
      return ''
    throw new Error(`${command} ${args.join(' ')} failed`, { cause: error })
  }
}

function git(...args: string[]): string {
  return run('git', {}, ...args)
}

function requireEnv(name: string): string {
  const value = process.env[name]
  if (value === undefined || value === '')
    throw new Error(`${name} is not set.`)
  return value
}

/** The script's report, on stdout (the lint keeps `console` for errors). */
function log(line: string): void {
  process.stdout.write(`${line}\n`)
}

function main(): number {
  const headRef = requireEnv('PR_HEAD_REF')
  const match = /^release\/v(.+)$/.exec(headRef)
  if (match === null)
    throw new Error(`PR_HEAD_REF is not a release branch: ${headRef}`)
  const version = formatSemver(parseSemver(match[1]))
  const tag = `v${version}`
  const mergeCommit = requireEnv('MERGE_COMMIT_SHA')

  // The checked-out merge commit is what gets tagged, so its manifest must agree.
  const manifestVersion: string = JSON.parse(fs.readFileSync('nsh.json', 'utf8')).version
  if (manifestVersion !== version)
    throw new Error(`nsh.json says ${manifestVersion} but ${headRef} releases ${version}.`)

  const tagExists = run('git', { allowFailure: true, quiet: true }, 'rev-parse', '-q', '--verify', `refs/tags/${tag}`) !== ''
  if (tagExists) {
    log(`Tag ${tag} already exists.`)
  }
  else {
    // An annotated tag needs an author.
    git('config', 'user.name', BOT.name)
    git('config', 'user.email', BOT.email)
    git('tag', '-a', tag, '-m', tag, mergeCommit)
    git('push', 'origin', tag)
    log(`Tagged ${mergeCommit.slice(0, 7)} as ${tag}.`)
  }

  const releaseExists = run('gh', { allowFailure: true, quiet: true }, 'release', 'view', tag, '--json', 'tagName') !== ''
  if (releaseExists) {
    log(`Release ${tag} already exists.`)
  }
  else {
    const prerelease = version.includes('-')
      ? ['--prerelease']
      : []
    const notes = extractGitHubReleaseNotes(process.env.PR_BODY ?? '')
    log(`Published ${run('gh', { input: notes }, 'release', 'create', tag, '--title', tag, '--notes-file', '-', ...prerelease)}`)
  }

  // GitHub may have deleted it on merge already.
  run('git', { allowFailure: true, quiet: true }, 'push', 'origin', '--delete', headRef)
  return 0
}

try {
  process.exitCode = main()
}
catch (error) {
  const message = error instanceof Error
    ? error.message
    : String(error)
  console.error(`tag-and-release: ${message}`)
  process.exitCode = 1
}
