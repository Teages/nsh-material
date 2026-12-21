/**
 * The `release-pr` job of `.github/workflows/release.yml`: computes the next
 * version from the commits on the base branch, then opens (or updates) the
 * Draft `release/v<next>` PR that bumps `nsh.json`. A maintainer merges that
 * PR and `tag-release.ts` tags and publishes it — nothing here tags or
 * publishes. `DRY_RUN=true` prints the plan and touches neither git nor GitHub.
 */

import type { BumpKind, ParsedCommit, RawCommit } from './core.ts'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import process from 'node:process'
import {
  bumpNshManifest,
  computeBump,
  computeNextVersion,
  parseConventionalCommit,
  parseSemver,
  renderChangelog,
  renderReleasePrBody,
  sortVersionTags,
} from './core.ts'

const BOT = { name: 'github-actions[bot]', email: '41898282+github-actions[bot]@users.noreply.github.com' }
const FIELD = '\x1F'
const RECORD = '\x1E'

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

/** Every non-merge commit `git log` lists for `range` (`v1.2.3..HEAD`, or all of `HEAD`). */
function collectCommits(range: string): RawCommit[] {
  const format = `%H${FIELD}%s${FIELD}%b${FIELD}%an${RECORD}`
  return git('log', '--no-merges', `--format=${format}`, range)
    .split(RECORD)
    .map(record => record.trim())
    .filter(record => record !== '')
    .map((record) => {
      const [sha, subject, body, authorName] = record.split(FIELD).map(field => field.trim())
      return { sha, subject, body, authorName }
    })
}

/**
 * The same commits with GitHub logins where `gh api` knows them (best effort:
 * offline or rate-limited, author names stand in). One `compare` call covers
 * the whole range; the root commit of a tag-less repository is the base.
 */
function withLogins(commits: RawCommit[], repository: string, base: string, head: string): RawCommit[] {
  if (commits.length === 0)
    return commits
  const pages = run('gh', { allowFailure: true, quiet: true }, 'api', '--paginate', '--slurp', `repos/${repository}/compare/${base}...${head}`)
  const loginBySha = new Map<string, string>()
  try {
    for (const page of JSON.parse(pages)) {
      for (const entry of page.commits ?? []) {
        const login = entry.author?.login
        if (login !== undefined)
          loginBySha.set(entry.sha, login)
      }
    }
  }
  catch {
    // No logins: the names do.
  }
  return commits.map(commit => ({ ...commit, authorLogin: loginBySha.get(commit.sha) ?? commit.authorLogin }))
}

interface ListedPr {
  number: number
  headRefName: string
  title: string
  body: string
  url: string
}

function main(): number {
  const repository = requireEnv('GITHUB_REPOSITORY')
  const baseBranch = process.env.BASE_BRANCH || 'main'
  const prerelease = process.env.PRERELEASE?.trim() || undefined
  const explicitVersion = process.env.EXPLICIT_VERSION?.trim() || undefined
  const manualDispatch = process.env.MANUAL_DISPATCH === 'true'
  const dryRun = process.env.DRY_RUN === 'true'

  // The push that merges a release PR lands `chore(release): vX.Y.Z` on the base
  // branch before the tag-and-release job has pushed its tag: not a new release.
  const headSubject = git('log', '-1', '--format=%s')
  if (!manualDispatch && headSubject.startsWith('chore(release): v')) {
    log(`HEAD is "${headSubject}": the tag-and-release job takes it from here.`)
    return 0
  }

  const head = git('rev-parse', 'HEAD')
  const manifest = fs.readFileSync('nsh.json', 'utf8')
  const currentVersion: string = JSON.parse(manifest).version
  const tags = sortVersionTags(git('tag', '--list', 'v*', '--sort=-v:refname').split('\n'))
  const latestTag = tags[0]
  const previousStableVersion = tags.find(tag => parseSemver(tag).prerelease === undefined)

  const root = git('rev-list', '--max-parents=0', 'HEAD').split('\n')[0]
  const rawCommits = collectCommits(latestTag === undefined
    ? 'HEAD'
    : `${latestTag}..HEAD`)
  const commits = withLogins(rawCommits, repository, latestTag ?? root, head)
    .map(raw => parseConventionalCommit(raw))
    .filter((commit): commit is ParsedCommit => commit !== null)

  let bump: BumpKind = computeBump(commits)
  // A manual dispatch releases even on documentation-only commits.
  if (manualDispatch && bump === 'none')
    bump = 'patch'
  const next = computeNextVersion({
    currentVersion,
    hasExistingTags: tags.length > 0,
    bump,
    prerelease,
    explicitVersion,
    previousStableVersion,
  })
  const since = latestTag ?? 'the first commit'
  if (next === null) {
    log(`No release-worthy commits since ${since}.`)
    return 0
  }
  const tagExists = run('git', { allowFailure: true, quiet: true }, 'rev-parse', '-q', '--verify', `refs/tags/v${next}`) !== ''
  if (tagExists) {
    log(`Tag v${next} already exists: nothing to release.`)
    return 0
  }

  const changelog = renderChangelog(commits, { initial: tags.length === 0 })
  const branch = `release/v${next}`
  const title = `chore(release): v${next}`
  const open: ListedPr[] = JSON.parse(run('gh', { allowFailure: true }, 'pr', 'list', '--base', baseBranch, '--state', 'open', '--limit', '100', '--json', 'number,headRefName,title,body,url') || '[]')
  const mine = open.find(pr => pr.headRefName === branch)
  const superseded = open.filter(pr => pr.headRefName !== branch && pr.headRefName.startsWith('release/v'))
  // A superseded PR's notes carry over: the maintainer wrote them for this release.
  const existingBody = (mine ?? superseded[0])?.body

  if (dryRun) {
    const as = prerelease === undefined
      ? ''
      : ` as ${prerelease}`
    const action = mine === undefined
      ? 'Open'
      : 'Update'
    const target = mine === undefined
      ? ''
      : ` ${mine.url}`
    log(`Dry run: ${branch} bumps nsh.json ${currentVersion} → ${next} (${commits.length} conventional commits since ${since}, bump ${bump}${as}).`)
    log(`${action} the Draft PR "${title}" against ${baseBranch}.${target}`)
    log('')
    log(renderReleasePrBody({ version: next, changelog, existingBody }))
    return 0
  }

  git('config', 'user.name', BOT.name)
  git('config', 'user.email', BOT.email)
  git('checkout', '-B', branch, head)
  const bumped = bumpNshManifest(manifest, next)
  fs.writeFileSync('nsh.json', bumped)
  git('add', 'nsh.json')
  if (bumped !== manifest) {
    git('commit', '-m', title)
  }
  else if (tags.length === 0 && next === currentVersion) {
    // The first release of a repository: `nsh.json` already says the version, and
    // GitHub still needs a commit on the branch to open the PR that tags it.
    git('commit', '--allow-empty', '-m', title)
  }
  else {
    throw new Error(`nsh.json already says ${next}: nothing to commit on ${branch}.`)
  }
  git('push', '--force', 'origin', branch)

  const body = renderReleasePrBody({ version: next, changelog, existingBody })
  let url: string
  if (mine === undefined) {
    const created = run('gh', { input: body }, 'pr', 'create', '--draft', '--base', baseBranch, '--head', branch, '--title', title, '--body-file', '-')
    url = created.match(/https:\/\/github\.com\/\S+/)?.[0] ?? created
    log(`Opened ${url}`)
  }
  else {
    run('gh', { input: body }, 'pr', 'edit', String(mine.number), '--title', title, '--body-file', '-')
    url = mine.url
    log(`Updated ${url}`)
  }
  for (const pr of superseded)
    run('gh', { allowFailure: true }, 'pr', 'close', String(pr.number), '--comment', `Superseded by ${url} (\`v${next}\`).`)
  return 0
}

try {
  process.exitCode = main()
}
catch (error) {
  const message = error instanceof Error
    ? error.message
    : String(error)
  console.error(`release-pr: ${message}`)
  process.exitCode = 1
}
