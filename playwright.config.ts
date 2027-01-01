import { defineConfig, devices } from '@playwright/test';

const PORT = 4359;
// The browser reuses code it has compiled before, and then no longer tells which parts of it ran.
const whileMeasuring = process.env.COVERAGE ? ['--js-flags=--no-compilation-cache'] : [];

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  // GitHub's machines are sometimes four times slower than usual.
  timeout: process.env.CI ? 60_000 : 20_000,
  expect: { timeout: process.env.CI ? 15_000 : 5000 },
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Pixel 7'], launchOptions: { args: whileMeasuring } } },
    // WebKit needs system libraries that Playwright only installs on Ubuntu, so CI covers iPhones.
    ...(process.env.CI ? [{ name: 'webkit', use: { ...devices['iPhone 14'] } }] : []),
  ],
  webServer: {
    command: `npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}`,
  },
});
