import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const radiologySource = new URL('../src/components/RadiologyAugmentationCurve.astro', import.meta.url);
const ztaSource = new URL('../public/visuals/m365-zta-map.html', import.meta.url);
const radiologyRoute = '/tech/nobody-stopped-training-radiologists/';
const ztaRoute = '/visuals/m365-zta-map.html';
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };

async function serve() {
  const server = createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      let file = path.join(root, pathname);
      if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html');
      const body = await readFile(file);
      res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return { server, base: `http://127.0.0.1:${server.address().port}` };
}

async function launch() {
  try { return await chromium.launch({ headless: true }); }
  catch { return await chromium.launch({ headless: true, channel: 'chrome' }); }
}

async function withBrowser(run) {
  const { server, base } = await serve();
  const browser = await launch();
  try { await run(browser, base); }
  finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

async function screenshot(page, name) {
  if (process.env.DIAGRAM_SCREENSHOTS) {
    await page.screenshot({ path: path.join(process.env.DIAGRAM_SCREENSHOTS, `${name}.png`) });
  }
}

const effectiveFont = (el) => {
  const svg = el.closest('svg');
  const matrix = svg.getScreenCTM();
  return parseFloat(getComputedStyle(el).fontSize) * Math.hypot(matrix.a, matrix.b);
};

const contrast = (first, second) => {
  const luminance = (color) => color.match(/\d+/g).slice(0, 3).map(Number).map(value => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
  const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
};

async function radiologyMetrics(page) {
  return page.locator('.rac-fig').evaluate((figure, effectiveFontText) => {
    const effectiveFont = new Function(`return (${effectiveFontText})`)();
    const visible = el => !!el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
    const mobile = figure.querySelector('.rac-svg--mobile');
    const desktop = figure.querySelector('.rac-svg:not(.rac-svg--mobile)');
    return {
      mobile: visible(mobile), desktop: visible(desktop), legend: visible(figure.querySelector('.rac-legend')),
      mobileText: [...mobile.querySelectorAll('text')].map(el => ({ text: el.textContent, size: effectiveFont(el), box: el.getBBox().width })),
      desktopText: [...desktop.querySelectorAll('.rac-axis-label, .rac-label')].map(el => ({ text: el.textContent.trim(), size: effectiveFont(el) })),
      legendSize: parseFloat(getComputedStyle(figure.querySelector('.rac-legend li')).fontSize),
      legendItems: [...figure.querySelectorAll('.rac-legend li')].map(el => el.textContent.trim()),
      chartWidth: figure.getBoundingClientRect().width,
      pageWidth: document.documentElement.scrollWidth,
      viewport: innerWidth,
    };
  }, effectiveFont.toString());
}

test('diagram sources preserve both radiology curves and a labeled ZTA scroll fallback', async () => {
  const radiology = await readFile(radiologySource, 'utf8');
  const zta = await readFile(ztaSource, 'utf8');
  assert.match(radiology, /class="rac-svg rac-svg--mobile"[\s\S]*?viewBox="0 0 320 228"/);
  assert.match(radiology, /class="rac-legend" aria-label="Chart legend"/);
  assert.match(radiology, /x="782" y="125"[^>]+class="rac-label rac-label--actual"/);
  assert.match(radiology, /x="782" y="225"[^>]+class="rac-label rac-label--naive"/);
  assert.match(radiology, /href="#rac-data">Read chart as text/);
  assert.match(radiology, /id="rac-data" tabindex="-1"/);
  assert.match(radiology, /class="rac-svg rac-svg--mobile"[\s\S]*?rac-line--ai[\s\S]*?rac-line--naive[\s\S]*?rac-line--actual/);
  assert.match(radiology, /aria-controls="rac-panel-actual"/);
  assert.match(radiology, /aria-controls="rac-panel-naive"/);
  assert.match(zta, /id="zwrap" role="region" tabindex="0" aria-label="Zero Trust architecture diagram" aria-describedby="zwrapCue"/);
  assert.match(zta, /<p class="zwrap-cue" id="zwrapCue">[^<]*Scroll horizontally[^<]*arrow keys[^<]*text list/);
  assert.match(zta, /<summary>Read all components as a text list<\/summary>/);
  assert.match(zta, /href="#ztext" data-ztext-jump>Read all components as a text list/);
  assert.match(zta, /E3, E5, and E7 are Microsoft 365 licensing tiers/);
  assert.match(zta, /mobile \? 1440 : 0/);
  assert.match(zta, /e\.target\.closest\?\.\("#zwrap"\) && \["ArrowLeft", "ArrowRight", "PageUp", "PageDown"\]\.includes\(e\.key\)\)/);
  assert.match(zta, /if \(wrap\.scrollWidth > wrap\.clientWidth\) return/);
});

test('radiology mobile chart keeps readable axis/annotation text and an accessible legend without scrolling', async () => {
  await withBrowser(async (browser, base) => {
    for (const width of [320, 390, 768]) {
      const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce' });
      await page.goto(`${base}${radiologyRoute}`);
      await page.locator('.rac-fig').scrollIntoViewIfNeeded();
      const m = await radiologyMetrics(page);
      assert.equal(m.mobile, width <= 720, `${width}: mobile chart visibility`);
      assert.equal(m.desktop, width > 720, `${width}: desktop chart visibility`);
      assert.equal(m.legend, width <= 720, `${width}: legend visibility`);
      assert.ok(m.pageWidth <= width, `${width}: page overflow ${m.pageWidth}`);
      assert.equal(await page.getByRole('link', { name: 'Read chart as text' }).isVisible(), true);
      assert.match(await page.locator('#rac-data').innerText(), /1,208.*520,000/);
      if (width <= 720) {
        assert.equal(await page.locator('.rac-svg--mobile .rac-line--naive').evaluate(el => getComputedStyle(el).opacity), '1');
        for (const text of m.mobileText) assert.ok(text.size >= 11.5, `${width}: ${text.text} is ${text.size}px`);
        assert.ok(m.legendSize >= 13, `${width}: legend font ${m.legendSize}`);
        assert.deepEqual(m.legendItems, [
          'AI scan-reading benchmark: rises', 'Actual: 1,208 residencies, ~$520K avg', 'Naive forecast: stop training; demand falls',
        ]);
        assert.equal(await page.getByRole('img', { name: /2015 to 2025: AI/ }).count(), 1);
        assert.equal(await page.getByRole('img', { name: /Chart from 2015/ }).count(), 0);
        assert.equal(await page.getByRole('list', { name: 'Chart legend' }).count(), 1);
        if (width === 390) {
          const lines = await page.locator('.rac-legend-actual > span:last-child').evaluate(el => {
            const range = document.createRange(); range.selectNodeContents(el);
            return new Set([...range.getClientRects()].map(rect => Math.round(rect.top))).size;
          });
          assert.equal(lines, 1, 'mobile Actual legend should fit on one line at 390px');
        }
        const actual = page.getByRole('tab', { name: /Actual Outcome/ });
        const naive = page.getByRole('tab', { name: /Naive Replacement/ });
        await actual.focus();
        await page.keyboard.press('ArrowRight');
        assert.equal(await naive.getAttribute('aria-selected'), 'true');
        assert.equal(await naive.evaluate(el => el === document.activeElement), true);
        assert.equal(await page.getByRole('tabpanel', { name: /Naive Replacement/ }).isVisible(), true);
        assert.equal(await page.getByRole('tabpanel', { name: /Actual Outcome/ }).count(), 0);
        await page.keyboard.press('Home');
        assert.equal(await actual.getAttribute('aria-selected'), 'true');
        assert.equal(await page.getByRole('tabpanel', { name: /Actual Outcome/ }).isVisible(), true);
        await page.getByRole('button', { name: 'Replay curve' }).click();
        assert.equal(await page.locator('.rac-stage').evaluate(el => el.classList.contains('is-replaying')), true);
        assert.equal(await page.locator('.rac-svg--mobile .rac-line--actual').evaluate(el => getComputedStyle(el).animationName), 'none');
        assert.equal(await page.locator('.rac-svg--mobile .rac-line--naive').evaluate(el => getComputedStyle(el).strokeDasharray), '8px, 5px');
      } else if (width === 768) {
        for (const text of m.desktopText) assert.ok(text.size >= 11, `${width}: ${text.text} is ${text.size}px`);
      }
      if (width === 390) {
        await page.locator('.rac-fig').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
        await screenshot(page, 'radiology-mobile');
      }
      if (width === 768) await screenshot(page, 'radiology-tablet');
      await page.close();
    }
  });
});

test('ZTA mobile map has a labeled keyboard scroll region, readable scale, and an interactive text alternative', async () => {
  await withBrowser(async (browser, base) => {
    for (const width of [320, 390, 768]) {
      const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce' });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(`${base}${ztaRoute}?embed=1`);
      const region = page.getByRole('region', { name: 'Zero Trust architecture diagram' });
      await region.waitFor();
      const cue = page.locator('#zwrapCue');
      assert.equal(await cue.isVisible(), true);
      assert.match(await region.getAttribute('aria-describedby'), /zwrapCue/);
      assert.equal(await region.getAttribute('tabindex'), '0');
      assert.equal(await page.locator('#ztext').isVisible(), true);
      const metrics = await region.evaluate(el => {
        const stage = el.querySelector('#stage');
        const scale = parseFloat(stage.style.transform.match(/scale\(([^)]+)/)[1]);
        return { width: el.clientWidth, scroll: el.scrollWidth, scale, canvas: el.querySelector('#zcanvas').offsetWidth, font: parseFloat(getComputedStyle(el.querySelector('.row')).fontSize) * scale, title: parseFloat(getComputedStyle(el.querySelector('.ph')).fontSize) * scale, fallback: getComputedStyle(document.querySelector('#ztext')).display };
      });
      assert.ok(metrics.scroll > metrics.width, `${width}: map should scroll inside the region`);
      assert.ok(metrics.canvas >= 1440, `${width}: map minimum width ${metrics.canvas}`);
      assert.ok(metrics.scale >= 1, `${width}: scale ${metrics.scale}`);
      assert.ok(metrics.font >= 13, `${width}: map font ${metrics.font}`);
      assert.ok(metrics.title >= 16, `${width}: pillar title ${metrics.title}`);
      const firstView = await region.evaluate(el => {
        const rect = el.getBoundingClientRect();
        const identities = el.querySelector('[data-pillar="Identities"]').getBoundingClientRect();
        const connector = el.querySelector('[data-path-index="1"]');
        const mobilePath = connector.getAttribute('d');
        return { identities: identities.top - rect.top, mobilePath, arrow: connector.getAttribute('marker-end') };
      });
      assert.ok(firstView.identities <= 20, `${width}: identity entry is ${firstView.identities}px below the scrollport`);
      assert.equal(firstView.mobilePath, 'M175,190 V201');
      assert.equal(firstView.arrow, 'url(#arr)');
      const signals = await region.evaluate(el => {
        const rect = el.getBoundingClientRect();
        const strong = el.querySelector('[data-id="strongauth"]').getBoundingClientRect();
        const endpoints = el.querySelector('[data-pillar="Endpoints"]').getBoundingClientRect();
        const others = ['reqenh', 'devcomp', 'risk'].map(id => {
          const box = el.querySelector(`[data-id="${id}"]`).getBoundingClientRect();
          return { id, top: box.top - rect.top, bottom: box.bottom - rect.top, right: box.right - rect.left };
        });
        return { strong: strong.top - rect.top, right: strong.right - rect.left, endpoints: endpoints.top - rect.top, others };
      });
      assert.ok(signals.strong <= 150 && signals.right <= metrics.width && signals.endpoints <= 440, `${width}: initial signals do not fit ${JSON.stringify(signals)}`);
      assert.ok(signals.others.every(signal => signal.right <= metrics.width && signal.top <= 480), `${width}: remaining signals are off-screen ${JSON.stringify(signals)}`);
      assert.ok(signals.endpoints >= signals.others.find(signal => signal.id === 'risk').top + 50, `${width}: endpoints interrupt the signals ${JSON.stringify(signals)}`);
      const request = signals.others.find(signal => signal.id === 'reqenh');
      const device = signals.others.find(signal => signal.id === 'devcomp');
      assert.ok(device.top - request.bottom >= 8 && device.top - request.bottom <= 30, `${width}: gap between Signals is too large ${JSON.stringify(signals)}`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      const initialTier = await page.locator('[data-tier="ZTA"]').getAttribute('aria-pressed');
      assert.equal(initialTier, 'true');
      await region.focus();
      await page.keyboard.press('ArrowRight');
      await page.waitForFunction(() => document.querySelector('#zwrap').scrollLeft > 0);
      assert.equal(await page.locator('[data-tier="ZTA"]').getAttribute('aria-pressed'), 'true');
      await page.keyboard.press('ArrowLeft');
      await page.waitForFunction(() => document.querySelector('#zwrap').scrollLeft < 30);
      assert.equal(await page.locator('[data-tier="ZTA"]').getAttribute('aria-pressed'), 'true');
      await page.locator('[data-tier="E5"]').click();
      await page.locator('#ztext summary').click();
      const ids = await page.locator('#stage [data-id]').evaluateAll(els => [...new Set(els.map(el => el.dataset.id))].sort());
      const fallbackIds = await page.locator('#ztextList button').evaluateAll(els => els.map(el => el.dataset.gid).sort());
      assert.deepEqual(fallbackIds, ids);
      assert.equal(await page.locator('#ztextList button[data-gid="human"]').getByText('Full at E5').count(), 1);
      await page.locator('#ztextList button[data-gid="human"]').focus();
      await page.keyboard.press('4');
      assert.equal(await page.locator('[data-tier="E7"]').getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('#ztextList button[data-gid="human"]').evaluate(el => el === document.activeElement), true);
      await page.keyboard.press('3');
      assert.equal(await page.locator('[data-tier="E5"]').getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('#ztextList button[data-gid="human"]').evaluate(el => el === document.activeElement), true);
      await page.keyboard.press('Enter');
      assert.equal(await page.locator('#detail').evaluate(el => el === document.activeElement), true);
      assert.match(await page.locator('#detail').innerText(), /Identities · Human/);
      assert.equal(await page.locator('#ztextList button[data-gid="human"]').getAttribute('aria-pressed'), 'true');
      await page.locator('[data-tier="E7"]').click();
      assert.equal(await page.locator('#ztextList button[data-gid="agent"]').getByText('Full at E7').count(), 1);
      assert.equal(await page.locator('#detail .status').innerText(), 'E7: Full coverage (from E5)');
      const products = await region.evaluate(el => {
        const rect = el.getBoundingClientRect();
        const endpoints = el.querySelector('[data-pillar="Endpoints"]').getBoundingClientRect();
        const callout = el.querySelector('[data-callout="1"]');
        const box = callout.getBoundingClientRect();
        const next = el.querySelector('[data-callout="3"]').getBoundingClientRect();
        return { top: box.top - rect.top, gap: box.top - endpoints.bottom, legendGap: next.top - box.bottom, visible: getComputedStyle(callout).display !== 'none' };
      });
      assert.ok(products.visible && products.top >= 550 && products.gap >= 8 && products.legendGap >= 8, `${width}: product callout overlaps or is hidden ${JSON.stringify(products)}`);
      assert.deepEqual(await page.locator('#stage .row[data-id="agent"]').evaluate(el => ({ text: getComputedStyle(el.querySelector('.nm')).color, background: getComputedStyle(el).backgroundColor })), { text: 'rgb(252, 250, 242)', background: 'rgb(15, 37, 64)' });
      const clipped = await page.locator('#stage .row').evaluateAll(rows => rows.filter(row => {
        const name = row.querySelector('.nm').getBoundingClientRect();
        const badge = row.querySelector('.st').getBoundingClientRect();
        const box = row.getBoundingClientRect();
        return name.right > badge.left + 1 || badge.right > box.right + 1;
      }).map(row => row.dataset.id));
      assert.deepEqual(clipped, [], `${width}: names/statuses clipped`);
      await page.locator('#ztext summary').click();
      assert.equal(await page.locator('#ztextList').isVisible(), false);
      assert.deepEqual(errors, []);
      if (width === 390) {
        await cue.evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
        await screenshot(page, 'zta-mobile');
      }
      await page.close();
    }
  });
});

test('ZTA desktop fit and radiology desktop chart stay available', async () => {
  await withBrowser(async (browser, base) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto(`${base}${ztaRoute}`);
    await page.locator('#stage .zc').first().waitFor();
    assert.equal(await page.locator('#zwrapCue').isVisible(), false);
    assert.equal(await page.locator('#ztext').isVisible(), true);
    assert.equal(await page.locator('[data-ztext-jump]').isVisible(), true);
    assert.equal(await page.locator('.ztier-help').isVisible(), true);
    const desktopPosition = await page.locator('[data-pillar="Identities"]').evaluate(el => ({ top: el.style.top, callout: document.querySelector('[data-callout="1"]').style.top, path: document.querySelector('[data-path-index="1"]').getAttribute('d') }));
    assert.deepEqual(desktopPosition, { top: '296px', callout: '178px', path: 'M300,360 V448 H330' });
    const connector = await page.locator('#lines > path').first().evaluate(el => ({ stroke: getComputedStyle(el).stroke, width: parseFloat(getComputedStyle(el).strokeWidth), paper: getComputedStyle(document.querySelector('#stage')).backgroundColor }));
    assert.ok(contrast(connector.stroke, connector.paper) >= 3, `connector contrast ${JSON.stringify(connector)}`);
    assert.ok(connector.width >= 2, `connector width ${JSON.stringify(connector)}`);
    const node = await page.locator('#stage .node').first().evaluate(el => ({ border: getComputedStyle(el).borderTopColor, paper: getComputedStyle(document.querySelector('#stage')).backgroundColor }));
    assert.ok(contrast(node.border, node.paper) >= 3, `node outline contrast ${JSON.stringify(node)}`);
    await page.locator('[data-ztext-jump]').click();
    assert.equal(await page.locator('#ztext').getAttribute('open'), '');
    assert.equal(await page.locator('#ztext summary').evaluate(el => el === document.activeElement), true);
    assert.equal(await page.locator('#zwrap').evaluate(el => el.scrollWidth <= el.clientWidth), true);
    assert.equal(await page.locator('#stage').evaluate(el => parseFloat(el.style.transform.match(/scale\(([^)]+)/)[1]) < 1), true);
    await page.locator('[data-tier="E5"]').click();
    assert.equal(await page.locator('[data-tier="E5"]').getAttribute('aria-pressed'), 'true');
    await page.goto(`${base}${radiologyRoute}`);
    const m = await radiologyMetrics(page);
    assert.equal(m.desktop, true);
    assert.equal(m.mobile, false);
    assert.equal(m.legend, false);
    assert.equal(await page.getByRole('img', { name: /Chart from 2015/ }).count(), 1);
    assert.equal(await page.locator('.rac-label--naive').first().evaluate(el => getComputedStyle(el).fill), 'rgb(28, 28, 28)');
    await page.locator('.rac-fig').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await screenshot(page, 'radiology-desktop');
    await page.close();
  });
});
