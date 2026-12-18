#!/usr/bin/env node
/**
 * Rendered, interactive deck audit. Usage:
 * node scripts/deck-audit.mjs [--deck=walking|first-pr|website-presentation]
 *   [--viewport=mobile-port] [--url=http://127.0.0.1:4321/...]
 * Without --url, an existing dev server is used if available; otherwise the built dist/ is served.
 * Reports and screenshots live under the ignored deck-specific output directory.
 */
import { createServer } from 'node:http';
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const VIEWPORTS = {
  desktop: { width: 1920, height: 1080, deviceScaleFactor: 1 },
  'laptop-large': { width: 1440, height: 900, deviceScaleFactor: 1 },
  laptop: { width: 1366, height: 768, deviceScaleFactor: 1 },
  'laptop-chrome': { width: 1214, height: 770, deviceScaleFactor: 1 },
  'half-screen': { width: 960, height: 1080, deviceScaleFactor: 1 },
  'half-laptop': { width: 720, height: 900, deviceScaleFactor: 1 },
  'mobile-land': { width: 844, height: 390, deviceScaleFactor: 2, isMobile: true },
  'mobile-port': { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true },
};

const DECKS = {
  walking: { label: 'Walking Deck', route: '/career/walking-deck/present/', outRoot: 'deck-audit', presentSelector: '.wd[data-present="true"]' },
  'first-pr': { label: 'First Pull Request Deck', route: '/tech/first-pull-request/present/', outRoot: 'first-pr-audit', presentSelector: '.fpr-deck[data-present="true"]' },
  'website-presentation': { label: 'Website Presentation Deck', route: '/tech/how-my-website-becomes-a-presentation/present/', outRoot: '.artifacts/website-presentation-audit', presentSelector: '.pw-deck[data-present="true"]' },
};

const args = Object.fromEntries(process.argv.slice(2).map((arg) => {
  const [key, ...value] = arg.replace(/^--/, '').split('=');
  return [key, value.join('=') || true];
}));
const deckName = args.deck || 'walking';
const deck = DECKS[deckName];
if (!deck) throw new Error(`Unknown deck: ${deckName}. Available: ${Object.keys(DECKS).join(', ')}`);
const wanted = args.viewport ? [args.viewport] : Object.keys(VIEWPORTS);
const unknown = wanted.filter((name) => !VIEWPORTS[name]);
if (unknown.length) throw new Error(`Unknown viewport(s): ${unknown.join(', ')}. Available: ${Object.keys(VIEWPORTS).join(', ')}`);
const outRoot = path.resolve(deck.outRoot);

const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ico': 'image/x-icon' };
async function startStaticServer() {
  const root = path.resolve('dist');
  if (!(await stat(path.join(root, 'index.html')).catch(() => null))) throw new Error('No dist/index.html. Run npm run build first, or pass --url for an existing server.');
  const server = createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url || '/', 'http://127.0.0.1').pathname);
      const relative = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
      let file = path.join(root, relative);
      if ((await stat(file).catch(() => null))?.isDirectory()) file = path.join(file, 'index.html');
      const content = await readFile(file);
      res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
      res.end(content);
    } catch {
      res.writeHead(404);
      res.end('Not found');
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { server, url: `http://127.0.0.1:${server.address().port}` };
}

async function resolveUrl() {
  if (args.url) return { url: args.url, server: null };
  const dev = 'http://127.0.0.1:4321';
  try {
    const response = await fetch(`${dev}${deck.route}`, { signal: AbortSignal.timeout(1500) });
    if (response.ok) return { url: `${dev}${deck.route}`, server: null };
  } catch { /* Fall back to the existing production build. */ }
  const staticServer = await startStaticServer();
  return { url: `${staticServer.url}${deck.route}`, server: staticServer.server };
}

async function discoverSections(page) {
  return page.locator(deck.presentSelector).evaluate((root) => {
    const selector = root.dataset.sectionSelector || '[data-presentation-section]';
    return [...root.querySelectorAll(selector)].map((section) => section.id);
  });
}

async function expectCurrent(page, id, count, index) {
  await page.waitForFunction(({ id, selector }) => {
    const root = document.querySelector(selector);
    const active = root?.querySelector('.is-current');
    return active?.id === id && active.getAttribute('aria-hidden') === 'false' && !active.inert;
  }, { id, selector: deck.presentSelector }, { timeout: 6000 });
  const hud = await page.locator(`${deck.presentSelector} [data-present-counter]`).textContent();
  if (!hud?.includes(`Section ${String(index + 1).padStart(2, '0')} / ${String(count).padStart(2, '0')}`)) {
    throw new Error(`HUD did not follow navigation to ${id}: ${hud}`);
  }
}

async function measureSection(page, sectionId) {
  return page.evaluate((id) => {
    const section = document.getElementById(id);
    if (!section) return { error: 'section-missing' };
    const sr = section.getBoundingClientRect();
    const cs = getComputedStyle(section);
    const scrollable = /auto|scroll/.test(cs.overflowY);
    const elements = [...section.querySelectorAll('*')].filter((el) => {
      const style = getComputedStyle(el);
      return !el.closest('[hidden], [aria-hidden="true"]') && style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) !== 0 && el.getClientRects().length > 0;
    });
    const ink = elements.filter((el) => el.matches('h1,h2,h3,h4,p,li,button,a,strong,b,em,span,figcaption,cite,blockquote,img,svg text') &&
      (el.matches('img,svg text') || [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())));
    const desc = (el) => ({ tag: el.tagName.toLowerCase(), cls: el.className?.toString().slice(0, 60) || '', txt: (el.textContent || '').trim().slice(0, 65) });
    const viewportClips = ink.filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && (r.right > innerWidth + 2 || r.left < -2 || (!scrollable && (r.bottom > innerHeight + 2 || r.top < -2)));
    });
    const text = ink.filter((el) => el.textContent?.trim() && !el.closest('svg') && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0);
    const fontSizes = text.map((el) => parseFloat(getComputedStyle(el).fontSize));
    const minFontPx = fontSizes.length ? Math.min(...fontSizes) : 0;
    const overflows = ink.filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && (r.right > sr.right + 2 || r.left < sr.left - 2 || (!scrollable && (r.bottom > sr.bottom + 2 || r.top < sr.top - 2)));
    });
    const scrollOverflow = Math.max(0, section.scrollHeight - section.clientHeight);
    return { sectionRect: [Math.round(sr.width), Math.round(sr.height)], minFontPx: Math.round(minFontPx * 10) / 10, overflowCount: overflows.length, overflowExamples: overflows.slice(0, 5).map(desc), viewportClipCount: viewportClips.length, viewportClipExamples: viewportClips.slice(0, 5).map(desc), scrollOverflow, scrollable, hiddenScroll: !scrollable && scrollOverflow > 2 };
  }, sectionId);
}

async function waitForSectionImages(page, sectionId) {
  await page.evaluate(async (id) => {
    const images = [...document.querySelectorAll(`#${id} img`)];
    await Promise.all(images.map(async (image) => {
      if (image.loading === 'lazy') image.loading = 'eager';
      if (!image.complete) await new Promise((resolve) => {
        image.addEventListener('load', resolve, { once: true });
        image.addEventListener('error', resolve, { once: true });
        setTimeout(resolve, 5000);
      });
      if (image.complete && image.naturalWidth > 0 && typeof image.decode === 'function') await image.decode().catch(() => undefined);
    }));
  }, sectionId);
}

function failuresFor(result) {
  if (result.error) return [result.error];
  const failures = [];
  if (result.overflowCount) failures.push(`${result.overflowCount} ink element(s) overflow their slide`);
  if (result.viewportClipCount) failures.push(`${result.viewportClipCount} ink element(s) clip at the viewport`);
  if (result.hiddenScroll) failures.push(`${result.scrollOverflow}px of hidden vertical scroll`);
  if (result.minFontPx && result.minFontPx < 10) failures.push(`smallest semantic text ${result.minFontPx}px`);
  return failures;
}

async function runViewport(browser, name, url) {
  const vp = VIEWPORTS[name];
  const outDir = path.join(outRoot, name);
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.deviceScaleFactor, isMobile: !!vp.isMobile, hasTouch: !!vp.isMobile, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const response = await page.goto(url, { waitUntil: 'networkidle' });
  if (response?.status() !== 200) throw new Error(`${url} returned HTTP ${response?.status()}`);
  await page.waitForSelector(deck.presentSelector, { timeout: 7000 });
  await page.evaluate(() => document.fonts.ready);
  const sections = await discoverSections(page);
  if (!sections.length || sections.some((id) => !id) || new Set(sections).size !== sections.length) throw new Error(`Invalid live section IDs: ${JSON.stringify(sections)}`);
  const root = page.locator(deck.presentSelector);
  const previous = root.locator('[data-present-prev]');
  const next = root.locator('[data-present-next]');
  if (await next.count() !== 1 || await previous.count() !== 1) throw new Error('Presentation requires working previous and next controls.');
  await expectCurrent(page, sections[0], sections.length, 0);
  if (!await previous.isDisabled()) throw new Error('Previous must be disabled on the first section.');
  const results = {};
  for (const [index, id] of sections.entries()) {
    if (index) {
      await next.click();
      await expectCurrent(page, id, sections.length, index);
    }
    await waitForSectionImages(page, id);
    const metrics = await measureSection(page, id);
    const failures = failuresFor(metrics);
    results[id] = { ...metrics, failures };
    await page.screenshot({ path: path.join(outDir, `${id}.png`) });
  }
  if (!await next.isDisabled()) throw new Error('Next must be disabled on the last section.');
  await previous.click();
  await expectCurrent(page, sections.at(-2), sections.length, sections.length - 2);
  await page.keyboard.press('Home');
  await expectCurrent(page, sections[0], sections.length, 0);
  await page.keyboard.press('End');
  await expectCurrent(page, sections.at(-1), sections.length, sections.length - 1);
  const totalFailures = Object.values(results).flatMap((result) => result.failures);
  if (errors.length) totalFailures.push(...errors.map((error) => `pageerror: ${error}`));
  await writeFile(path.join(outDir, 'report.json'), JSON.stringify({ deck: deckName, label: deck.label, viewport: name, vp, url, sections, results, failures: totalFailures }, null, 2));
  await context.close();
  console.log(`\n[${name}] ${vp.width}x${vp.height}: ${sections.length} sections (${sections.join(', ')})`);
  for (const [id, result] of Object.entries(results)) console.log(`${result.failures.length ? '!' : '✓'} ${id}: font=${result.minFontPx}px overflow=${result.overflowCount} clip=${result.viewportClipCount} scroll=${result.scrollOverflow}px${result.scrollable ? ' (scrollable)' : ''}`);
  for (const failure of totalFailures) console.log(`  ${failure}`);
  return totalFailures;
}

const { url, server } = await resolveUrl();
let browser;
let failures = [];
try {
  browser = await chromium.launch({ headless: true });
  console.log(`Auditing ${deck.label}: ${url}`);
  for (const name of wanted) failures.push(...await runViewport(browser, name, url));
} finally {
  await browser?.close();
  if (server) await new Promise((resolve) => server.close(resolve));
}
console.log(`\n${failures.length ? 'FAIL' : 'PASS'}: ${failures.length} failures. Reports and screenshots: ${outRoot}`);
if (failures.length) process.exitCode = 1;
