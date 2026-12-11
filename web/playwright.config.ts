import { defineConfig, devices } from '@playwright/test';

// Tests run against the production build (`pnpm build` first), the same output Vercel serves.
// 127.0.0.1 and a port other than 3000 keep the run off any dev server that may already be open.
const PORT = 3100;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const inCi = Boolean(process.env.CI);

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: inCi,
  reporter: inCi ? 'github' : 'list',
  use: { baseURL: BASE_URL },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `pnpm start --hostname 127.0.0.1 --port ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !inCi,
  },
});
