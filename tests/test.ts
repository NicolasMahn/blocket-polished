import { mkdirSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { test as base, type Page } from '@playwright/test';

const directory = process.env.COVERAGE;

/** Records which code the page runs, until it is closed. Only Chromium can tell. */
async function measure(page: Page): Promise<void> {
  if (!directory) return;
  const start = () => page.coverage.startJSCoverage();
  const save = async () => {
    const result = await page.coverage.stopJSCoverage();
    if (result.length === 0) return;
    mkdirSync(join(directory, 'pages'), { recursive: true });
    writeFileSync(join(directory, 'pages', `${randomUUID()}.json`), JSON.stringify(result));
  };
  await start();
  // The browser forgets what a document ran as soon as the next one loads.
  const goto = page.goto.bind(page);
  page.goto = async (...args) => {
    await save();
    await start();
    return goto(...args);
  };
  const reload = page.reload.bind(page);
  page.reload = async (...args) => {
    await save();
    await start();
    return reload(...args);
  };
  const close = page.close.bind(page);
  page.close = async (...args) => {
    await save();
    await close(...args);
  };
}

export const test = base.extend({
  page: async ({ page }, provide) => {
    await measure(page);
    await provide(page);
    if (!page.isClosed()) await page.close();
  },
});
