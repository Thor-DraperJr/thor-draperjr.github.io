import assert from 'node:assert/strict';
import test from 'node:test';
import { ARTIFACT_DIR, DIST_DIR, STANDALONE_ROUTES, VIEWPORTS, browserOptions, closeServer, discoverRoutes, evidence, expectedRoutes, launchBrowser, layoutMetrics, startStaticServer, visit } from './helpers/visual-qa.mjs';

const baselineRoutes = ['/', '/archive/', '/career/walking-deck/present/', '/tech/first-pull-request/present/', '/tech/how-my-website-becomes-a-presentation/present/'];

function validate(metrics, route) {
  const failures = [];
  if (metrics.overflow > 2) failures.push(`horizontal overflow: ${metrics.overflow}px`);
  if (metrics.slideOverflows.length) failures.push(`slide internal overflow: ${JSON.stringify(metrics.slideOverflows)}`);
  if (metrics.overlaps.length) failures.push(`overlapping text/card elements: ${JSON.stringify(metrics.overlaps)}`);
  if (metrics.clipping.length) failures.push(`component/control clipping: ${JSON.stringify(metrics.clipping)}`);
  for (const cta of metrics.ctas) {
    if (!cta.href || cta.box < 24 || cta.height < 18) failures.push(`invalid CTA: ${JSON.stringify(cta)}`);
  }
  if (route === '/' && metrics.walkingDeckCount > 2) failures.push(`Walking Deck linked ${metrics.walkingDeckCount} times (max 2)`);
  return failures;
}

test('visual route discovery matches the accessibility manifest and includes standalone HTML', async () => {
  const [actual, expected] = await Promise.all([discoverRoutes(), expectedRoutes()]);
  assert.ok(actual.length >= 30, `Expected full-site route discovery, found only ${actual.length}`);
  for (const route of STANDALONE_ROUTES) assert.ok(actual.includes(route), `Missing standalone route: ${route}`);
  assert.deepEqual(actual, expected, 'Visual discovery must match the accessibility route manifest (including standalone HTML)');
  assert.equal(new Set(actual).size, actual.length);
  console.log(`Visual routes: ${actual.length}; evidence: ${ARTIFACT_DIR}`);
});

test('all built non-redirect routes are bounded, legible and error-free at four viewports', { timeout: 240000 }, async () => {
  const routes = await discoverRoutes(DIST_DIR);
  const { server, baseUrl } = await startStaticServer();
  const browser = await launchBrowser();
  const failures = [];
  try {
    for (const vp of VIEWPORTS) {
      const page = await browser.newPage(browserOptions(vp));
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));
      for (const route of routes) {
        pageErrors.length = 0;
        const routeFailures = [];
        try {
          const response = await visit(page, baseUrl, route);
          if (response?.status() !== 200) routeFailures.push(`HTTP ${response?.status()}`);
          if (pageErrors.length) routeFailures.push(`pageerrors: ${pageErrors.join('; ')}`);
          if (vp.name === 'mobile') {
            const touch = await page.evaluate(() => ({ touch: navigator.maxTouchPoints, viewport: innerWidth }));
            if (!touch.touch || touch.viewport !== vp.width) routeFailures.push(`phone touch/viewport mismatch: ${JSON.stringify(touch)}`);
          }
          const metrics = await layoutMetrics(page);
          routeFailures.push(...validate(metrics, route));
          if (route === '/' && vp.name === 'laptop') {
            await evidence(page, 'home-laptop-initial');
          }
          if (routeFailures.length) await evidence(page, `failure-${vp.name}-${route}`, { details: { route, viewport: vp.name, failures: routeFailures, metrics } });
        } catch (error) {
          routeFailures.push(`inspection failed: ${error.message}`);
          await evidence(page, `error-${vp.name}-${route}`, { details: { route, viewport: vp.name, error: error.stack } });
        }
        failures.push(...routeFailures.map((failure) => `${route} (${vp.name}): ${failure}`));
      }
      await page.close();
    }
  } finally {
    await browser.close();
    await closeServer(server);
  }
  assert.equal(failures.length, 0, `Visual layout failures across ${routes.length} routes:\n${failures.join('\n')}`);
});

test('no-JS and reduced-motion baselines retain key content and bounded layout', { timeout: 120000 }, async () => {
  const { server, baseUrl } = await startStaticServer();
  const browser = await launchBrowser();
  const failures = [];
  const baseline = [
    ['/', 'h1', 'What holds up after the meeting.'],
    ['/archive/', '.archive-record:not([hidden])', ''],
    ['/career/walking-deck/present/', '#signal-human h2', 'Start with the person.'],
    ['/tech/first-pull-request/present/', '#fpr-cover h2', 'Your first pull request'],
    ['/tech/how-my-website-becomes-a-presentation/present/', '#vw-ask h2', 'I start with the article'],
    ['/404.html', 'h1', 'Page not found'],
    ['/visuals/m365-zta-map.html', 'h1', 'Zero Trust Architecture Map'],
  ];
  try {
    for (const vp of VIEWPORTS.filter((v) => ['desktop', 'mobile', 'laptop'].includes(v.name))) {
      for (const mode of ['no-js', 'reduced-motion']) {
        const page = await browser.newPage(browserOptions(vp, mode === 'no-js' ? { javaScriptEnabled: false } : { reducedMotion: 'reduce' }));
        for (const [route, selector, content] of baseline) {
          if (!baselineRoutes.includes(route) && mode === 'reduced-motion') continue;
          const response = await visit(page, baseUrl, route);
          const checks = [];
          if (response?.status() !== 200) checks.push(`HTTP ${response?.status()}`);
          if (await page.locator(selector).count() === 0) checks.push(`missing ${selector}`);
          else if (content && !(await page.locator(selector).first().textContent()).includes(content)) checks.push(`missing content ${content}`);
          if (mode === 'no-js' && route === '/tech/first-pull-request/present/' && !(await page.locator('.presentation-fallback-nav a[href="/tech/first-pull-request/"]').isVisible())) checks.push('missing no-JS return-to-article link');
          if (mode === 'reduced-motion') {
            const motion = await page.evaluate(() => ({ matches: matchMedia('(prefers-reduced-motion: reduce)').matches, moving: [...document.querySelectorAll('.home-stage-energy, .home-body-field, .site-footer-energy, .showcase-card')].filter((el) => getComputedStyle(el).animationName !== 'none').map((el) => el.className) }));
            if (!motion.matches || motion.moving.length) checks.push(`unexpected motion: ${JSON.stringify(motion)}`);
          }
          const metrics = await layoutMetrics(page);
          checks.push(...validate(metrics, route));
          if (checks.length) await evidence(page, `failure-${mode}-${vp.name}-${route}`, { details: { route, viewport: vp.name, mode, checks, metrics } });
          failures.push(...checks.map((check) => `${route} (${vp.name}, ${mode}): ${check}`));
        }
        if (mode === 'reduced-motion' && vp.name === 'laptop') {
          await visit(page, baseUrl, '/');
          await evidence(page, 'home-laptop-reduced-motion');
        }
        await page.close();
      }
    }
  } finally { await browser.close(); await closeServer(server); }
  assert.equal(failures.length, 0, failures.join('\n'));
});
