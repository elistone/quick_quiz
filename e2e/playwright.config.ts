import { defineConfig, devices } from '@playwright/test';

/**
 * Runs against an already-running Quick Quiz. CI starts the Docker image first;
 * locally use `docker run --rm -p 3000:3000 <image>` or point E2E_BASE_URL at `pnpm dev`
 * (http://localhost:5173).
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['list'], ['github']] : 'list',
  use: {
    baseURL: process.env['E2E_BASE_URL'] ?? 'http://localhost:3000',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
