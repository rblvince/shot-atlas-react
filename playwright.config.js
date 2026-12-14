import { defineConfig, devices } from '@playwright/test';

// End-to-end journeys in a real browser, against the Vite dev server and a mocked API
// (e2e/fakeApi.js): no Express, no MySQL needed. Run with `pnpm e2e`.
const PORT = 5199;
export const E2E_API = 'http://127.0.0.1:3999';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `pnpm exec vite --port ${PORT} --strictPort --host 127.0.0.1`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !process.env.CI,
    env: { VITE_API_URL: E2E_API },
  },
});
