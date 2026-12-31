// Runs the Playwright suite the way CI does (CI=1, 2 workers) while busy-looping extra processes keep the CPU busy.
// Usage: node scripts/e2e-under-load.mjs [playwright args...]
// Load processes are started here and stopped here; nothing else on the machine is touched.
import { spawn, spawnSync } from 'node:child_process'
import os from 'node:os'

const hogs = Array.from({ length: Math.max(2, os.cpus().length * 2) }, () =>
  spawn('node', ['-e', 'for(;;){}'], { stdio: 'ignore' }),
)

const stop = () => {
  for (const hog of hogs) hog.kill()
}
process.on('exit', stop)
process.on('SIGINT', () => process.exit(130))

const result = spawnSync('pnpm', ['exec', 'playwright', 'test', ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, CI: '1' },
})
stop()
process.exit(result.status ?? 1)
