import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { register } from 'node:module';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

// The heading function is pure, but content.ts also loads Astro's collection at
// module scope. Stub only that virtual import for this isolated Node test process.
register(`data:text/javascript,${encodeURIComponent(`
  export function resolve(specifier, context, nextResolve) {
    if (specifier === 'astro:content') return { url: 'data:text/javascript,export const getCollection = () => []', shortCircuit: true };
    return nextResolve(specifier, context);
  }
`)}`, import.meta.url);
const { enhanceHeadings } = await import('../src/lib/content.ts');

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const routes = {
  walking: '/career/walking-deck/',
  copilot: '/tech/how-my-website-becomes-a-presentation/',
  performance: '/career/performance-narrative-oct-apr/',
};
const sceneIds = ['vw-ask', 'vw-rules', 'vw-team', 'vw-proof', 'vw-gate'];
const figureHeadings = {
  walking: ['signal-human-title', 'signal-cover-title', 'signal-strengths-title', 'signal-voices-title', 'signal-ask-title'],
  copilot: sceneIds.map((id) => `${id}-title`),
  performance: ['thor-draper-jr'],
};
const proseHeadings = {
  walking: ['what-carson-headys-framework-got-right', 'why-naming-the-paths-turned-down-matters', 'carrying-the-chapters-forward'],
  copilot: ['what-i-configured-once', 'what-happens-after-i-ask', 'which-decisions-stay-under-human-approval', 'the-repository-pieces', 'a-copyable-workflow-template', 'sources'],
  performance: ['why-the-connect-frame-still-works-in-public', 'the-customer-scrubbing-rule', 'three-audiences-this-artifact-serves'],
};

async function startServer() {
  const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json' };
  const server = createServer(async (req, res) => {
    try {
      let filename = path.join(dist, decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
      let content;
      for (let attempt = 0; attempt < 30; attempt++) {
        try {
          const info = await stat(filename);
          if (info.isDirectory()) filename = path.join(filename, 'index.html');
          content = await readFile(filename);
          break;
        } catch (error) {
          if (error.code !== 'ENOENT' || attempt === 29) throw error;
          await new Promise((resolve) => setTimeout(resolve, 150));
        }
      }
      res.writeHead(200, { 'content-type': mime[path.extname(filename)] || 'application/octet-stream' });
      res.end(content);
    } catch (error) {
      res.writeHead(404).end();
      if (req.url?.includes('walking-deck') || req.url?.includes('how-my-website')) console.error('static 404', req.url, error.message);
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { server, url: `http://127.0.0.1:${server.address().port}` };
}

async function launch() {
  try {
    return await chromium.launch({ headless: true });
  } catch {
    return await chromium.launch({ headless: true, channel: 'chrome' });
  }
}

async function withBrowser(run) {
  const { server, url } = await startServer();
  const browser = await launch();
  try {
    await run(browser, url);
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

async function scrollTo(page, selector) {
  await page.locator(selector).evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await page.waitForTimeout(100);
}

async function mapState(page) {
  return page.locator('.reading-map').evaluate((map) => ({
    hidden: map.classList.contains('is-obscured'),
    inert: map.inert,
    ariaHidden: map.getAttribute('aria-hidden'),
    visibility: getComputedStyle(map).visibility,
    display: getComputedStyle(map).display,
    focused: map.contains(document.activeElement),
  }));
}

test('heading enhancement excludes nested figures but preserves their IDs, anchors and prose heading order', () => {
  const result = enhanceHeadings(`
    <h2 data-label="quoted > value">Before &amp; after</h2>
    <div class="other article-figure extra" data-size='wide'><div><section>
      <h2 id='scene-title'>Scene <em>heading</em></h2>
      <h3>Nested figure heading</h3>
      <figure><div><h2>Native nested</h2></div></figure>
      <h2>Still in wrapper</h2>
    </section></div></div>
    <div class="article-figure-other"><h3>Not a figure class</h3></div>
    <figure data-label="quoted > value"><h2>Native figure</h2></figure>
    <!-- <div class="article-figure"><h2>Comment fake</h2></div> -->
    <!-- <h2>Unclosed comment heading -->
    <script>const example = '<h2>Script fake</h2>';</script>
    <style>/* <h2>Style fake</h2> */</style>
    <h2>Before &amp; after</h2><h4>End</h4>`);
  assert.deepEqual(result.headings, [
    { depth: 2, id: 'before-after', text: 'Before & after' },
    { depth: 3, id: 'not-a-figure-class', text: 'Not a figure class' },
    { depth: 2, id: 'before-after-2', text: 'Before & after' },
    { depth: 4, id: 'end', text: 'End' },
  ]);
  for (const [id, text] of Object.entries({ 'scene-title': 'Scene heading', 'nested-figure-heading': 'Nested figure heading', 'native-nested': 'Native nested', 'still-in-wrapper': 'Still in wrapper', 'native-figure': 'Native figure' })) {
    assert.ok(result.html.includes(`id="${id}"`), id);
    assert.ok(result.html.includes(`href="#${id}" aria-label="Link to ${text}"`), text);
  }
  for (const fake of ['Comment fake', 'Script fake', 'Style fake']) assert.ok(!result.html.includes(`id="${fake.toLowerCase().replaceAll(' ', '-')}"`));
  assert.ok(result.html.includes('href="#before-after-2"'));
  assert.deepEqual(enhanceHeadings('<div class="article-figure"><h2>Same</h2></div><h2>Same</h2>').headings, [{ depth: 2, id: 'same-2', text: 'Same' }]);
});

test('article TOCs keep only prose, while visual headings retain working anchor IDs', async () => {
  await withBrowser(async (browser, url) => {
    for (const [name, route] of Object.entries(routes)) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      const response = await page.goto(`${url}${route}`, { waitUntil: 'networkidle' });
      assert.equal(response.status(), 200, name);
      const maps = await page.locator('.article-body').evaluate((body) => ({
        desktop: [...body.querySelectorAll('.reading-map a')].map((link) => link.getAttribute('href')),
        mobile: [...body.querySelectorAll('.reading-map-mobile a')].map((link) => link.getAttribute('href')),
        prose: [...body.querySelectorAll('h2')].filter((heading) => !heading.closest('.article-figure, figure')).map((heading) => heading.id),
        figure: [...body.querySelectorAll('.article-figure h2, figure h2')].map((heading) => ({ id: heading.id, anchor: heading.querySelector('.heading-anchor')?.getAttribute('href') })),
        count: body.querySelector('.reading-map-count')?.textContent,
      }));
      assert.deepEqual(maps.desktop, proseHeadings[name].map((id) => `#${id}`), name);
      assert.deepEqual(maps.mobile, maps.desktop, name);
      assert.deepEqual(maps.prose, proseHeadings[name], name);
      assert.equal(maps.count, `${proseHeadings[name].length} sections`, name);
      for (const id of figureHeadings[name]) assert.ok(maps.figure.some((heading) => heading.id === id && heading.anchor === `#${id}`), `${name}: ${id}`);
      assert.ok(!maps.figure.some((heading) => maps.desktop.includes(`#${heading.id}`)), name);
      await page.close();
    }
  });
});

test('wide desktop TOC becomes inert while covered and returns to navigation at normal scroll', async () => {
  await withBrowser(async (browser, url) => {
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`${url}${routes.walking}`, { waitUntil: 'networkidle' });
    assert.equal(await page.locator('.reading-map').isVisible(), true);
    assert.deepEqual(await mapState(page), { hidden: false, inert: false, ariaHidden: null, visibility: 'visible', display: 'block', focused: false });
    await page.locator('.reading-map a').first().focus();
    assert.equal((await mapState(page)).focused, true);
    await scrollTo(page, '.article-figure');
    assert.deepEqual(await mapState(page), { hidden: true, inert: true, ariaHidden: 'true', visibility: 'hidden', display: 'block', focused: false });
    await page.locator('.reading-map a').first().evaluate((link) => link.focus());
    assert.equal((await mapState(page)).focused, false);
    await scrollTo(page, '#why-naming-the-paths-turned-down-matters');
    assert.equal((await mapState(page)).hidden, false);
    assert.equal((await mapState(page)).inert, false);
    await page.locator('.reading-map a').last().click();
    await page.waitForFunction(() => location.hash === '#carrying-the-chapters-forward' && document.querySelector('.reading-map li:last-child a')?.getAttribute('aria-current') === 'location');
    assert.equal(await page.locator('.reading-map a').last().getAttribute('aria-current'), 'location');
    assert.ok(await page.locator('#carrying-the-chapters-forward').evaluate((heading) => heading.getBoundingClientRect().top >= 96 && heading.getBoundingClientRect().bottom < innerHeight));
    assert.deepEqual(errors, []);
  });
});

test('mobile TOC opens, navigates to prose, and never lists the visual headings', async () => {
  await withBrowser(async (browser, url) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await page.goto(`${url}${routes.copilot}`, { waitUntil: 'networkidle' });
    const details = page.locator('.reading-map-mobile');
    assert.equal(await details.isVisible(), true);
    assert.equal(await details.evaluate((element) => element.open), false);
    assert.equal(await page.locator('.reading-map').isVisible(), false);
    const cue = details.locator('.reading-map-chevron');
    assert.ok(await cue.isVisible());
    assert.equal(await cue.evaluate(el => getComputedStyle(el).transform), 'none');
    await details.locator('summary').tap();
    assert.equal(await details.evaluate((element) => element.open), true);
    assert.equal(await cue.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).d), -1);
    assert.deepEqual(await details.locator('a').evaluateAll((links) => links.map((link) => link.getAttribute('href'))), proseHeadings.copilot.map((id) => `#${id}`));
    await details.getByRole('link', { name: /Which decisions stay under human approval/ }).tap();
    await page.waitForFunction(() => location.hash === '#which-decisions-stay-under-human-approval' && Math.abs(document.getElementById('which-decisions-stay-under-human-approval').getBoundingClientRect().top - 96) < 5);
    assert.ok(await page.locator('#which-decisions-stay-under-human-approval').evaluate((heading) => Math.abs(heading.getBoundingClientRect().top - 96) < 5));
    assert.equal(await page.locator('.reading-map').isVisible(), false);
  });
});

test('all Copilot scenes stay scrollable, readable and keyboard navigable on mobile', async () => {
  await withBrowser(async (browser, url) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`${url}${routes.copilot}present/`, { waitUntil: 'networkidle' });
    let scrolled = 0;
    for (const [index, id] of sceneIds.entries()) {
      await page.waitForFunction((sceneId) => document.querySelector('.vw-slide.is-current')?.id === sceneId, id);
      const active = page.locator(`#${id}`);
      const metrics = await active.evaluate((slide) => {
        const inner = slide.querySelector('.vw-slide-inner');
        const heading = slide.querySelector('h2');
        const copy = slide.querySelector('.vw-copy p');
        const visual = slide.querySelector('.vw-slide-inner > :last-child');
        const last = [...visual.querySelectorAll('strong, b, em, p')].filter((el) => el.getClientRects().length && getComputedStyle(el).display !== 'none').at(-1);
        const rect = (element) => { const r = element.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }; };
        return { overflowY: getComputedStyle(slide).overflowY, overscroll: getComputedStyle(slide).overscrollBehaviorY, client: slide.clientHeight, scroll: slide.scrollHeight, width: slide.scrollWidth - slide.clientWidth, innerHeight: inner.getBoundingClientRect().height, innerScroll: inner.scrollHeight, heading: rect(heading), copy: rect(copy), visual: rect(visual), last: rect(last), content: last?.textContent.trim(), inert: slide.inert, hidden: slide.getAttribute('aria-hidden'), hud: rect(document.querySelector('.vw-hud')), scrollTop: slide.scrollTop };
      });
      assert.equal(metrics.overflowY, 'auto', id);
      assert.equal(metrics.overscroll, 'contain', id);
      assert.ok(await active.evaluate((slide) => getComputedStyle(slide).transitionDelay.split(',').every((delay) => delay.trim() === '0s')), `${id}: reduced motion retains a visibility delay`);
      await page.waitForFunction((sceneId) => getComputedStyle(document.getElementById(sceneId)).opacity === '1', id);
      assert.ok(metrics.width <= 2, `${id}: ${JSON.stringify(metrics)}`);
      assert.equal(metrics.inert, false, id);
      assert.equal(metrics.hidden, 'false', id);
      assert.equal(metrics.scrollTop, 0, id);
      assert.ok(metrics.heading.top >= metrics.hud.bottom, `${id}: heading behind HUD`);
      assert.ok(metrics.copy.bottom <= metrics.visual.top + 2, `${id}: content overlaps visual`);
      assert.ok(metrics.content, `${id}: visual content missing`);
      assert.ok(metrics.last.right <= 391 && metrics.last.left >= 0, `${id}: visual text clipped horizontally`);
      assert.ok(metrics.innerHeight >= metrics.innerScroll - 2, `${id}: inner clipped content`);
      assert.ok(metrics.scroll >= metrics.client, id);
      assert.equal(await page.locator('[data-present-counter]').textContent(), `Section 0${index + 1} / 05`);
      assert.equal(await page.locator('.vw-slide.is-current').count(), 1);
      assert.equal(await page.locator('.vw-slide[aria-hidden="true"][inert]').count(), 4);
      if (metrics.scroll > metrics.client) {
        await active.evaluate((slide) => slide.scrollTop = slide.scrollHeight);
        assert.ok(await active.evaluate((slide) => slide.scrollTop > 0), `${id}: did not scroll`);
        assert.ok(await active.evaluate((slide) => slide.getBoundingClientRect().top >= document.querySelector('.vw-hud').getBoundingClientRect().bottom), `${id}: scrollport paints under the HUD`);
        scrolled++;
        assert.ok(await active.evaluate((slide) => slide.querySelector('.vw-slide-inner > :last-child').getBoundingClientRect().bottom <= innerHeight + 2), `${id}: visual bottom is unreachable`);
        assert.ok(await page.locator('.vw-hud').evaluate((hud) => hud.getBoundingClientRect().top >= 0 && hud.getBoundingClientRect().bottom < 80), `${id}: controls scrolled away`);
      }
      await page.keyboard.press('Tab');
      assert.ok(await page.evaluate(() => document.querySelector('.vw-hud').contains(document.activeElement)), `${id}: focus left controls`);
      if (index < sceneIds.length - 1) {
        if (index === 0) await page.locator('[data-present-next]').tap();
        else await page.keyboard.press('ArrowRight');
      }
    }
    assert.equal(await page.locator('[data-present-next]').isDisabled(), true);
    assert.ok(scrolled > 0, 'expected at least one overflowing mobile scene to exercise scrolling');
    await page.keyboard.press('ArrowLeft');
    await page.waitForFunction(() => document.querySelector('.vw-slide.is-current')?.id === 'vw-proof');
    assert.equal(await page.locator('[data-present-next]').isEnabled(), true);
    assert.equal(await page.locator('[data-present-exit]').isVisible(), true);
    assert.deepEqual(errors, []);
  });
});

test('Copilot scenes keep their content and controls at laptop, snapped and phone landscape sizes', async () => {
  await withBrowser(async (browser, url) => {
    for (const viewport of [{ width: 1214, height: 770 }, { width: 720, height: 900 }, { width: 844, height: 390 }]) {
      const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
      await page.goto(`${url}${routes.copilot}present/`, { waitUntil: 'networkidle' });
      for (const [index, id] of sceneIds.entries()) {
        await page.waitForFunction((sceneId) => document.querySelector('.vw-slide.is-current')?.id === sceneId, id);
        const slide = page.locator(`#${id}`);
        const metrics = await slide.evaluate((section) => {
          const heading = section.querySelector('h2').getBoundingClientRect();
          const hud = document.querySelector('.vw-hud').getBoundingClientRect();
          const visual = section.querySelector('.vw-slide-inner > :last-child').getBoundingClientRect();
          return { overflowY: getComputedStyle(section).overflowY, width: section.scrollWidth - section.clientWidth, height: section.scrollHeight - section.clientHeight, heading: heading.top, hud: hud.bottom, visualRight: visual.right };
        });
        assert.equal(metrics.overflowY, 'auto', `${viewport.width}: ${id}`);
        assert.ok(metrics.width <= 2, `${viewport.width}: ${id} overflow ${metrics.width}`);
        assert.ok(metrics.heading >= metrics.hud, `${viewport.width}: ${id} heading behind controls`);
        assert.ok(metrics.visualRight <= viewport.width + 2, `${viewport.width}: ${id} visual clipped`);
        if (process.env.READING_DECK_SCREENSHOTS && viewport.width === 1214) {
          await page.waitForTimeout(120);
          await page.screenshot({ path: path.join(process.env.READING_DECK_SCREENSHOTS, `${id}.png`) });
        }
        if (metrics.height > 2) {
          await slide.evaluate((section) => section.scrollTop = section.scrollHeight);
          assert.ok(await slide.evaluate((section) => section.querySelector('.vw-slide-inner > :last-child').getBoundingClientRect().bottom <= innerHeight + 2), `${viewport.width}: ${id} visual bottom unreachable`);
          assert.ok(await page.locator('.vw-hud').evaluate((hud) => hud.getBoundingClientRect().top >= 0), `${viewport.width}: ${id} controls scrolled away`);
        }
        if (index < sceneIds.length - 1) await page.locator('[data-present-next]').click();
      }
      await page.close();
    }
  });
});
