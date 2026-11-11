import { chromium } from 'playwright';
import { writeFile, mkdir, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import matter from 'gray-matter';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('../../', import.meta.url)));
const live = 'http://127.0.0.1:4321/tech/managing-mcp-connections/';
const output = fileURLToPath(new URL('../../.artifacts/draft-review/managing-mcp-connections.html', import.meta.url));
const out = '.artifacts/draft-review';
await mkdir(out, { recursive: true });
const sourcePaths = [
 'src/content/posts/2026-10-30-managing-mcp-connections.mdx',
 'src/lib/mcpGovernance.ts', 'src/components/JiraMcpPaths.astro',
 'src/components/McpScenarioArchitectures.astro', 'src/components/McpGuideComparison.astro',
 'src/components/McpSourceRefs.astro', 'src/components/Figure.astro'
];
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
async function sourceDigests() {
 return Object.fromEntries(await Promise.all(sourcePaths.map(async path => [path,digest(await readFile(path))])));
}
const beforeSources = await sourceDigests();
assert.equal(typeof matter(await readFile(sourcePaths[0], 'utf8')).data.draft, 'boolean', 'Draft frontmatter flag must be a boolean.');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1214, height: 770 } });
await page.goto(live);
await page.waitForFunction(() => document.querySelectorAll('[data-mcp-scenario]').length === 3 && document.querySelectorAll('[data-mcp-comparison]').length === 3);
await page.evaluate(() => document.fonts.ready);
const cache = new Map();
async function dataURL(value, base = live) {
  if (/^(data:|#)/i.test(value)) return value;
  const u = new URL(value, base);
  assert.equal(u.origin, new URL(live).origin, `Unexpected external asset: ${u}`);
  if (!cache.has(u.href)) {
    const response = await page.request.get(u.href);
    assert.ok(response.ok(), `Asset fetch failed ${u}: ${response.status()}`);
    const bytes = await response.body();
    const type = response.headers()['content-type']?.split(';')[0] || 'application/octet-stream';
    cache.set(u.href, `data:${type};base64,${bytes.toString('base64')}`);
  }
  return cache.get(u.href);
}
const css = await page.evaluate(() => {
  function collect(sheet, parentURL) {
    const base = sheet.href || parentURL;
    return [...sheet.cssRules].flatMap(rule => {
      if (rule.type === CSSRule.IMPORT_RULE) {
        const imported = collect(rule.styleSheet, new URL(rule.href, base).href);
        return rule.media.mediaText ? [{ text: `@media ${rule.media.mediaText}{${imported.map(r => r.text).join('\n')}}`, base }] : imported;
      }
      return [{ text: rule.cssText, base }];
    });
  }
  return [...document.styleSheets].flatMap(s => collect(s, location.href));
});
const embeddedCSS = [];
for (const rule of css) {
  let text = rule.text;
  for (const match of [...text.matchAll(/url\(\s*['"]?([^'"\)]+)['"]?\s*\)/g)]) {
    const original = match[1].trim();
    text = text.replace(match[0], `url("${await dataURL(original, rule.base)}")`);
  }
  embeddedCSS.push(text);
}
const assets = await page.evaluate(() => [...document.querySelectorAll('img[src],link[rel="icon"][href]')].map(e => ({ tag: e.tagName, url: e.tagName === 'IMG' ? e.src : e.href })));
const replacements = {};
for (const asset of assets) replacements[asset.url] = await dataURL(asset.url);
await page.evaluate(({ styles, replacements }) => {
  document.querySelectorAll('script,style,link[rel="stylesheet"],link[rel="modulepreload"],link[rel="preload"],astro-dev-toolbar,iframe,base').forEach(e => e.remove());
  for (const e of document.querySelectorAll('*')) {
    for (const a of [...e.attributes]) if (/^on/i.test(a.name) || a.name === 'data-vite-dev-id') e.removeAttribute(a.name);
  }
  const style = document.createElement('style'); style.textContent = styles.join('\n') + '\n astro-island{display:contents}'; document.head.append(style);
  const robots = document.querySelector('meta[name="robots"]') || document.head.appendChild(document.createElement('meta'));
  robots.setAttribute('name', 'robots'); robots.setAttribute('content', 'noindex,nofollow');
  document.title = 'UNPUBLISHED DRAFT | ' + document.title;
  for (const e of document.querySelectorAll('img[src]')) { e.src = replacements[e.src]; e.removeAttribute('srcset'); e.loading = 'eager'; }
  for (const e of document.querySelectorAll('link[rel="icon"][href]')) e.href = replacements[e.href];
  for (const e of document.querySelectorAll('a[href]')) {
    const href = e.getAttribute('href');
    if (href && !/^(#|data:|https?:|mailto:|tel:)/i.test(href)) e.href = new URL(href, 'https://thordraperjr.com/').href;
  }
  // Site buttons need JavaScript; native details/summary controls remain fully functional.
  document.querySelectorAll('button,.theme-toggle,dialog').forEach(e => e.remove());
}, { styles: embeddedCSS, replacements });
const html = '<!doctype html>\n' + await page.evaluate(() => document.documentElement.outerHTML);
assert.ok(!/Midas|getmidas/i.test(html));
const afterSources = await sourceDigests();
assert.deepEqual(afterSources, beforeSources, 'Source changed while exporting the preview; do not submit this snapshot.');
await writeFile(output, html);
await writeFile(output + '.sources.json', JSON.stringify({draft_id:'managing-mcp-connections',revision:digest(Buffer.from(html)),files:afterSources},null,2));
await page.close();
const results = [];
for (const [name, width, height] of [['laptop', 1214, 770], ['mobile', 390, 844]]) {
  const context = await browser.newContext({ viewport: { width, height }, offline: true, javaScriptEnabled: false });
  const p = await context.newPage();
  const failures = [];
  p.on('requestfailed', r => failures.push({ url: r.url(), reason: r.failure()?.errorText }));
  await p.goto('file://' + output);
  await p.evaluate(() => document.fonts.ready);
  assert.equal(await p.locator('[data-mcp-scenario]').count(), 3);
  assert.equal(await p.locator('[data-mcp-comparison]').count(), 3);
  assert.ok((await p.locator('article').textContent()).includes('Codex CLI'));
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
  assert.equal(await p.locator('script').count(), 0);
  assert.equal(await p.locator('article a[href*="getmidas"]').count(), 0);
  const brokenImages = await p.locator('img').evaluateAll(es => es.filter(e => !e.complete || !e.naturalWidth).map(e => e.src.slice(0, 100)));
  assert.deepEqual(brokenImages, []);
  const jira = p.locator('details:has(.jira-paths)');
  await jira.locator('summary').click(); assert.equal(await jira.getAttribute('open'), '');
  await jira.locator('summary').click(); assert.equal(await jira.getAttribute('open'), null);
  await p.evaluate(() => scrollTo({top: 0, behavior: 'instant'}));
  await p.waitForFunction(() => scrollY === 0);
  await p.screenshot({ path: `${out}/${name}-offline-preview.png`, animations: 'disabled' });
  await p.locator('[data-mcp-scenario="vendor-integrated"]').evaluate(e => scrollTo({top: e.getBoundingClientRect().top + scrollY - 30, behavior: 'instant'}));
  await p.screenshot({ path: `${out}/${name}-offline-jira-diagram.png`, animations: 'disabled' });
  assert.deepEqual(failures, []);
  results.push({ name, offline: true, JavaScript: false, scenarioDiagrams: 3, comparisonCharts: 3, nativeDisclosure: 'passed', brokenImages, failedRequests: failures });
  await context.close();
}
await browser.close();
console.log(JSON.stringify({ output, embeddedAssets: cache.size, bytes: Buffer.byteLength(html), results }, null, 2));
