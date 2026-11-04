#!/usr/bin/env node
/**
 * test-par.mts — parallel test runner for this app.
 *
 * `nsh test` runs test files strictly one after another (serial loop in
 * nsh-cli/src/test.rs), which leaves most of this machine's cores idle.
 * This script instead runs one `nsh test <file>` process per test file,
 * N processes at a time. Files are independent (each test opens its own
 * engine; bundling happens in memory; generated entries under .nsh/test
 * are named after the test file), so this is safe.
 *
 * Usage:
 *   node tools/test-par.mts [JOBS]
 *   node tools/test-par.mts --filter NAME [JOBS]
 *   NSH_TEST_JOBS=16 node tools/test-par.mts
 *
 * Measured on this machine (10 cores), whole suite (115 files, 1072 tests):
 *   tools/test-par.mts      ~21s  (default = min(16, 1.6 × cores))
 *   tools/test-par.mts 8    ~39s
 *   bare `nsh test`         runs the same files serially and is much slower
 *
 * REDUCED MOTION IS NOT A TEST ACCELERATOR (measured 2026-11-04): a dialog's
 * open/close cycles cost 4.6-4.7 s with motion and 4.6-4.7 s with
 * `open(..., { reducedMotion: true })` (and a fully snapped scrim), versus
 * 4.4 s for the same steps over a plain conditional View — the fixed quiet
 * window below dominates every step. The suite therefore keeps motion ON
 * (which the component tests need anyway: exits that wait for a spring gate
 * unmounting); reduced motion has its own coverage in
 * tests/library-reduced-motion.test.tsx, the family suites and the policy
 * unit tests in tests/foundation/motion.test.tsx.
 *
 * Both lanes are mostly *waiting*, so jobs above the core count pay off: the
 * suite needs ~67s of CPU but ~300s of wall time per lane (each of the ~2000
 * settling steps waits the engine's 100 ms quiet window, see below). Do not go
 * past ~1.6 × cores: the quiet window is a wall-clock check, and under CPU
 * starvation a step can time out before the app's next batch arrives (a
 * 24-job run on 10 cores flaked once in a dark-scheme color assertion).
 *
 * Tests open their app on the manual clock (`open(..., { clock: {} })`), so
 * animations advance as fast as their frames render instead of at a real
 * 60 Hz: a press costs ~115 ms (100 ms quiet + work) instead of ~400 ms, and
 * the suite's CPU drops from ~360 s to ~65 s. Only the driver's quiet window
 * (QUIET = 100 ms in nsh-testing) stays real time.
 *
 * Logs per file land in artifacts/test-par/ (gitignored). NOT under .nsh/:
 * every `nsh test` process refreshes that generated directory, so concurrent
 * jobs would delete each other's logs mid-run — which silently dropped the
 * "ok" lines of 7 of the then-current files and made the summary undercount
 * (2026-10-31).
 */
import { spawn } from 'node:child_process'
import { closeSync, mkdirSync, openSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
process.chdir(ROOT)

// 1.6 × cores, capped at 16: see the header for why the cap exists.
const DEFAULT_JOBS = Math.min(16, Math.max(4, Math.round(availableParallelism() * 1.6)))

const args = process.argv.slice(2)
let jobs = Number(process.env.NSH_TEST_JOBS ?? DEFAULT_JOBS)
let filter = ''
for (let i = 0; i < args.length; i++) {
  const a = args[i]
  if (a === '--filter') {
    filter = args[++i] ?? ''
    if (!filter) {
      console.error('--filter requires a value')
      process.exit(2)
    }
  }
  else if (/^\d+$/.test(a)) {
    jobs = Number(a)
  }
  else {
    console.error(`unknown option: ${a}`)
    process.exit(2)
  }
}
if (!Number.isFinite(jobs) || jobs < 1) {
  console.error(`invalid jobs: ${jobs}`)
  process.exit(2)
}

const LOGS = 'artifacts/test-par'
rmSync(LOGS, { recursive: true, force: true })
mkdirSync(LOGS, { recursive: true })

// Same discovery rules as `nsh test`: skip hidden dirs, node_modules,
// target; *.test.ts / *.test.tsx only. Order biggest-first so the long
// files start early and no lane finishes with two heavy stragglers.
function discover(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'target')
      continue
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...discover(full))
    }
    else if (/\.test\.tsx?$/.test(entry.name)) {
      out.push(full)
    }
  }
  return out
}

const files = discover(ROOT)
  .map(f => ({
    file: relative(ROOT, f),
    size: statSync(f).size,
  }))
  .sort((a, b) => b.size - a.size)
  .map(({ file }) => file)

if (files.length === 0) {
  console.error('no test files found')
  process.exit(1)
}

console.log(`Running ${files.length} test files, ${jobs} at a time (logs in ${LOGS}/)...`)
const start = Date.now()

function logPathFor(file: string): string {
  return join(LOGS, `${file.replaceAll('/', '_')}.log`)
}

function runOne(file: string): Promise<{ file: string, ok: boolean, line: string }> {
  return new Promise((resolve) => {
    const logPath = logPathFor(file)
    const fd = openSync(logPath, 'w')
    const nshArgs = filter
      ? ['test', '--filter', filter, file]
      : ['test', file]
    const child = spawn('nsh', nshArgs, {
      stdio: ['ignore', fd, fd],
    })
    const done = () => closeSync(fd)
    child.on('error', () => {
      done()
      resolve({ file, ok: false, line: '' })
    })
    child.on('close', (code) => {
      done()
      let line = ''
      try {
        const lines = readFileSync(logPath, 'utf8').trimEnd().split('\n')
        line = lines.at(-1) ?? ''
      }
      catch { /* log missing */ }
      resolve({ file, ok: code === 0, line })
    })
  })
}

// Simple concurrency pool.
const results: Array<{ file: string, ok: boolean, line: string }> = []
let next = 0
async function worker(): Promise<void> {
  while (next < files.length) {
    const file = files[next++]
    const r = await runOne(file)
    results.push(r)
    console.log(r.ok
      ? `  ok   ${file}  ${r.line || '(log missing, exit 0)'}`
      : `  FAIL ${file}`)
  }
}
await Promise.all(Array.from({
  length: Math.min(jobs, files.length),
}, worker))

results.sort((a, b) => a.file.localeCompare(b.file))
const passed = results.filter(r => r.ok).length
const failed = results.length - passed

console.log('----------------------------------------')
console.log(`${passed} files passed, ${failed} files failed, ${Math.round((Date.now() - start) / 1000)}s total (nsh test runs serially)`)

if (failed > 0) {
  console.log()
  console.log('Failures:')
  for (const r of results.filter(r => !r.ok)) {
    console.log(`--- ${r.file}`)
    try {
      const hits = readFileSync(logPathFor(r.file), 'utf8')
        .split('\n')
        .filter(l => /^✗|expected|error|panicked/.test(l))
        .slice(0, 15)
      for (const h of hits) console.log(h)
    }
    catch { /* log missing */ }
  }
  process.exit(1)
}
