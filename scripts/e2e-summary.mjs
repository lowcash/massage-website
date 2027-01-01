import { appendFileSync } from 'node:fs'
import { relative } from 'node:path'

// Playwright reporter: writes a short E2E result block to the GitHub Actions run summary.
// Does nothing outside GitHub Actions (GITHUB_STEP_SUMMARY unset).
export default class E2ESummaryReporter {
  constructor() {
    this.tests = new Map()
    this.rootDir = process.cwd()
  }

  onBegin(config) {
    this.rootDir = config.rootDir || process.cwd()
  }

  onTestEnd(test) {
    this.tests.set(test.id, test)
  }

  onEnd() {
    const summaryPath = process.env.GITHUB_STEP_SUMMARY
    if (!summaryPath) return

    const counts = { passed: 0, failed: 0, flaky: 0, skipped: 0 }
    const failed = []
    for (const test of this.tests.values()) {
      const outcome = test.outcome()
      if (outcome === 'flaky') counts.flaky++
      else if (outcome === 'skipped') counts.skipped++
      else if (outcome === 'expected') counts.passed++
      else {
        counts.failed++
        const project = test.parent.project()?.name ?? 'default'
        const file = relative(this.rootDir, test.location.file)
        failed.push(`- [${project}] ${file}:${test.location.line} › ${test.titlePath().slice(3).join(' › ')}`)
      }
    }

    const lines = [
      '## E2E (Playwright)',
      '',
      `✅ ${counts.passed} passed · ❌ ${counts.failed} failed · ${counts.flaky} flaky · ${counts.skipped} skipped`,
    ]
    if (failed.length) lines.push('', ...failed)
    appendFileSync(summaryPath, lines.join('\n') + '\n')
  }

  printsToStdio() {
    return false
  }
}
