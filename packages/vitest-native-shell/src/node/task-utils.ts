// Task-tree utilities, vendored from vitest 5.1.0 (`vitest/dist/task-utils.js`).
// The file is not in vitest's `exports` map, and the pool needs exactly these
// pure functions to rebuild a task tree from the nsh run's results. If a
// vitest upgrade changes them, diff against `node_modules/vitest/dist/task-utils.js`.
import { relative } from 'node:path'

/** Generate a (stable, short) hash string for ids. */
export function generateHash(str: string): string {
  let hash = 0
  if (str.length === 0)
    return `${hash}`
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = (hash << 5) - hash + char
    hash = hash & hash
  }
  return `${hash}`
}

/** Unique ID for a file: root-relative, so it is stable across machines. */
export function generateFileHash(file: string, projectName: string | undefined, meta?: Record<string, any>): string {
  return generateHash([
    file,
    projectName || '',
    meta?.typecheck ? '__typecheck__' : '',
    meta?.__vitest_label__ || '',
  ].join('\0'))
}

/** A File task: the root of one test module's task tree. */
export function createFileTask(
  filepath: string,
  root: string,
  projectName: string | undefined,
  pool?: string,
  viteEnvironment?: string,
  meta?: Record<string, any>,
): any {
  const path = relative(root, filepath)
  const file: any = {
    id: generateFileHash(path, projectName, meta),
    name: path,
    fullName: path,
    type: 'suite',
    mode: 'queued',
    filepath,
    tasks: [],
    meta: Object.assign(Object.create(null), meta),
    projectName,
    file: undefined,
    pool,
    viteEnvironment,
    concurrencyId: 0,
    workerId: 0,
  }
  file.file = file
  return file
}

/** Gives every task in the tree an id derived from its parent's. */
export function calculateSuiteHash(parent: any): void {
  parent.tasks.forEach((t: any, idx: number) => {
    t.id = `${parent.id}_${idx}`
    if (t.type === 'suite')
      calculateSuiteHash(t)
  })
}

/**
 * Walks a finished File task and produces the packs (`[id, result, meta]`) and
 * lifecycle events the Vitest CLI consumes through `onTaskUpdate`.
 */
export function convertTasksToEvents(file: any, onTask?: (task: any) => void): { packs: any[][], events: any[][] } {
  const packs: any[][] = []
  const events: any[][] = []
  function visit(suite: any) {
    onTask?.(suite)
    packs.push([suite.id, suite.result, suite.meta])
    events.push([suite.id, 'suite-prepare', undefined])
    suite.tasks.forEach((task: any) => {
      if (task.type === 'suite') {
        visit(task)
      }
      else {
        onTask?.(task)
        if (suite.mode !== 'skip' && suite.mode !== 'todo') {
          packs.push([task.id, task.result, task.meta])
          events.push([task.id, 'test-prepare', undefined]);
          (task.annotations ?? []).forEach((annotation: any) => {
            events.push([
              task.id,
              'test-annotation',
              { annotation },
            ])
          });
          (task.artifacts ?? []).forEach((artifact: any) => {
            events.push([
              task.id,
              'test-artifact',
              { artifact },
            ])
          })
          events.push([task.id, 'test-finished', undefined])
        }
      }
    })
    events.push([suite.id, 'suite-finished', undefined])
  }
  visit(file)
  return { packs, events }
}
