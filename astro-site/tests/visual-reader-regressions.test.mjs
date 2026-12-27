import assert from 'node:assert/strict';
import test from 'node:test';
import AxeBuilder from '@axe-core/playwright';
import { browserOptions, closeServer, launchBrowser, startStaticServer, VIEWPORTS, visit } from './helpers/visual-qa.mjs';

const mobile = VIEWPORTS.find(v => v.name === 'mobile');
const desktop = VIEWPORTS.find(v => v.name === 'desktop');

async function setup(t, viewport, options = {}) {
  const { server, baseUrl } = await startStaticServer();
  const browser = await launchBrowser();
  t.after(async () => { await browser.close(); await closeServer(server); });
  const context = await browser.newContext(browserOptions(viewport, { reducedMotion: 'reduce', ...options }));
  const page = await context.newPage();
  return { page, baseUrl, browser };
}

const scrollFigures = [
  ['/tech/copilot-pr-sessions/', 'PR state diagram'],
  ['/tech/cyberpath/', 'Career progression ladder diagram'],
  ['/tech/m365-e3-e5-e7-security-coverage/', 'Coverage matrix'],
  ['/tech/managing-mcp-connections/', 'MCP connection diagram'],
];

test('wide figures announce side scrolling and respond to a focused keyboard', { timeout: 45000 }, async t => {
  const { page, baseUrl, browser } = await setup(t, mobile);
  const widePage = await browser.newPage(browserOptions(desktop, { reducedMotion: 'reduce' }));
  for (const [route, name] of scrollFigures) {
    await visit(page, baseUrl, route);
    const region = page.getByRole('region', { name, exact: true });
    const hintId = await region.getAttribute('aria-describedby');
    const hint = page.locator(`#${hintId}`);
    assert.ok(await hint.isVisible(), route);
    assert.match(await hint.innerText(), /Scroll sideways/);
    assert.ok(await region.evaluate(el => el.scrollWidth > el.clientWidth), route);
    await region.press('ArrowRight');
    await page.waitForFunction(id => document.querySelector(`[aria-describedby="${id}"]`).scrollLeft > 0, hintId);
    assert.equal(await region.evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle === 'solid'), true, route);
    if (name === 'PR state diagram') {
      await page.locator('[data-cpr-mode="stale"]').tap();
      assert.ok(await page.locator('.cpr-note--stale').isVisible());
      assert.equal(await region.locator('.cpr-readout').count(), 0, 'Readout must not move with the diagram');
      assert.equal(await page.locator('[data-cpr-mode="stale"]').getAttribute('aria-pressed'), 'true');
      const colors = await page.locator('.cpr-loop-text').evaluate(el => [getComputedStyle(el).fill, getComputedStyle(el.previousElementSibling).fill]);
      assert.ok(contrast(...colors) >= 4.5, `Re-scope SVG label: ${colors.join(' on ')}`);
      const button = await new AxeBuilder({ page }).include('[data-cpr-mode="stale"]').withRules(['color-contrast']).analyze();
      assert.deepEqual(button.violations.map(v => v.id), []);
    }
    const result = await new AxeBuilder({ page }).include(`#${hintId}`).withRules(['color-contrast']).analyze();
    assert.deepEqual(result.violations.map(v => v.id), [], route);
    await visit(widePage, baseUrl, route);
    const regionWide = widePage.getByRole('region', { name, exact: true });
    const scrolls = await regionWide.evaluate(el => el.scrollWidth > el.clientWidth + 1);
    assert.equal(await widePage.locator(`#${hintId}`).isVisible(), scrolls, route);
  }
  const fallback = await browser.newPage(browserOptions(mobile, { javaScriptEnabled: false }));
  await visit(fallback, baseUrl, scrollFigures[0][0]);
  assert.ok(await fallback.locator('#cpr-scroll-hint').isVisible());
  const fallbackRegion = fallback.getByRole('region', { name: scrollFigures[0][1] });
  assert.ok(await fallbackRegion.evaluate(el => el.tabIndex === 0 && el.scrollWidth > el.clientWidth));
  assert.ok(await fallback.locator('.cpr-note--clean').isVisible());
});

function contrast(a, b) {
  const lum = rgb => rgb.match(/\d+/g).slice(0, 3).reduce((sum, x, i) => {
    const v = Number(x) / 255;
    return sum + (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][i];
  }, 0);
  const [dark, light] = [lum(a), lum(b)].sort((x, y) => x - y);
  return (light + .05) / (dark + .05);
}

test('figure playback keeps the active mobile diagram card in view without moving focus', { timeout: 30000 }, async t => {
  const { page, baseUrl } = await setup(t, mobile);
  for (const [route, button, region, current, card] of [
    [scrollFigures[0][0], '[data-cpr-replay]', '.cpr-stage', '[data-active-node="3"]', '[data-cpr-node="3"] .cpr-box'],
    [scrollFigures[1][0], '[data-stage-stepthrough]', '.cp-stage', '[data-active-stage="senior"]', '[data-node="senior"] .cp-card'],
  ]) {
    await visit(page, baseUrl, route);
    await page.locator(button).press('Enter');
    await page.waitForSelector(`${region}${current}`);
    const result = await page.locator(region).evaluate((el, card) => {
      const frame = el.getBoundingClientRect();
      const active = el.querySelector(card).getBoundingClientRect();
      return { left: el.scrollLeft, fits: active.left >= frame.left && active.right <= frame.right + 1 };
    }, card);
    assert.ok(result.left > 0 && result.fits, `${route}: ${JSON.stringify(result)}`);
    assert.ok(await page.locator(button).evaluate(el => el === document.activeElement));
    if (region === '.cp-stage') {
      const example = page.locator('.cp-example');
      assert.match(await example.innerText(), /Sr\. Security Technical Specialist/);
      assert.ok(await example.evaluate(el => !el.closest('[data-diagram-scroll]') && el.scrollWidth <= el.clientWidth));
    }
  }
});

test('archive and website presentation expose one link per reader destination', { timeout: 20000 }, async t => {
  const { page, baseUrl } = await setup(t, mobile, { javaScriptEnabled: false });
  await visit(page, baseUrl, '/archive/');
  const records = await page.locator('.archive-record').evaluateAll(els => els.map(el => ({
    href: el.dataset.permalink,
    links: [...el.querySelectorAll('a[href]')].map(a => a.getAttribute('href')),
    title: el.querySelector('h3 a')?.textContent?.trim(),
  })));
  assert.ok(records.length);
  for (const { href, links, title } of records) {
    assert.deepEqual(links, [href]);
    assert.ok(title);
  }
  const article = '/tech/how-my-website-becomes-a-presentation/';
  await visit(page, baseUrl, article);
  assert.equal(await page.locator(`a[href="${article}present/"]`).count(), 1);
});

test('figure and source labels stay legible and bounded at phone width', { timeout: 45000 }, async t => {
  const { page, baseUrl } = await setup(t, mobile);
  await visit(page, baseUrl, '/tech/first-pull-request/');
  assert.ok(await page.locator('.wig-label').evaluateAll(els => els.length > 0 && els.every(el => {
    const text = el.getBoundingClientRect();
    const plot = el.ownerSVGElement.getBoundingClientRect();
    const renderedFont = parseFloat(getComputedStyle(el).fontSize) * el.getScreenCTM().a;
    return renderedFont >= 11 && text.left >= plot.left && text.right <= plot.right;
  })));
  await visit(page, baseUrl, '/business/learning/');
  const arc = page.locator('.df-arc-label');
  assert.match(await arc.innerText(), /Compounds back/);
  await page.locator('[data-df-mode="lookup"]').tap();
  assert.match(await arc.innerText(), /No return loop/);
  assert.ok(await arc.evaluate(el => parseFloat(getComputedStyle(el).fontSize) >= 12));
  await visit(page, baseUrl, '/tech/m365-e3-e5-e7-security-coverage/');
  assert.equal(await page.locator('.cell.partial').first().evaluate(el => getComputedStyle(el).backgroundSize.split(',')[0]), '5px 100%');
  await visit(page, baseUrl, '/tech/entra-agent-id-agent-365-visibility-observability/');
  const signals = page.locator('a[href="https://opentelemetry.io/docs/concepts/signals"]');
  assert.equal(await signals.innerText(), 'OpenTelemetry: Signals');
  assert.ok(await signals.evaluate(el => [...el.getClientRects()].every(r => r.right < innerWidth - 12)));
  await visit(page, baseUrl, '/tech/ai-transformation-is-not-a-second-stack/');
  assert.ok(await page.locator('.ts-era--now .ts-unit').evaluateAll(els => els.length > 0 && els.every(el => getComputedStyle(el).borderTopColor === 'rgb(252, 250, 242)')));
});

test('repository timeline fits complete names and resume annotations do not cross text', { timeout: 30000 }, async t => {
  const { page, baseUrl, browser } = await setup(t, desktop);
  const phoneContext = await browser.newContext(browserOptions(mobile, { reducedMotion: 'reduce' }));
  const phone = await phoneContext.newPage();
  for (const view of [page, phone]) {
    await visit(view, baseUrl, '/tech/four-repos-that-taught-me-ai/');
    const labels = await view.locator('.fr-step-name').evaluateAll(els => els.map(el => {
      const text = document.createRange();
      text.selectNodeContents(el);
      const bounds = el.getBoundingClientRect();
      return { label: el.textContent.trim(), fits: [...text.getClientRects()].every(r => r.right <= bounds.right + 1) };
    }));
    assert.ok(labels.some(({ label }) => label === 'BoardGameWebAppWedding2025'));
    assert.ok(labels.every(({ fits }) => fits), JSON.stringify(labels));
    await visit(view, baseUrl, '/career/my-resume-forgot-i-could-sell/');
    const marks = await view.locator('.annotated-summary, .annotated-education').evaluateAll(els => els.map(el => ({
      note: el.nextElementSibling?.textContent?.trim(),
      gap: el.nextElementSibling?.getBoundingClientRect().top - el.getBoundingClientRect().bottom,
      border: getComputedStyle(el).borderLeftWidth,
    })));
    assert.equal(marks.length, 2);
    assert.ok(marks.every(({ gap, border }) => gap >= 3 && parseFloat(border) >= 2), JSON.stringify(marks));
    assert.match(marks[1].note, /^Keep all 20/);
    const noteGap = await view.locator('.replacement-note').evaluate(note => note.closest('.resume-page').getBoundingClientRect().bottom - note.getBoundingClientRect().bottom);
    assert.ok(noteGap >= 0 && noteGap < 64, `Last annotated page ends ${noteGap}px below its final note`);
    const result = await new AxeBuilder({ page: view }).include('.annotated-education + aside').withRules(['color-contrast']).analyze();
    assert.deepEqual(result.violations.map(v => v.id), []);
  }
});

test('Walking Deck keeps slide content above its HUD and loads intro photos', { timeout: 30000 }, async t => {
  const { page, baseUrl, browser } = await setup(t, mobile);
  await visit(page, baseUrl, '/career/walking-deck/present/');
  await page.waitForFunction(() => [...document.querySelectorAll('.wd-collage img')].every(img => img.complete && img.naturalWidth));
  const safe = await page.locator('.wd-slide.is-current').evaluate(el => {
    const bottom = el.getBoundingClientRect().bottom;
    const hud = document.querySelector('.wd-hud').getBoundingClientRect().top;
    el.scrollTop = el.scrollHeight;
    const caption = el.querySelector('.wd-collage figure:last-child figcaption').getBoundingClientRect();
    return { bottom, hud, caption: { top: caption.top, bottom: caption.bottom } };
  });
  assert.ok(safe.bottom < safe.hud && safe.caption.bottom < safe.hud && safe.caption.top > 0, JSON.stringify(safe));
  await page.locator('[data-present-next]').tap();
  await page.waitForSelector('#signal-cover.is-current', { timeout: 5000 });
  const signalFlow = await page.locator('#signal-cover').evaluate(el => {
    const thesis = el.querySelector('.wd-thesis').getBoundingClientRect();
    const portrait = el.querySelector('.wd-portrait').getBoundingClientRect();
    return { thesisBottom: thesis.bottom, portraitTop: portrait.top };
  });
  assert.ok(signalFlow.thesisBottom < signalFlow.portraitTop, JSON.stringify(signalFlow));
  const widePage = await browser.newPage(browserOptions(desktop, { reducedMotion: 'reduce' }));
  await visit(widePage, baseUrl, '/career/walking-deck/present/');
  await widePage.locator('[data-present-next]').press('Enter');
  const bounds = await widePage.locator('#signal-cover.is-current').evaluate(el => {
    const bottom = el.getBoundingClientRect().bottom;
    const hud = document.querySelector('.wd-hud').getBoundingClientRect().top;
    return { bottom, hud };
  });
  assert.ok(bounds.bottom < bounds.hud, JSON.stringify(bounds));
});

test('homepage links to its main archive at most twice, apart from the distinct notebook view', { timeout: 20000 }, async t => {
  const { page, baseUrl } = await setup(t, desktop);
  await visit(page, baseUrl, '/');
  assert.equal(await page.locator('a[href="/archive/"]').count(), 2);
  assert.equal(await page.locator('a[href="/archive/?desk=notebook"]').count(), 1);
});

test('the mobile About heading clears the paper-to-navy cut', { timeout: 20000 }, async t => {
  const { page, baseUrl } = await setup(t, mobile);
  await visit(page, baseUrl, '/');
  const { cut, labelTop } = await page.locator('.home-about-band').evaluate(el => {
    const points = getComputedStyle(el, '::before').clipPath.slice(8, -1).split(',').slice(0, 5);
    const cut = Math.max(...points.map(point => {
      const value = point.trim().split(/\s+/).at(-1);
      return value.endsWith('%') ? parseFloat(value) / 100 * el.offsetHeight : parseFloat(value);
    }));
    return { cut, labelTop: el.querySelector('.eyebrow').getBoundingClientRect().top - el.getBoundingClientRect().top };
  });
  assert.ok(labelTop - cut >= 8, `Label starts ${labelTop}px into the section, cut extends ${cut}px`);
});