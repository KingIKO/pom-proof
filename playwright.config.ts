import { defineConfig, devices } from '@playwright/test';

// Port 4405 belongs to the test suites part (Phase 1 brief). Preview serves the real build, never dev.
// Time budget: the whole run, build included, under 3 minutes on the 16-core desktop at the default
// 8 workers; each test under 10 s except the Python ones, which may load Pyodide twice (about 10 s
// measured 2026-11-26 on a fully loaded machine). Unit tests stay under 1 s each.
const port = 4405;
// BASE_URL points the run at an already running site, such as the live one
// (BASE_URL=https://kingiko.github.io/pom-proof/ npx playwright test tests/e2e/smoke.spec.ts); then no
// local server is built or started.
const external = process.env.BASE_URL?.trim();
const baseURL = external ? external.replace(/\/?$/, '/') : `http://localhost:${port}/pom-proof/`;
const ci = Boolean(process.env.CI);

// --ignore-lock: Astro 7 refuses a second preview in one project (other parts preview their own
// builds here) and, when it detects an agent, moves preview to the background, where Playwright
// would lose the process. The flag keeps this server in the foreground beside the others.
const preview = `npx astro preview --port ${port} --ignore-lock`;
// Always build fresh: five parts share this checkout, so a running preview may be stale.
// Default 60 s start timeout kept: the build measured 3.5 s on 2026-11-26 (16-core desktop, other agents active).
const server = (command: string, url: string) => ({ command, url, reuseExistingServer: false });
// Windows holds the local port of a closed connection for two minutes, and a run holds thousands. Now and
// then it gives a new connection one that is still held (error 10048). Chrome then tries the other address
// of localhost, and preview answers on one only, so the page loaded without that file: 3 of 4,693 loads on
// 2026-11-30, and 0 of 20,017 with both addresses served. Playwright starts these in order, so the second
// uses the first one's build, and the first finds a run that already holds the port before it builds.
const servers = process.platform === 'win32'
  ? [server(`npx astro build && ${preview} --host ::1`, baseURL.replace('localhost', '[::1]')), server(`${preview} --host 127.0.0.1`, baseURL.replace('localhost', '127.0.0.1'))]
  : [server(`npx astro build && ${preview}`, baseURL)];

export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  reporter: ci
    ? [['list'], ['html', { open: 'never' }], ['json', { outputFile: 'test-results/results.json' }]]
    : [['list'], ['json', { outputFile: 'test-results/results.json' }]],
  use: {
    baseURL,
    trace: ci ? 'off' : 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: external ? undefined : servers,
});
