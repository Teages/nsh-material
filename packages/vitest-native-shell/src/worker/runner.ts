// Vitest's runner, hosted in `nsh test`'s QuickJS VM — the worker side of the
// `@teages/vitest-native-shell` pool (see `../node/index.ts` for the Node side).
//
// The generated boot file (`__vitest_boot_<hash>.test.ts` in the app root)
// imports this module and calls `startBoot` with the specs the Vitest CLI
// asked for. This module then:
// - installs the worker state Vitest's runner expects (`globalThis.__vitest_worker__`),
// - runs the specs with Vitest's own `TestRunner` + `startTests`,
// - reports the result tree to the pool over stdout (chunked, marked lines —
//   the same channel `nsh test` itself prints to; the pool filters by marker),
// - declares one `nsh test` per spec, so a bare `nsh test <boot>` still shows
//   per-spec verdicts and `nsh test`'s exit code carries Vitest's verdict.
//
// Everything here runs inside nsh: no Node — module loading uses the chunks
// `nsh`'s bundler makes for each `import()` (what a Vitest worker's module
// runner fetches from the Vite server). Vitest's runner chunk is injected by
// the boot (see `../node/boot.ts`): this VM cannot resolve modules at runtime
// and no vitest export carries `startTests` publicly.
import { test } from 'nsh/test'
import { TestRunner } from 'vitest'

/**
 * The snapshots' environment. Inline snapshots compare against the text in the
 * test file, so they need no file; `toMatchSnapshot()` would need `fs/promises`
 * behind the `fs` capability (`nsh.json` `capabilities`). In memory until then.
 */
const snapshots = (() => {
  const files = new Map<string, string>()
  return {
    getVersion: () => '1',
    getHeader: () => '// Snapshot v1',
    resolvePath: (filepath: string) => `${filepath}.snap`,
    resolveRawPath: (testPath: string, rawPath: string) => rawPath,
    readSnapshotFile: async (path: string) => files.get(path) ?? null,
    saveSnapshotFile: async (path: string, text: string) => void files.set(path, text),
    removeSnapshotFile: async (path: string) => void files.delete(path),
    prepareDirectory: async (_path: string) => {},
  }
})()

/** The configuration the runner reads, of Vitest's (`ResolvedConfig`'s names). */
function workerConfig(root: string, name: string) {
  return {
    root,
    name,
    environment: 'node',
    includeTaskLocation: false,
    passWithNoTests: false,
    maxConcurrency: 5,
    sequence: { shuffle: false, hooks: 'stack' },
    setupFiles: [],
    tags: [],
    _diffOptions: {},
    snapshotOptions: { snapshotEnvironment: snapshots, updateSnapshot: 'none' },
    fakeTimers: {},
    testTimeout: 30000,
    hookTimeout: 10000,
    teardownTimeout: 10000,
    logHeapUsage: false,
    experimental: {
      viteModuleRunner: true,
      traceTimeline: false,
      importDurations: { limit: 0 },
    },
    expect: { requireAssertions: false },
    benchmark: { enabled: false },
    deps: { moduleDirectories: [] },
  }
}

/** A result as the pool rebuilds it: plain, JSON-safe fields only. */
interface ProjectedResult {
  state?: string
  duration?: number
  startTime?: number
  errors?: { name?: string, message?: string, stack?: string }[]
}

function projectResult(result: any): ProjectedResult | undefined {
  if (!result)
    return undefined
  return {
    state: result.state,
    duration: result.duration,
    startTime: result.startTime,
    errors: (result.errors ?? []).map((e: any) => ({
      name: e.name,
      message: e.message,
      stack: typeof e.stack === 'string'
        ? e.stack
        : undefined,
    })),
  }
}

/** The result tree, projected: the pool rebuilds Vitest's task tree from it. */
function projectTask(task: any): any {
  const base = {
    type: task.type,
    name: task.name,
    mode: task.mode,
    result: projectResult(task.result),
  }
  if (task.type === 'suite') {
    return {
      ...base,
      tasks: (task.tasks ?? []).map(projectTask),
    }
  }
  return base
}

/** The stdout channel to the pool: marked, chunked, one `console.log` per line. */
const MARKER = '__VITEST_RESULTS__'
// Captured before anything patches `console`: the payload goes out on the raw
// channel even while the tests' own output is being recorded.
const rawLog = console.log.bind(console)
function emitPayload(payload: unknown) {
  const json = JSON.stringify(payload)
  const chunks = json.match(/[\s\S]{1,4000}/g) ?? []
  rawLog(`${MARKER}:BEGIN:${chunks.length}`)
  for (let i = 0; i < chunks.length; i++) rawLog(`${MARKER}:${i}:${chunks[i]}`)
  rawLog(`${MARKER}:END`)
}

/** A test's `console.*` line, as the pool forwards it to Vitest's reporters. */
interface CapturedLog {
  type: 'stdout' | 'stderr'
  content: string
  time: number
}

const LOG_LIMIT = 1000

/**
 * Records the tests' `console.*` output instead of printing it (the pool
 * forwards it through Vitest's `onUserConsoleLog`, so it shows up once, in the
 * report — not interleaved with the runner's own channel).
 */
function captureConsole(): { logs: CapturedLog[], restore: () => void } {
  const logs: CapturedLog[] = []
  const original = {
    log: console.log,
    info: console.info,
    debug: console.debug,
    warn: console.warn,
    error: console.error,
  }
  const format = (value: unknown): string => {
    if (typeof value === 'string')
      return value
    try {
      return JSON.stringify(value)
    }
    catch {
      return String(value)
    }
  }
  const record = (type: 'stdout' | 'stderr') => (...args: unknown[]) => {
    if (logs.length < LOG_LIMIT) {
      logs.push({
        type,
        content: args.map(format).join(' '),
        time: Date.now(),
      })
    }
  }
  console.log = record('stdout')
  console.info = record('stdout')
  console.debug = record('stdout')
  console.warn = record('stderr')
  console.error = record('stderr')
  return {
    logs,
    restore: () => Object.assign(console, original),
  }
}

/** Per-spec verdict lines, for `nsh test`'s output and the junit fallback. */
function specLines(file: any): { ok: boolean, lines: string[] } {
  const lines: string[] = []
  let ok = true
  const walk = (task: any, path: string[]) => {
    const names = task.name
      ? [...path, task.name]
      : path
    if (task.type === 'test') {
      const state = task.result?.state ?? task.mode
      const errors = (task.result?.errors ?? []).map((e: any) => e.message).join('; ')
      if (state !== 'pass' && state !== 'skip' && state !== 'skipped' && state !== 'todo')
        ok = false
      const mark = state === 'pass'
        ? '✓'
        : state === 'fail'
          ? '✗'
          : '-'
      lines.push(`${mark} ${names.join(' › ')}${errors
        ? `: ${errors}`
        : ''}`)
    }
    for (const child of task.tasks ?? []) walk(child, names)
  }
  walk(file, [])
  return { ok, lines }
}

export interface StartBootOptions {
  /** Vitest's `-t`: only tests whose full name matches run (`testNamePattern`). */
  testNamePattern?: { source: string, flags: string }
  /**
   * Vitest's internal runner chunk (`dist/chunks/run.*.js`, its `s` export is
   * `startTests` — minified names, no public export carries it). Discovered by
   * the Node-side boot generator, which imports it here and passes the module;
   * this VM cannot resolve modules at runtime.
   */
  runChunk: unknown
}

/**
 * Runs `specs` with Vitest's own runner, in this VM, and reports to the pool.
 * `specs` maps a root-relative path to the loader importing its chunk — `nsh`'s
 * bundler makes one per `import()` it sees, so the generated boot names them
 * (a Vitest worker's module runner asks the Vite server instead).
 *
 * Awaited at the boot file's top level, before `nsh test`'s entry calls `run()`:
 * the `test` declarations below must exist by then.
 */
export async function startBoot(
  specs: Record<string, () => Promise<unknown>>,
  options: StartBootOptions,
): Promise<void> {
  const { testNamePattern, runChunk } = options
  const startTests = (runChunk as { s?: unknown }).s
  if (typeof startTests !== 'function') {
    throw new TypeError(
      'the injected vitest runner chunk has no `s` (startTests) export'
      + ' — vitest\'s internals changed; revisit @teages/vitest-native-shell (see its README)',
    )
  }
  const names = Object.keys(specs)
  const config = workerConfig('.', 'nsh')
  const global = globalThis as any
  global.__vitest_worker__ = {
    config,
    environment: {
      name: 'node',
      viteEnvironment: 'client',
      setup: async () => {},
      teardown: async () => {},
    },
    rpc: {
      onTaskUpdate: async () => {},
      snapshotSaved: async () => {},
      resolveSnapshotPath: (p: string) => snapshots.resolvePath(p),
    },
    pool: 'nsh',
    ctx: { concurrencyId: 0, workerId: 0, pool: 'nsh' },
    filepath: names[0],
    current: undefined,
    onCancel: () => {},
    onCleanup: () => {},
    invalidates: new Map(),
    moduleCache: new Map(),
    providedContext: {},
    dependencies: new Set<string>(),
    durations: { fetch: 0, import: 0 },
  }

  const runner: any = new TestRunner(config as any)
  runner.moduleRunner = {
    import: (filepath: string) => {
      const load = specs[filepath]
      if (!load)
        throw new Error(`no loader for ${filepath}`)
      return load()
    },
  }
  runner._otel = {
    $: (_name: any, attributes: any, callback: any) =>
      typeof attributes === 'function'
        ? attributes()
        : callback(),
  }

  const pattern = testNamePattern
    ? new RegExp(testNamePattern.source, testNamePattern.flags)
    : undefined

  const { logs, restore } = captureConsole()
  let files: any[] = []
  let bootError: unknown
  try {
    files = await startTests(
      names.map(filepath => ({ filepath, testNamePattern: pattern })),
      runner,
    )
  }
  catch (error) {
    bootError = error
  }
  finally {
    restore()
  }

  emitPayload({
    files: files.map(file => ({
      ...projectTask(file),
      filepath: file.filepath,
    })),
    logs,
  })

  // One `nsh test` per spec: its verdict and its failures only — what a bare
  // `nsh test <boot>` shows, and the junit fallback reads.
  for (const name of names) {
    const file = files.find(file => file.filepath === name)
    if (bootError !== undefined && !file) {
      test(name, () => {
        throw bootError instanceof Error
          ? bootError
          : new Error(String(bootError))
      })
      continue
    }
    if (!file) {
      test(name, () => {
        throw new Error('Vitest collected no such file')
      })
      continue
    }
    const { ok, lines } = specLines(file)
    if (ok) {
      test(name, () => {})
    }
    else {
      const failed = lines.filter(line => line.startsWith('✗'))
      test(name, () => {
        throw new Error(`${failed.length} test(s) failed\n${failed.join('\n')}`)
      })
    }
  }
}
