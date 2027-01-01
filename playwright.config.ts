import { defineConfig, devices } from '@playwright/test'

// The admin tests write to Redis, so the suite brings its own throwaway one. Only an explicit local E2E_REDIS_URL
// (CI's service container) replaces it; REDIS_URL and AUTH_* from the shell or .env.local are never used.
const ownRedis = !process.env.E2E_REDIS_URL
const E2E_REDIS_PORT = 6397
const redisUrl = (process.env.E2E_REDIS_URL ||= `redis://127.0.0.1:${E2E_REDIS_PORT}`)
if (!/^redis:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?$/.test(redisUrl)) {
  throw new Error('E2E_REDIS_URL must point at a local throwaway Redis')
}
const adminUser = (process.env.E2E_ADMIN_USER ||= 'admin')
const adminPassword = (process.env.E2E_ADMIN_PASSWORD ||= 'local-e2e-password')

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  retries: 0,
  // scroll positions are measured: on a shared, busy machine more browsers at once make them late
  workers: 2,
  reporter: [['list'], ['./scripts/e2e-summary.mjs']],
  use: {
    baseURL: 'http://127.0.0.1:3100',
    trace: 'on-first-retry',
  },
  webServer: [
    // Servers start in order: Redis has to be up before the site is built against it.
    ...(ownRedis
      ? [
          {
            command: `redis-server --bind 127.0.0.1 --port ${E2E_REDIS_PORT} --save '' --appendonly no`,
            port: E2E_REDIS_PORT,
            reuseExistingServer: false,
          },
        ]
      : []),
    {
      command: 'pnpm run build && pnpm run preview:e2e',
      url: 'http://127.0.0.1:3100',
      // Never reuse: a server started by hand could be connected to another Redis.
      reuseExistingServer: false,
      stdout: 'ignore',
      stderr: 'pipe',
      timeout: 240000,
      env: {
        SITE_ENV: 'production',
        REDIS_URL: redisUrl,
        AUTH_USERNAME: adminUser,
        AUTH_PASSWORD: adminPassword,
        JWT_SECRET: process.env.JWT_SECRET || 'local-e2e-jwt-secret-at-least-32-characters',
      },
    },
    {
      // Demo calendar build (own distDir): Redis points at a dead port on purpose, so the demo spec also proves that
      // demo mode neither needs nor touches Redis.
      command: 'pnpm run build && pnpm exec next start --hostname 127.0.0.1 --port 3140',
      url: 'http://127.0.0.1:3140',
      reuseExistingServer: !process.env.CI,
      stdout: 'ignore',
      stderr: 'pipe',
      timeout: 240000,
      env: {
        NEXT_DIST_DIR: '.next-demo',
        SITE_ENV: 'production',
        DEMO_CALENDAR: '1',
        REDIS_URL: 'redis://127.0.0.1:1',
        AUTH_USERNAME: 'demo',
        AUTH_PASSWORD: 'demo-not-used-in-this-spec',
        JWT_SECRET: 'demo-secret-not-used-in-this-spec',
      },
    },
  ],
  projects: [
    {
      name: 'desktop-chrome',
      use: { ...devices['Desktop Chrome'] },
      testIgnore: ['**/*.mobile.spec.ts', '**/demo-*.spec.ts'],
    },
    {
      name: 'mobile-safari',
      use: { ...devices['iPhone 14'] },
      testIgnore: ['**/*.desktop.spec.ts', '**/demo-*.spec.ts', '**/admin.spec.ts'],
    },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 7'] },
      testIgnore: ['**/*.desktop.spec.ts', '**/demo-*.spec.ts', '**/admin.spec.ts'],
    },
    {
      name: 'demo-chrome',
      use: { ...devices['Desktop Chrome'], baseURL: 'http://127.0.0.1:3140' },
      testMatch: ['**/demo-*.spec.ts'],
    },
  ],
})
