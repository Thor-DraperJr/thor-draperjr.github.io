import assert from 'node:assert/strict';
import test from 'node:test';
import AxeBuilder from '@axe-core/playwright';
import { VIEWPORTS, browserOptions, closeServer, evidence, launchBrowser, renderedElement, startStaticServer, visit } from './helpers/visual-qa.mjs';

const laptop = VIEWPORTS.find((vp) => vp.name === 'laptop');
const mobile = VIEWPORTS.find((vp) => vp.name === 'mobile');

async function check(page, label, fn) {
  try { return await fn(); }
  catch (error) { await evidence(page, `failure-interaction-${label}`, { details: { label, error: error.stack } }); throw error; }
}
async function focus(page, selector) {
  await page.keyboard.press('Tab'); // Ensure :focus-visible matches even after pointer interaction.
  await page.locator(selector).focus();
  assert.equal(await page.evaluate((selector) => document.activeElement === document.querySelector(selector), selector), true, `${selector} must hold focus`);
  assert.notEqual((await renderedElement(page, selector)).outline, 'none', `${selector} must show a focus outline`);
}
async function visible(page, selector) { await page.locator(selector).first().waitFor({ state: 'visible' }); assert.equal(await page.locator(selector).first().isVisible(), true, `${selector} should be visible`); }
async function hidden(page, selector) { assert.equal(await page.locator(selector).first().isVisible(), false, `${selector} should be hidden`); }
async function attribute(page, selector, name, value) { assert.equal(await page.locator(selector).getAttribute(name), value, `${selector} ${name}`); }
async function text(page, selector, value) { assert.match((await page.locator(selector).textContent()).trim(), value); }
async function touch(page, selector, minimum = 44) {
  const box = await page.locator(selector).boundingBox();
  assert.ok(box && box.width >= minimum && box.height >= minimum, `${selector} touch target must be at least ${minimum}x${minimum}: ${JSON.stringify(box)}`);
  await page.locator(selector).tap();
}
async function setup(t, vp, extras) {
  const { server, baseUrl } = await startStaticServer();
  const browser = await launchBrowser();
  t.after(async () => { await browser.close(); await closeServer(server); });
  const context = await browser.newContext(browserOptions(vp, extras));
  const page = await context.newPage();
  return { page, baseUrl };
}

for (const vp of [laptop, mobile]) {
  test(`homepage tabs and CTA work by ${vp.name === 'mobile' ? 'touch' : 'keyboard and pointer'}`, { timeout: 60000 }, async (t) => {
    const { page, baseUrl } = await setup(t, vp);
    await visit(page, baseUrl, '/');
    await check(page, `${vp.name}-home`, async () => {
      await visible(page, '#panel-ai-agents');
      await hidden(page, '#panel-security-cloud');
      await visible(page, '.hero-read-link');
      assert.equal(await page.locator('.home-latest-card a').count(), 1);
      assert.equal(await page.locator('.home-latest-card a').getAttribute('href'), '/tech/when-ai-app-becomes-an-agent/');
      assert.equal(await page.locator('.home-stage .button-ghost').evaluate(el => getComputedStyle(el).borderTopColor), 'rgb(165, 222, 228)');
      if (vp.name === 'mobile') {
        const credential = await page.locator('.home-cred-strip li span').evaluate(el => {
          const range = document.createRange(); range.selectNodeContents(el);
          return { text: el.textContent, lines: range.getClientRects().length };
        });
        assert.deepEqual(credential, { text: 'Microsoft (HLS)', lines: 1 });
      }
      await focus(page, '[data-track-tab="ai-agents"]');
      if (vp.name === 'mobile') {
        await touch(page, '[data-track-tab="security-cloud"]');
      } else {
        await page.keyboard.press('ArrowRight');
      }
      await attribute(page, '[data-track-tab="security-cloud"]', 'aria-selected', 'true');
      await visible(page, '#panel-security-cloud');
      await hidden(page, '#panel-ai-agents');
      if (vp.name === 'laptop') {
        assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-track-tab')), 'security-cloud');
        await page.keyboard.press('ArrowLeft');
        await attribute(page, '[data-track-tab="ai-agents"]', 'aria-selected', 'true');
        await page.locator('[data-track-tab="security-cloud"]').click();
      }
      await evidence(page, `home-${vp.name}-tab-changed`);
      const cta = page.locator('.home-stage .button').first();
      assert.equal(await cta.getAttribute('href'), '#living-guides-heading');
      if (vp.name === 'mobile') await touch(page, '.home-stage .button');
      else { await focus(page, '.home-stage .button'); await page.keyboard.press('Enter'); }
      await page.waitForURL('**/#living-guides-heading');
      await visible(page, '#living-guides-heading');
      const archive = page.locator('.home-stage .button-ghost');
      assert.equal(await archive.getAttribute('href'), '/archive/');
      if (vp.name === 'mobile') await touch(page, '.home-stage .button-ghost');
      else await archive.click();
      await page.waitForURL('**/archive/');
    });
  });

  test(`archive filters, search empty state and mobile disclosure work (${vp.name})`, { timeout: 60000 }, async (t) => {
    const { page, baseUrl } = await setup(t, vp);
    await visit(page, baseUrl, '/archive/');
    await check(page, `${vp.name}-archive`, async () => {
      const baseline = Number(await page.locator('[data-archive-count]').textContent());
      assert.ok(baseline > 10);
      if (vp.name === 'mobile') {
        const toggle = page.locator('[data-mobile-archive-toggle]:visible').first();
        const section = toggle.locator('xpath=..');
        const collapsed = section.locator('[data-mobile-collapsed]');
        assert.ok(await collapsed.count() > 0);
        await touch(page, '[data-mobile-archive-toggle]:visible >> nth=0');
        assert.equal(await collapsed.count(), 0);
        await evidence(page, 'archive-mobile-expanded');
      }
      if (vp.name === 'mobile') await touch(page, '[data-archive-desk="notebook"]');
      else { await focus(page, '[data-archive-desk="notebook"]'); await page.keyboard.press('Enter'); }
      await attribute(page, '[data-archive-desk="notebook"]', 'aria-pressed', 'true');
      assert.match(page.url(), /desk=notebook/);
      assert.ok(Number(await page.locator('[data-archive-count]').textContent()) < baseline);
      assert.equal(await page.locator('.archive-record:not([hidden]):not([data-desk="notebook"])').count(), 0);
      if (vp.name === 'mobile') await touch(page, '[data-archive-desk=""]');
      else await page.locator('[data-archive-desk=""]').click();
      await page.locator('[data-archive-topic="career"]').click();
      await attribute(page, '[data-archive-topic="career"]', 'aria-pressed', 'true');
      assert.ok(Number(await page.locator('[data-archive-count]').textContent()) < baseline);
      await page.locator('[data-archive-search]').fill('zzzz-no-record-visual-qa');
      await text(page, '[data-archive-count]', /^0$/);
      await visible(page, '[data-archive-empty]');
      await text(page, '[data-archive-query]', /zzzz-no-record-visual-qa/);
      await evidence(page, `archive-${vp.name}-empty`);
      await page.locator('[data-archive-search]').fill('');
      assert.ok(Number(await page.locator('[data-archive-count]').textContent()) > 0);
      await hidden(page, '[data-archive-empty]');
      await page.locator('[data-archive-topic=""]').click();
      await text(page, '[data-archive-count]', new RegExp(`^${baseline}$`));
    });
  });
}

test('deck keyboard navigation, focus, cues and exits work without trapping users', { timeout: 60000 }, async (t) => {
  const { page, baseUrl } = await setup(t, laptop, { reducedMotion: 'reduce' });
  for (const [route, first, next, count, exit] of [
    ['/career/walking-deck/present/', '#signal-human', '#signal-cover', '05', '/'],
    ['/tech/first-pull-request/present/', '#fpr-cover', '#fpr-safety', '10', '/tech/first-pull-request/'],
    ['/tech/how-my-website-becomes-a-presentation/present/', '#vw-ask', '#vw-rules', '05', '/tech/how-my-website-becomes-a-presentation/'],
  ]) {
    await visit(page, baseUrl, route);
    await check(page, `deck-${first.slice(1)}`, async () => {
      await visible(page, `${first}.is-current`);
      await text(page, '[data-present-counter]', new RegExp(`01 / ${count}`));
      assert.equal(await page.locator('[data-present-prev]').isDisabled(), true);
      await focus(page, '[data-present-next]');
      await page.keyboard.press('ArrowRight');
      await visible(page, `${next}.is-current`);
      await text(page, '[data-present-counter]', new RegExp(`02 / ${count}`));
      assert.equal(await page.locator(`${next}.is-current`).getAttribute('aria-hidden'), 'false');
      assert.equal(await page.locator(first).getAttribute('aria-hidden'), 'true');
      await page.keyboard.press('ArrowLeft');
      await visible(page, `${first}.is-current`);
      await page.keyboard.press('End');
      await text(page, '[data-present-counter]', new RegExp(`${count} / ${count}`));
      assert.equal(await page.locator('[data-present-next]').isDisabled(), true);
      await page.keyboard.press('Home');
      await text(page, '[data-present-counter]', new RegExp(`01 / ${count}`));
      if (await page.locator('[data-present-cues]').count()) {
        await page.locator('[data-present-cues]').click();
        await attribute(page, '[data-present-cues]', 'aria-pressed', 'true');
        await visible(page, '[data-presentation-note-display]');
        await page.keyboard.press('c');
        await attribute(page, '[data-present-cues]', 'aria-pressed', 'false');
      }
      await page.locator('[data-present-next]').focus();
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => Boolean(document.activeElement?.closest('[data-presentation-deck]'))), true);
      await evidence(page, `deck-${first.slice(1)}-focus`);
      await page.keyboard.press('Escape');
      await page.waitForURL(`${baseUrl}${exit}`);
      await page.waitForLoadState('domcontentloaded');
      await page.locator(exit === '/' ? '.home-stage h1' : '.post-hero h1').waitFor({ state: 'visible' });
      if (exit !== '/') await text(page, '.post-hero h1', exit.includes('first-pull-request') ? /Your First Pull Request/ : /How I Build Presentations/);
    });
  }
});

test('embedded deck restores focus and surrounding content after exit', { timeout: 60000 }, async (t) => {
  const { page, baseUrl } = await setup(t, laptop, { reducedMotion: 'reduce' });
  await visit(page, baseUrl, '/career/walking-deck/');
  await check(page, 'embedded-deck-focus-return', async () => {
    await page.locator('.post-hero h1').waitFor({ state: 'visible' });
    await text(page, '.post-hero h1', /Walking Deck/);
    await page.locator('[data-present-toggle]').waitFor({ state: 'visible' });
    await focus(page, '[data-present-toggle]');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('[data-presentation-deck]')?.getAttribute('data-present') === 'true');
    await page.waitForFunction(() => document.activeElement?.matches('[data-present-next]'));
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.activeElement?.matches('[data-present-toggle]'));
    assert.equal(await page.locator('[data-presentation-deck]').getAttribute('data-present'), null);
  });
});

test('representative interactive figures expose changed states by pointer, keyboard and touch', { timeout: 60000 }, async (t) => {
  const { page, baseUrl } = await setup(t, laptop, { reducedMotion: 'reduce' });
  await visit(page, baseUrl, '/life/three-new-years-three-words/');
  await check(page, 'figure-keyboard', async () => {
    await page.locator('.tny').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => Boolean(document.querySelector('.tny [data-orb].is-active')));
    const original = (await page.locator('[data-card-word]').textContent()).trim();
    await page.locator('[data-nav="next"]').click();
    await page.waitForFunction((value) => document.querySelector('[data-card-word]')?.textContent.trim() !== value, original);
    const changed = (await page.locator('[data-card-word]').textContent()).trim();
    await page.locator('[data-stage]').focus();
    await page.keyboard.press('ArrowLeft');
    await page.waitForFunction((value) => document.querySelector('[data-card-word]')?.textContent.trim() !== value, changed);
    await evidence(page, 'figure-three-new-years-keyboard');
  });
  await visit(page, baseUrl, '/tech/m365-e3-e5-e7-security-coverage/');
  await check(page, 'matrix-keyboard', async () => {
    const e3 = page.locator('[data-tier="E3"]');
    const e5 = page.locator('[data-tier="E5"]');
    await e3.scrollIntoViewIfNeeded();
    await attribute(page, '[data-tier="E3"]', 'aria-pressed', 'true');
    await focus(page, '[data-tier="E5"]');
    await page.keyboard.press('Enter');
    await attribute(page, '[data-tier="E5"]', 'aria-pressed', 'true');
    assert.equal(await e3.getAttribute('aria-pressed'), 'false');
    assert.ok((await page.locator('[data-k="cov"]').textContent()).includes('%'));
    const cell = page.locator('.mcx-matrix .cell').first();
    await cell.click();
    await text(page, '[data-detail]', /Products|coverage|products/i);
    await evidence(page, 'figure-m365-matrix-changed');
    assert.equal(await e5.isVisible(), true);
  });
  const touchPage = await page.context().browser().newPage(browserOptions(mobile));
  try {
    await visit(touchPage, baseUrl, '/life/three-new-years-three-words/');
    await check(touchPage, 'figure-touch', async () => {
      await touchPage.locator('.tny').scrollIntoViewIfNeeded();
      const before = (await touchPage.locator('[data-card-word]').textContent()).trim();
      await touch(touchPage, '[data-nav="next"]');
      await touchPage.waitForFunction((value) => document.querySelector('[data-card-word]')?.textContent.trim() !== value, before);
      await evidence(touchPage, 'figure-three-new-years-touch');
    });
  } finally { await touchPage.close(); }
});

test('no-JS keeps the homepage, archive, and website deck reading paths available', { timeout: 60000 }, async (t) => {
  const { page, baseUrl } = await setup(t, mobile, { javaScriptEnabled: false });
  await visit(page, baseUrl, '/');
  await check(page, 'no-js-home', async () => {
    await visible(page, '#panel-ai-agents');
    await visible(page, '.home-stage .button-ghost');
    await page.locator('.home-stage .button-ghost').tap();
    await page.waitForURL('**/archive/');
    assert.ok(await page.locator('.archive-record:not([hidden])').count() > 10);
    await visible(page, '.archive-record h3 a');
    await hidden(page, '[data-archive-empty]');
    await evidence(page, 'no-js-archive');
  });
  await visit(page, baseUrl, '/tech/how-my-website-becomes-a-presentation/present/');
  await check(page, 'no-js-deck', async () => {
    await visible(page, '.presentation-fallback-nav a[href="/tech/how-my-website-becomes-a-presentation/"]');
    await visible(page, '#vw-ask h2');
    await visible(page, '#vw-gate h2');
    await page.locator('.presentation-fallback-nav a[href="#vw-gate"]').tap();
    assert.match(page.url(), /#vw-gate$/);
    await evidence(page, 'no-js-deck-final');
  });
  await visit(page, baseUrl, '/life/three-new-years-three-words/');
  await check(page, 'no-js-figure', async () => {
    await visible(page, '[data-card-word]');
    assert.ok((await page.locator('[data-card-word]').textContent()).trim().length > 0);
  });
});

// Scope axe to actual authored surfaces (not unrelated global component/third-party issues).
const contrastSurfaces = [
  ['/', ['.home-stage .button', '.home-stage .button-ghost', '.track-tab', '.track-tab-count', '.showcase-cta']],
  ['/archive/', ['.archive-desk-button', '.archive-topic-button', '.archive-record-updated', '.archive-record-link']],
  ['/resume/', ['.hero-dark .rt-contact a']],
  ['/career/walking-deck/', ['.wd-present']],
  ['/career/walking-deck/present/', ['.wd-hud button']],
  ['/tech/how-my-website-becomes-a-presentation/present/', ['.vw-hud button']],
  ['/career/my-resume-forgot-i-could-sell/', ['.replacement-note']],
  ['/tech/all-aboard/', ['.ticket-stops', '.step-card header']],
  ['/tech/governing-code-first-agents-agent-365/', ['.editorial-callout--warning', 'pre.astro-code']],
  ['/tech/when-ai-app-becomes-an-agent/', ['.aeg-axis-labels', '.aeg-risk-end']],
  ['/visuals/m365-zta-map.html', ['.seg']],
];

test('mobile decks and figures keep orientation, labels and supporting detail', { timeout: 60000 }, async (t) => {
  const { page, baseUrl } = await setup(t, mobile, { reducedMotion: 'reduce' });
  await visit(page, baseUrl, '/tech/how-my-website-becomes-a-presentation/present/');
  await visible(page, '.vw-status [data-present-counter]');
  await visible(page, '.vw-controls [data-present-cues]');
  await visit(page, baseUrl, '/tech/first-pull-request/present/');
  await visible(page, '.fpr-counter');
  assert.equal(await page.locator('.fpr-chip-row button').count(), 0);
  assert.equal(await page.locator('.fpr-chip-row span').first().evaluate(el => getComputedStyle(el).borderTopWidth), '0px');
  await visit(page, baseUrl, '/life/three-new-years-three-words/');
  await page.locator('.tny').scrollIntoViewIfNeeded();
  const labels = await page.locator('.tny-orb-tag').evaluateAll(elements => elements.map(el => {
    const orbScale = new DOMMatrix(getComputedStyle(el.parentElement).transform).a;
    const labelScale = new DOMMatrix(getComputedStyle(el).transform).a;
    return { text: el.textContent.trim(), opacity: getComputedStyle(el).opacity, size: parseFloat(getComputedStyle(el).fontSize) * orbScale * labelScale };
  }));
  assert.deepEqual(labels.map(label => label.text).sort(), ['Personal', 'Professional', 'Relationship']);
  assert.ok(labels.every(label => Number(label.opacity) === 1));
  assert.ok(labels.every(label => label.size >= 12), JSON.stringify(labels));
  assert.ok(await page.locator('.tny-hint').evaluate(el => parseFloat(getComputedStyle(el).fontSize) >= 12));
  assert.deepEqual(await page.locator('.tny-nav svg').evaluateAll(icons => icons.map(el => getComputedStyle(el).color)), [
    'rgb(165, 222, 228)', 'rgb(165, 222, 228)',
  ]);
  await page.locator('.tny-nav').first().press('Tab');
  await page.keyboard.press('Shift+Tab');
  const chrome = await page.locator('.tny-stage').evaluate(stage => {
    const header = document.querySelector('.site-header');
    const { x, y, width, height } = header.querySelector('.brand-lockup').getBoundingClientRect();
    window.scrollTo({ top: scrollY + stage.getBoundingClientRect().top + 25, behavior: 'instant' });
    return { background: getComputedStyle(header).backgroundColor, headerOnTop: header.contains(document.elementFromPoint(x + width / 2, y + height / 2)) };
  });
  assert.deepEqual(chrome, { background: 'rgb(252, 250, 242)', headerOnTop: true });
  await visit(page, baseUrl, '/life/price-the-curb-finish-the-station/');
  await visible(page, '.gpm-known >> nth=0');
  const known = await page.locator('.gpm-mobile-card .gpm-known').allTextContents();
  const desktopKnown = await page.locator('.gpm-row > p:first-of-type').allTextContents();
  assert.ok(known.length > 0);
  assert.deepEqual(known, desktopKnown);
  assert.equal(await page.locator('.gpm-figure[role="img"], .gpm-board[aria-hidden="true"]').count(), 0);
});

test('targeted axe contrast checks actual paper and dark-stage controls', { timeout: 90000 }, async (t) => {
  const { page, baseUrl } = await setup(t, laptop, { reducedMotion: 'reduce' });
  for (const [route, selectors] of contrastSurfaces) {
    await visit(page, baseUrl, route);
    await check(page, `contrast-${route}`, async () => {
      if (route === '/visuals/m365-zta-map.html') {
        const tier = page.locator('.seg button[data-tier="E7"]');
        await tier.focus();
        await tier.press('Enter');
        assert.equal(await tier.getAttribute('aria-pressed'), 'true');
        assert.ok(await tier.evaluate(el => getComputedStyle(el).transitionDuration.split(',').every(value => parseFloat(value) === 0)), 'switch light/dark label colors together');
        assert.equal(await tier.evaluate(el => getComputedStyle(el).webkitTapHighlightColor), 'rgba(0, 0, 0, 0)');
      }
      let axe = new AxeBuilder({ page }).withRules(['color-contrast']);
      for (const selector of selectors) axe = axe.include(selector);
      const result = await axe.analyze();
      const failures = result.violations.map((violation) => ({ id: violation.id, nodes: violation.nodes.map((node) => ({ target: node.target, summary: node.failureSummary })) }));
      if (failures.length) await evidence(page, `contrast-${route}`, { details: { route, selectors, failures } });
      assert.deepEqual(failures, [], `${route}: ${JSON.stringify(failures)}`);
    });
  }
});
