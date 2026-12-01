import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { _electron as electron } from 'playwright-core';

const executablePath = process.argv[2];
if (!executablePath) throw new Error('Pass the packaged Ovro executable path to this smoke test.');

let app;
let page;
const errors = [];
const tempDirectory = await mkdtemp(path.join(tmpdir(), 'ovro-desktop-test-'));

async function clickMenu(label) {
  await app.evaluate(({ Menu }, targetLabel) => {
    const findItem = (menu) => {
      for (const item of menu.items) {
        if (item.label === targetLabel) return item;
        if (item.submenu) {
          const found = findItem(item.submenu);
          if (found) return found;
        }
      }
      return null;
    };
    const item = findItem(Menu.getApplicationMenu());
    if (!item) throw new Error(`Native menu item not found: ${targetLabel}`);
    item.click();
  }, label);
}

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

  await clickMenu('Word library');
  const search = page.getByRole('textbox', { name: 'Search the Bangla word library' });
  await search.fill('porikkha');
  await page.waitForTimeout(700);
  const words = page.locator('.dictionary-word:not(.skeleton)');
  const results = await words.allTextContents();
  assert.ok(results.some((word) => word.includes('পরীক্ষা')), `Unexpected results: ${results.slice(0, 8).join(', ')}`);
  assert.equal(await words.count(), 60);
  await page.getByRole('button', { name: 'Show more words' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.dictionary-word:not(.skeleton)').length === 120);
  console.log(`PASS ${process.platform}: packaged offline dictionary search and pagination (${results[0]})`);

  await words.first().click();
  const editor = page.locator('textarea').first();
  await page.waitForFunction(() => document.querySelector('textarea')?.value.includes('পরীক্ষা'));
  await clickMenu('New note');
  await editor.fill('ami banglay gan gai.');
  await page.waitForFunction(() => document.querySelector('textarea')?.value === 'আমি বাংলায় গান গাই।');
  const savedPath = path.join(tempDirectory, 'ovro-smoke.txt');
  await app.evaluate(({ dialog }, filePath) => {
    // Keep CI unattended while exercising the real IPC handler and UTF-8 file write.
    dialog.showSaveDialog = async () => ({ canceled: false, filePath });
  }, savedPath);
  await clickMenu('Save text as…');
  await page.getByText('Saved ovro-smoke.txt', { exact: true }).waitFor();
  assert.equal(await readFile(savedPath, 'utf8'), '\uFEFFআমি বাংলায় গান গাই।');
  console.log(`PASS ${process.platform}: native menus, word insertion, and Save As UTF-8 file`);

  assert.deepEqual(errors, []);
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
  await rm(tempDirectory, { recursive: true, force: true });
}
