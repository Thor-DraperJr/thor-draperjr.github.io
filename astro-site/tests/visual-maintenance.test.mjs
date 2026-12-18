import assert from 'node:assert/strict';
import test from 'node:test';
import { browserOptions, closeServer, launchBrowser, startStaticServer, VIEWPORTS, visit } from './helpers/visual-qa.mjs';

const mobile = VIEWPORTS.find(viewport => viewport.name === 'mobile');
const laptop = VIEWPORTS.find(viewport => viewport.name === 'laptop');
const tile = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f7f3e6"/><path d="M0 128H256M128 0V256" stroke="#91989f"/></svg>';

async function setup(t, viewport) {
  const { server, baseUrl } = await startStaticServer();
  const browser = await launchBrowser();
  t.after(async () => { await browser.close(); await closeServer(server); });
  const page = await browser.newPage(browserOptions(viewport));
  return { page, baseUrl };
}

test('Charlotte map uses keyless OSM tiles and separates nearby venue markers', { timeout: 60000 }, async (t) => {
  const { page, baseUrl } = await setup(t, laptop);
  await page.route('https://tile.openstreetmap.org/**', route => route.fulfill({ contentType: 'image/svg+xml', body: tile }));
  await visit(page, baseUrl, '/life/charlotte-arts-things-to-do/');
  await page.locator('.arts-map-canvas').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector('.leaflet-tile')?.complete && document.querySelectorAll('.leaflet-marker-icon').length > 5);
  const sources = await page.locator('.leaflet-tile').evaluateAll(images => images.map(image => image.src));
  assert.ok(sources.length && sources.every(source => source.includes('tile.openstreetmap.org')));
  assert.equal(await page.locator('.leaflet-marker-icon[title="Belk Theater"]').count(), 1);
  assert.equal(await page.locator('.arts-map-legend-dot-studio').evaluate(el => getComputedStyle(el).borderRadius), '3px');
  assert.equal(await page.locator('.arts-map-marker-shell-studio').first().evaluate(el => getComputedStyle(el).borderRadius), '4px');
  await page.waitForTimeout(300);
  const overlaps = await page.locator('.leaflet-marker-icon').evaluateAll(markers => {
    const boxes = markers.map(marker => ({ title: marker.title, rect: marker.getBoundingClientRect(), margin: marker.style.marginLeft + ',' + marker.style.marginTop })).filter(({ rect }) => rect.width && rect.height);
    const collisions = [];
    for (let a = 0; a < boxes.length; a++) for (let b = a + 1; b < boxes.length; b++) {
      const x = Math.max(0, Math.min(boxes[a].rect.right, boxes[b].rect.right) - Math.max(boxes[a].rect.left, boxes[b].rect.left));
      const y = Math.max(0, Math.min(boxes[a].rect.bottom, boxes[b].rect.bottom) - Math.max(boxes[a].rect.top, boxes[b].rect.top));
      if (x > 2 && y > 2) collisions.push([boxes[a].title, boxes[b].title, boxes[a].margin, boxes[b].margin, boxes[a].rect.x, boxes[a].rect.y, boxes[b].rect.x, boxes[b].rect.y]);
    }
    return collisions;
  });
  assert.deepEqual(overlaps, []);
  await page.locator('[data-focus-venue="mint-uptown"]').click();
  await page.waitForTimeout(700);
  const stationName = (await page.locator('[data-venue-id="mint-uptown"] .arts-map-card-actions a').first().textContent()).match(/From (.*?) ·/)[1];
  const alignment = await page.evaluate((stationName) => {
    const line = document.querySelector('.leaflet-overlay-pane path');
    const venue = document.querySelector('.leaflet-marker-icon[title="Mint Museum Uptown"]').getBoundingClientRect();
    const station = [...document.querySelectorAll('.leaflet-marker-icon')].find(marker => marker.title === stationName).getBoundingClientRect();
    const matrix = line.getScreenCTM();
    const start = line.getPointAtLength(0).matrixTransform(matrix);
    const end = line.getPointAtLength(line.getTotalLength()).matrixTransform(matrix);
    return [Math.hypot(start.x - station.x - station.width / 2, start.y - station.y - station.height / 2), Math.hypot(end.x - venue.x - venue.width / 2, end.y - venue.y - venue.height / 2)];
  }, stationName);
  assert.ok(alignment.every(distance => distance < 3), `route endpoint distances: ${alignment}`);
  const buttons = page.locator('[data-map-filter]');
  await buttons.nth(1).click();
  assert.equal(await buttons.nth(1).getAttribute('aria-pressed'), 'true');
  const phone = await page.context().browser().newPage(browserOptions(mobile));
  try {
    await phone.route('https://tile.openstreetmap.org/**', route => route.fulfill({ contentType: 'image/svg+xml', body: tile }));
    await visit(phone, baseUrl, '/life/charlotte-arts-things-to-do/');
    await phone.locator('.arts-map-stage').scrollIntoViewIfNeeded();
    assert.equal(await phone.locator('.arts-map-legend span').count(), 4);
    assert.equal(await phone.locator('.arts-map-legend').evaluate(el => getComputedStyle(el).position), 'sticky');
  } finally { await phone.close(); }
});

test('career plan uses readable impact text and canonical accents at desktop and mobile', { timeout: 60000 }, async (t) => {
  const { page, baseUrl } = await setup(t, laptop);
  await visit(page, baseUrl, '/career/career-development-plan/');
  const desktop = await page.locator('.cdp').evaluate(el => ({ impact: parseFloat(getComputedStyle(el.querySelector('.cdp-impact-result')).fontSize), strength: parseFloat(getComputedStyle(el.querySelector('.cdp-strength-narrative')).fontSize), band: getComputedStyle(el.querySelector('.cdp-col-header-purple')).backgroundImage, tag: getComputedStyle(el.querySelector('.cdp-sme-tag')).color }));
  assert.ok(desktop.impact >= 12.8 && desktop.strength >= 12.8, JSON.stringify(desktop));
  assert.match(desktop.band, /rgb\(0, 98, 132\)/);
  assert.equal(desktop.tag, 'rgb(0, 98, 132)');
  const phone = await page.context().browser().newPage(browserOptions(mobile));
  try {
    await visit(phone, baseUrl, '/career/career-development-plan/');
    assert.equal(await phone.locator('.cdp').evaluate(el => el.scrollWidth <= el.clientWidth), true);
    assert.ok(await phone.locator('.cdp-impact-result').first().evaluate(el => parseFloat(getComputedStyle(el).fontSize) >= 12.8));
  } finally { await phone.close(); }
});
