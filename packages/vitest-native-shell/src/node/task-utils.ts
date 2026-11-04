// Task-tree utilities for rebuilding a Vitest task tree from the nsh run's
// results. `@vitest/runner/utils` is the published home of these in vitest 4
// (the same package `@cloudflare/vitest-pool-workers` builds on); only
// `convertTasksToEvents` is not in it and stays vendored here, with the pack
// and event shapes the pool protocol consumes.
export { calculateSuiteHash, createFileTask, generateHash } from '@vitest/runner/utils'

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
          events.push([task.id, 'test-prepare', undefined])
          ;(task.annotations ?? []).forEach((annotation: any) => {
            events.push([
              task.id,
              'test-annotation',
              { annotation },
            ])
          })
          ;(task.artifacts ?? []).forEach((artifact: any) => {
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
