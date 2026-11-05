// The pool worker of `@teages/vitest-native-shell`: an in-process stand-in for
// a Vitest worker (the template is vitest's own typecheck pool). One `run`
// request goes:
//
//   generate boot file → spawn `nsh test <boot> --junit <tmp>` → read the
//   result tree from the runner's marked stdout lines → rebuild Vitest's task
//   tree → report it over the pool's birpc channel (`onQueued` / `onCollected`
//   / `onTaskUpdate`) → answer `testfileFinished`.
//
// The JUnit report is the fallback channel: it is only parsed when no result
// payload arrived (the boot itself failed), and it is what decides between a
// passing run and a crash the runner could not report.
import type { TaskResult } from '@vitest/runner'
import { spawn } from 'node:child_process'
import { EventEmitter } from 'node:events'
import { readFile } from 'node:fs/promises'
import { relative, resolve } from 'node:path'
import { createBoot, removeBoot } from './boot.ts'
import { parseJunit } from './junit.ts'
import { calculateSuiteHash, convertTasksToEvents, createFileTask } from './task-utils.ts'

/** A request as `PoolRunner.send` delivers it (the pool runs in-process). */
interface WorkerRequest {
  __vitest_worker_request__: true
  type: 'start' | 'stop' | 'run' | 'collect' | 'cancel'
  context?: {
    files: { filepath: string, testNamePattern?: RegExp, testLocations?: number[] }[]
    // Vitest's `-t` also rides in the serialized config (a `configOverride`
    // merge); the pool worker runs in-process, so the RegExp survives.
    config?: { testNamePattern?: RegExp }
  }
}

interface WorkerResponse {
  __vitest_worker_response__: true
  type: 'started' | 'stopped' | 'testfileFinished'
  error?: unknown
  usedMemory?: number
}

/** The result tree the QuickJS runner reports (see `pool/worker/runner.ts`). */
interface ProjectedNode {
  type: 'test' | 'suite'
  name: string
  mode?: string
  filepath?: string
  result?: {
    state?: string
    duration?: number
    startTime?: number
    errors?: { name?: string, message?: string, stack?: string }[]
  }
  tasks?: ProjectedNode[]
}

interface CapturedLog {
  type: 'stdout' | 'stderr'
  content: string
  time: number
}

const MARKER = '__VITEST_RESULTS__'

/** Reassembles the runner's chunked, marked payload from a run's output. */
function extractPayload(output: string): { files: ProjectedNode[], logs?: CapturedLog[] } | undefined {
  const lines = output.split('\n')
  const begin = lines.findIndex(line => new RegExp(`^${MARKER}:BEGIN:(\\d+)$`).test(line))
  if (begin === -1)
    return undefined
  const end = lines.indexOf(`${MARKER}:END`, begin)
  if (end === -1)
    return undefined
  const chunks = new Map<number, string>()
  for (const line of lines.slice(begin + 1, end)) {
    const match = new RegExp(`^${MARKER}:(\\d+):([\\s\\S]*)$`).exec(line)
    if (match)
      chunks.set(Number(match[1]), match[2])
  }
  const beginMatch = new RegExp(`^${MARKER}:BEGIN:(\\d+)$`).exec(lines[begin])
  const count = Number(beginMatch?.[1] ?? 0)
  if (chunks.size !== count)
    return undefined
  try {
    return JSON.parse(Array.from({ length: count }, (_, i) => chunks.get(i) ?? '').join(''))
  }
  catch {
    return undefined
  }
}

function projectedError(error: { name?: string, message?: string, stack?: string }): Record<string, string> {
  const out: Record<string, string> = { name: error.name || 'Error', message: error.message || String(error) }
  if (error.stack)
    out.stack = error.stack
  return out
}

function projectedResult(node: ProjectedNode): Record<string, unknown> | undefined {
  const result = node.result
  if (result?.state) {
    return {
      state: result.state,
      duration: result.duration,
      startTime: result.startTime,
      ...(result.errors?.length
        ? {
            errors: result.errors.map(projectedError),
          }
        : {}),
    }
  }
  // Skipped and todo tests carry no result; anything else without one failed.
  const state = node.mode === 'skip' || node.mode === 'skipped'
    ? 'skip'
    : node.mode === 'todo'
      ? 'todo'
      : undefined
  return state
    ? { state }
    : {
        state: 'fail',
        errors: [
          { name: 'Error', message: 'the runner reported no result' },
        ],
      }
}

function testsOf(node: ProjectedNode): ProjectedNode[] {
  if (node.type === 'test')
    return [node]
  return (node.tasks ?? []).flatMap(testsOf)
}

function resultFor(node: ProjectedNode): Record<string, unknown> {
  const result = projectedResult(node)
  // Suites and files may carry no result: derive from their tests so reporters
  // (which read `state`/`duration` everywhere) see the same shapes Vitest's
  // runner writes.
  if (node.type === 'test')
    return result!
  const tests = testsOf(node)
  const duration = tests.reduce((sum, test) => sum + (test.result?.duration ?? 0), 0)
  if (result?.state === 'fail')
    return { ...result, duration }
  const states = tests.map(test => projectedResult(test)?.state as string)
  const state = states.length === 0
    ? node.mode === 'skip'
      ? 'skip'
      : 'pass'
    : states.every(s => s === 'skip' || s === 'todo')
      ? 'skip'
      : states.includes('fail')
        ? 'fail'
        : 'pass'
  return { state, duration }
}

/** Rebuilds Vitest's task tree for one file from the runner's projection. */
function buildFileTask(projected: ProjectedNode, root: string, projectName: string, pool: string): any {
  const filepath = resolve(root, projected.filepath ?? '')
  const file = createFileTask(filepath, root, projectName, pool, 'client')
  file.mode = 'run'
  // The projection carries the same shape Vitest's runner writes; the tree
  // rebuild is the interop boundary (see `buildSuite` below).
  file.result = resultFor(projected) as unknown as TaskResult
  const buildSuite = (node: ProjectedNode, parent: any): any => {
    if (node.type === 'test') {
      return {
        type: 'test',
        id: '',
        name: node.name,
        mode: node.mode === 'skipped'
          ? 'skip'
          : node.mode ?? 'run',
        suite: parent,
        file,
        result: resultFor(node),
        annotations: [],
        artifacts: [],
        benchmarks: [],
      }
    }
    const suite = {
      type: 'suite',
      id: '',
      name: node.name,
      mode: node.mode === 'skipped'
        ? 'skip'
        : node.mode ?? 'run',
      suite: parent,
      file,
      tasks: [] as any[],
      result: resultFor(node),
    }
    suite.tasks = (node.tasks ?? []).map(child => buildSuite(child, suite))
    return suite
  }
  file.tasks = (projected.tasks ?? []).map(child => buildSuite(child, file))
  calculateSuiteHash(file)
  return file
}

/** A file task that failed outside the tests: the boot itself did not report. */
function failedFileTask(filepath: string, root: string, projectName: string, pool: string, message: string, stack?: string): any {
  const file = createFileTask(resolve(root, filepath), root, projectName, pool, 'client')
  file.mode = 'run'
  file.result = {
    state: 'fail',
    errors: [
      {
        name: 'Error',
        message,
        ...(stack
          ? { stack }
          : {}),
      },
    ],
  }
  return file
}

export interface PoolWorkerOptions {
  project: { name?: string }
}

export class NshPoolWorker {
  readonly name = 'nsh'
  private readonly emitter = new EventEmitter()
  private readonly root: string
  private readonly projectName: string
  private readonly nshCommand: string
  private readonly timeoutMs: number
  private seq = 0
  private child: ReturnType<typeof spawn> | undefined
  private testNamePattern: RegExp | undefined
  /** Boots this worker generated and has not removed yet (see `stop()`). */
  private boots = new Set<string>()

  constructor(options: PoolWorkerOptions & { root: string, nshCommand?: string, timeoutMs?: number }) {
    this.root = resolve(options.root)
    this.projectName = options.project?.name ?? ''
    this.nshCommand = options.nshCommand ?? 'nsh'
    this.timeoutMs = options.timeoutMs ?? 600_000
  }

  async start(): Promise<void> {}
  async stop(): Promise<void> {
    this.child?.kill()
    // This worker's own boots (a run may have been cancelled or crashed):
    // removed by path, never by scanning the directory — under Vitest's
    // default isolation a worker stops while other workers are mid-run, and
    // a scan would delete the boots their `nsh test` processes are reading.
    // A hard kill of the CLI itself can still leak one; `.gitignore` covers it.
    const pending = [...this.boots]
    this.boots.clear()
    await Promise.all(pending.map(boot => removeBoot(boot).catch(() => {})))
  }

  canReuse(): boolean {
    return true
  }

  deserialize(data: unknown): unknown {
    return data
  }

  on(event: string, callback: (...args: any[]) => void): void {
    this.emitter.on(event, callback)
  }

  off(event: string, callback: (...args: any[]) => void): void {
    this.emitter.off(event, callback)
  }

  /** Requests in; responses and RPC events out (see the pool protocol). */
  send(message: WorkerRequest): void {
    this.handle(message)
      .then((response) => {
        if (response)
          this.emitter.emit('message', response)
      })
      .catch((error) => {
        if (message.type === 'run' || message.type === 'collect') {
          this.emitter.emit('message', {
            __vitest_worker_response__: true,
            type: 'testfileFinished',
            error: { name: 'Error', message: error?.message ?? String(error), stack: error?.stack },
          } satisfies WorkerResponse)
        }
      })
  }

  private rpc(method: string, args: unknown[]): void {
    // A birpc frame without `i` is fire-and-forget: `PoolRunner` routes it to
    // the CLI side's `createMethodsRPC` handlers.
    this.emitter.emit('message', { m: method, a: args, t: 'q' })
  }

  private async handle(message: WorkerRequest): Promise<WorkerResponse | undefined> {
    if (message?.__vitest_worker_request__ !== true)
      return undefined // e.g. birpc response frames
    switch (message.type) {
      case 'start':
        // Vitest's `-t` rides in the serialized config (a `configOverride`
        // merge), not in the files: keep it for the runs that follow.
        this.testNamePattern = message.context?.config?.testNamePattern
        return { __vitest_worker_response__: true, type: 'started' }
      case 'stop':
        await this.stop()
        return { __vitest_worker_response__: true, type: 'stopped' }
      case 'cancel':
        this.child?.kill('SIGTERM')
        return undefined
      case 'run':
      case 'collect':
        // `collect` (vitest list) runs the tests too: nsh has no collect-only mode.
        return this.run(message)
    }
  }

  private async run(message: WorkerRequest): Promise<WorkerResponse> {
    const files = message.context?.files ?? []
    const pattern = files.find(file => file.testNamePattern)?.testNamePattern
      ?? this.testNamePattern
    // Unique per request: concurrent workers never share a boot file.
    const boot = await createBoot(this.root, files.map(file => file.filepath), {
      testNamePattern: pattern
        ? { source: pattern.source, flags: pattern.flags }
        : undefined,
      salt: String(this.seq++),
    })
    const xmlPath = `${boot}.xml`
    this.boots.add(boot)
    try {
      const { stdout, stderr, code } = await this.spawnNsh(boot, xmlPath)
      // nsh writes the VM's `console.log` to stderr (its tally too): the
      // markers survive either stream, so search the combination.
      const payload = extractPayload(`${stdout}\n${stderr}`)
      if (payload) {
        this.report(payload, files)
        return { __vitest_worker_response__: true, type: 'testfileFinished' }
      }
      // The boot crashed before reporting (import error, TLA throw): the junit
      // report carries an `<error>` case with what nsh printed.
      const junit = parseJunit(await readFile(xmlPath, 'utf-8').catch(() => ''))
      const errorCase = junit.suites.flatMap(suite => suite.cases).find(c => c.status === 'error')
      const messageText = errorCase?.text || errorCase?.message || (stderr.trim()
        ? stderr.trim().split('\n').slice(-5).join('\n')
        : `nsh test exited with ${code}`)
      const built = files.map(file =>
        failedFileTask(file.filepath, this.root, this.projectName, this.name, messageText, errorCase
          ? undefined
          : stderr.trim()),
      )
      this.emitTasks(built)
      return { __vitest_worker_response__: true, type: 'testfileFinished' }
    }
    finally {
      await removeBoot(boot)
      this.boots.delete(boot)
    }
  }

  private spawnNsh(bootPath: string, xmlPath: string): Promise<{ stdout: string, stderr: string, code: number | null }> {
    const bootArg = relative(this.root, bootPath)
    return new Promise((resolvePromise, rejectPromise) => {
      const child = spawn(this.nshCommand, ['test', bootArg, '--junit', xmlPath], {
        cwd: this.root,
        env: process.env,
      })
      this.child = child
      let stdout = ''
      let stderr = ''
      const timer = setTimeout(() => child.kill('SIGKILL'), this.timeoutMs)
      child.stdout?.on('data', chunk => (stdout += chunk))
      child.stderr?.on('data', chunk => (stderr += chunk))
      child.on('error', (error) => {
        clearTimeout(timer)
        rejectPromise(new Error(`could not start ${this.nshCommand}: ${error.message}`))
      })
      child.on('close', (code) => {
        clearTimeout(timer)
        this.child = undefined
        resolvePromise({ stdout, stderr, code })
      })
    })
  }

  /** Rebuilds the task trees and reports them the way a Vitest worker would. */
  private report(payload: { files: ProjectedNode[], logs?: CapturedLog[] }, files: { filepath: string }[]): void {
    const built = payload.files.length
      ? payload.files.map(projected => buildFileTask(projected, this.root, this.projectName, this.name))
      : files.map(file => failedFileTask(file.filepath, this.root, this.projectName, this.name, 'the runner reported no files'))
    this.emitTasks(built)
    // The tests' console output, in the reporters' own channel (no taskId:
    // it is a batch, so it is not attributed to individual tests).
    for (const log of payload.logs ?? []) {
      this.rpc('onUserConsoleLog', [
        {
          content: log.content,
          type: log.type,
          time: log.time,
          size: log.content.length,
        },
      ])
    }
  }

  private emitTasks(built: any[]): void {
    for (const file of built) this.rpc('onQueued', [file])
    this.rpc('onCollected', [built])
    const packs: any[][] = []
    const events: any[][] = []
    for (const file of built) {
      const converted = convertTasksToEvents(file)
      packs.push(...converted.packs)
      events.push(...converted.events)
    }
    this.rpc('onTaskUpdate', [packs, events])
  }
}
