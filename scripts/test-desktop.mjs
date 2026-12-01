import assert from 'node:assert/strict';
import path from 'node:path';
import { _electron as electron } from 'playwright-core';

const executablePath = process.argv[2];
if (!executablePath) throw new Error('Pass the packaged Ovro executable path to this smoke test.');

let app;
let page;
const errors = [];
function reportError(error) {
  const message = error instanceof Error ? error.stack ?? error.message : String(error);
  console.error(message);
  console.log(`::error::${message.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A')}`);
}

try {
  app = await electron.launch({
    executablePath: path.resolve(executablePath),
    args: process.platform === 'linux' ? ['--no-sandbox', '--disable-gpu'] : ['--disable-gpu'],
    timeout: 60_000,
  });
  page = await app.firstWindow();
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.waitForURL('file:///**');
  await page.locator('.dictionary-inline-badge').waitFor({ timeout: 30_000 });
  const desktop = await page.evaluate(() => window.ovroDesktop ? {
    isDesktop: window.ovroDesktop.isDesktop,
    platform: window.ovroDesktop.platform,
  } : null);
  assert.equal(desktop?.isDesktop, true);
  assert.equal(desktop?.platform, process.platform);
  console.log(`PASS ${process.platform}: secure desktop bridge and native dictionary asset loading`);

  await page.getByRole('button', { name: 'Word library', exact: true }).click();
  const search = page.getByRole('textbox', { name: 'Search the Bangla word library' });
  await search.fill('porikkha');
  await page.waitForTimeout(700);
  const results = await page.locator('.dictionary-word:not(.skeleton)').allTextContents();
  assert.ok(results.some((word) => word.includes('পরীক্ষা')), `Unexpected results: ${results.slice(0, 8).join(', ')}`);
  assert.deepEqual(errors, []);
  console.log(`PASS ${process.platform}: packaged offline dictionary search (${results[0]})`);
  console.log('DESKTOP SMOKE TEST PASSED');
} catch (error) {
  reportError(error);
  if (page) {
    console.log('Renderer errors:', errors);
    console.log('Packaged URL:', page.url());
    console.log('Packaged page:', (await page.locator('body').innerText()).slice(0, 1500));
  }
  process.exitCode = 1;
} finally {
  if (app) await app.close();
}
