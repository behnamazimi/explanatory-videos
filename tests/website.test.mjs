// Opens the built landing page in a real browser.
import assert from 'node:assert/strict';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
let browser, server, url;

before(async () => {
  server = await preview({ root: path.join(ROOT, 'website'), logLevel: 'error', preview: { port: 0 } });
  url = server.resolvedUrls.local[0];
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  await server?.close();
});

async function visit(width, height = 900, stars = 1234, query = '') {
  const ctx = await browser.newContext({
    viewport: { width, height },
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  await ctx.route('https://api.github.com/**', (r) =>
    stars == null ? r.abort() : r.fulfill({ json: { stargazers_count: stars } }),
  );
  const page = await ctx.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
  await page.goto(url + query);
  return { page, problems, copied: () => page.evaluate(() => navigator.clipboard.readText()) };
}

for (const width of [320, 390, 760, 1440])
  test(`fits a ${width}px screen without errors`, async () => {
    const { page, problems } = await visit(width);
    for (const img of await page.locator('img').all()) {
      await img.scrollIntoViewIfNeeded();
      await img.evaluate((i) => i.decode());
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    assert.deepEqual(problems, []);
  });

test('every style plays a short video and offers its own prompt', async () => {
  const { page, problems, copied } = await visit(1440);
  const styles = await page.locator('#picker button').all();
  assert.equal(styles.length, 15);
  for (const b of styles) {
    const id = await b.getAttribute('data-id');
    await b.click();
    await page.waitForFunction((s) => {
      const v = /** @type {HTMLVideoElement} */ (document.querySelector('#video'));
      return v.src.endsWith(`/${s}.mp4`) && !v.paused && v.currentTime > 0;
    }, id);
    const seconds = await page.locator('#video').evaluate((v) => v.duration);
    assert.ok(seconds > 8 && seconds <= 25, `${id} lasts ${seconds}s`);
    await page.click('#copyStylePrompt');
    assert.match(await copied(), new RegExp(`why the sky is blue\\. Use the ${id} style\\.$`));
  }
  assert.deepEqual(problems, []);
});

test('a style has its own address, and that address opens with its video', async () => {
  const { page } = await visit(390);
  assert.equal(new URL(page.url()).search, '');
  await page.click('#picker [data-id=comic]');
  assert.equal(new URL(page.url()).search, '?style=comic');

  const shared = await visit(390, 900, 1234, '?style=glyph');
  const on = shared.page.locator('#picker [aria-pressed=true]');
  assert.equal(await on.getAttribute('data-id'), 'glyph');
  assert.match((await shared.page.locator('#video').getAttribute('src')) ?? '', /glyph\.mp4$/);
  assert.match((await shared.page.textContent('#stylePrompt')) ?? '', /Use the glyph style\.$/);
  await shared.page.waitForTimeout(600); // smooth scrolling
  const box = await on.boundingBox();
  assert.ok(box && box.x >= 0 && box.x + box.width <= 390);
  assert.deepEqual(shared.problems, []);

  const unknown = await visit(390, 900, 1234, '?style=nothing');
  assert.equal(await unknown.page.locator('#picker [aria-pressed=true]').getAttribute('data-id'), 'cinema');
});

for (const width of [320, 1440])
  test(`a long topic is copied whole but does not grow the section at ${width}px`, async () => {
    const { page, copied } = await visit(width);
    const prompt = page.locator('#prompt');
    const height = () => page.evaluate(() => document.body.scrollHeight);
    const cut = () => prompt.evaluate((p) => p.scrollHeight > p.clientHeight + 1);
    const before = await height();
    assert.match((await prompt.textContent()) ?? '', /about this: why the sky is blue\.$/);
    assert.equal(await cut(), false);
    const long = 'how vaccines work '.repeat(60).trim();
    for (const topic of ['tea', long, 'x'.repeat(900)]) {
      await page.fill('#topic', topic);
      assert.equal(await height(), before);
      await page.click('#copyPrompt');
      assert.ok((await copied()).endsWith(`about this: ${topic}.`));
    }
    assert.equal(await cut(), true);
  });

test('on a phone, the video stays on screen while trying styles', async () => {
  const { page } = await visit(390);
  const last = page.locator('#picker button').last();
  await last.click();
  await page.waitForTimeout(600); // smooth scrolling
  const video = await page.locator('#video').boundingBox();
  const picked = await last.boundingBox();
  assert.ok(video && picked);
  assert.ok(video.y >= 0 && picked.y + picked.height <= 900);
  assert.ok(picked.x >= 0 && picked.x + picked.width <= 390);
});

test('on a phone held sideways, a playing video fits the screen', async () => {
  const { page } = await visit(844, 390);
  for (const start of [
    '[aria-label="Play the sample"]',
    '#picker button:last-child',
    '[aria-label="Play the product recording"]',
  ]) {
    await page.click(start);
    await page.waitForTimeout(900); // smooth scrolling
    const box = await page.locator(start.includes('recording') ? 'video[src*=recording]' : '#video').boundingBox();
    assert.ok(box && box.y >= 0 && box.y + box.height <= 390, `${start}: ${JSON.stringify(box)}`);
  }
});

test('links to the repository and the author', async () => {
  const { page } = await visit(390);
  for (const place of ['header', 'footer']) {
    const repo = await page.locator(place).getByRole('link', { name: 'GitHub' }).getAttribute('href');
    assert.match(repo ?? '', /^https:\/\/github\.com\/(?!OWNER)[\w.-]+\/explanatory-videos$/);
  }
  assert.match((await page.textContent('footer')) ?? '', /v\d+\.\d+\.\d+/);
  assert.equal(await page.locator('footer a[href="https://x.com/baz7c8"]').count(), 1);
});

test('the header shows the GitHub stars, or no number when GitHub does not answer', async () => {
  const { page } = await visit(1440);
  await page.locator('#stars').waitFor();
  assert.match((await page.textContent('#stars')) ?? '', /1\.2K/);
  const offline = await visit(1440, 900, null);
  await offline.page.waitForLoadState('networkidle');
  assert.equal(await offline.page.locator('#stars').isVisible(), false);
  assert.ok(await offline.page.locator('header').getByRole('link', { name: 'GitHub' }).isVisible());
  assert.deepEqual(offline.problems, []);
});

test('both install texts can be copied', async () => {
  const { page, copied } = await visit(1440);
  const command = /npx skills add [\w.-]+\/[\w.-]+ -g/;
  await page.click('#copyInstall');
  assert.match(await copied(), new RegExp(`^${command.source}$`));
  await page.click('[data-tab=agentCmd]');
  await page.click('#copyInstall');
  assert.match(await copied(), new RegExp(`"${command.source} -y"`));
});
