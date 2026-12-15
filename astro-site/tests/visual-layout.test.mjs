import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import astroConfig from '../astro.config.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../dist');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ico': 'image/x-icon',
};

async function startStaticServer(rootDir) {
  const server = createServer(async (req, res) => {
    try {
      const urlPath = new URL(req.url || '/', 'http://127.0.0.1').pathname;
      const safeRel = path.normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, '');
      let filePath = path.join(rootDir, safeRel);
      let info = await stat(filePath).catch(() => null);
      if (info && info.isDirectory()) {
        filePath = path.join(filePath, 'index.html');
        info = await stat(filePath).catch(() => null);
      }
      if (!info || !info.isFile()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      const body = await readFile(filePath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(500);
      res.end('Server error');
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  return { server, baseUrl: `http://127.0.0.1:${addr.port}` };
}

async function launchBrowser() {
  try {
    return await chromium.launch({ headless: true });
  } catch {
    return await chromium.launch({ headless: true, channel: 'chrome' });
  }
}

async function discoverRoutes(rootDir) {
  const redirectSet = new Set(
    Object.keys(astroConfig.redirects ?? {}).map(
      (route) => `/${route.replace(/^\/|\/$/g, '')}/`,
    ),
  );

  async function walk(dir) {
    const entries = await readdir(dir, { withFileTypes: true });
    const out = [];
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        out.push(...(await walk(fullPath)));
      } else if (entry.name === 'index.html') {
        const rel = path.relative(rootDir, fullPath).split(path.sep).join('/');
        const route = rel === 'index.html' ? '/' : `/${rel.slice(0, -'index.html'.length)}`;
        if (redirectSet.has(route)) continue;
        const html = await readFile(fullPath, 'utf8');
        if (/http-equiv=["']?refresh/i.test(html)) continue;
        out.push(route);
      }
    }
    return out;
  }

  return (await walk(rootDir)).sort();
}

const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'tablet', width: 960, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];

test('every built non-redirect route has zero horizontal overflow, zero text/card overlap, zero pageerrors, and no duplicate homepage CTAs', async () => {
  const routes = await discoverRoutes(DIST_DIR);
  assert.ok(routes.length >= 30, `Expected full-site route discovery, found only ${routes.length}`);
  const { server, baseUrl } = await startStaticServer(DIST_DIR);
  const browser = await launchBrowser();
  const failures = [];
  try {
    for (const vp of VIEWPORTS) {
      const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      for (const route of routes) {
        pageErrors.length = 0;
        const resp = await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
        if (resp?.status() !== 200) {
          failures.push(`${route} (${vp.name}) returned HTTP ${resp?.status()}`);
          continue;
        }
        if (pageErrors.length > 0) {
          failures.push(`${route} (${vp.name}) pageerrors: ${pageErrors.join('; ')}`);
        }

        const metrics = await page.evaluate(() => {
          const overflow = document.documentElement.scrollWidth - window.innerWidth;

          // Check overlapping visible text/interactive blocks inside key sections, slides, and across page bands
          const containers = [
            ...document.querySelectorAll('.home-body, .showcase-band, .home-stage, .home-writing-section, .home-about-band, .prose table, main > section, article header, .aa-slide .aas'),
          ];
          const overlaps = [];
          for (const container of containers) {
            const isSlide = container.matches('.aa-slide .aas');
            const selector = isSlide
              ? 'h1, h2, h3, h4, p, span, a, button, strong, b, small, em, li'
              : 'h1, h2, h3, h4, p, span, a, button, th, td, li';
            const nodes = [...container.querySelectorAll(selector)].filter((el) => {
              if (el.closest('[aria-hidden="true"]')) return false;
              if (el.closest('details:not([open])') && !el.closest('summary')) return false;
              const style = getComputedStyle(el);
              if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0) return false;
              if (style.pointerEvents === 'none' && !el.textContent?.trim()) return false;
              const childTags = isSlide
                ? ['H1','H2','H3','H4','P','DIV','SPAN','A','BUTTON','TABLE','STRONG','B','SMALL','EM','LI']
                : ['H1','H2','H3','H4','P','DIV','SPAN','A','BUTTON','TABLE','LI'];
              const hasBlockChild = [...el.children].some((c) => childTags.includes(c.tagName) && c.textContent?.trim());
              if (hasBlockChild) return false;
              const txt = (el.textContent || '').trim();
              if (!txt) return false;
              const r = el.getBoundingClientRect();
              return r.width > 2 && r.height > 2;
            });

            for (let i = 0; i < nodes.length; i++) {
              const a = nodes[i];
              const rectsA = [...a.getClientRects()].filter((r) => r.width > 2 && r.height > 2);
              for (let j = i + 1; j < nodes.length; j++) {
                const b = nodes[j];
                if (a.contains(b) || b.contains(a)) continue;
                const rectsB = [...b.getClientRects()].filter((r) => r.width > 2 && r.height > 2);
                let maxArea = 0;
                for (const ra of rectsA) {
                  for (const rb of rectsB) {
                    const ix = Math.max(0, Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left));
                    const iy = Math.max(0, Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top));
                    if (ix > 4 && iy > 4 && ix * iy > maxArea) maxArea = ix * iy;
                  }
                }
                if (maxArea > 24) {
                  overlaps.push({
                    a: (a.textContent || '').trim().slice(0, 40),
                    b: (b.textContent || '').trim().slice(0, 40),
                    area: Math.round(maxArea),
                  });
                }
              }
            }
          }

          const slideOverflows = [...document.querySelectorAll('.aa-slide .aas')]
            .map((el) => ({
              slide: el.getAttribute('data-deck-slide') || '?',
              overflow: Math.round(el.scrollWidth - el.clientWidth),
            }))
            .filter((entry) => entry.overflow > 2);

          let walkingDeckCount = 0;
          if (location.pathname === '/') {
            walkingDeckCount = [...document.querySelectorAll('a')]
              .filter((a) => /\/career\/walking-deck(\/|$)/i.test(a.getAttribute('href') || ''))
              .length;
          }

          return { overflow, slideOverflows, overlaps: overlaps.slice(0, 10), walkingDeckCount };
        });

        if (metrics.overflow > 2) {
          failures.push(`${route} (${vp.name}) horizontal overflow: ${metrics.overflow}px`);
        }
        if (metrics.slideOverflows.length > 0) {
          failures.push(`${route} (${vp.name}) slide internal overflow: ${JSON.stringify(metrics.slideOverflows)}`);
        }
        if (metrics.overlaps.length > 0) {
          failures.push(`${route} (${vp.name}) overlapping text/card elements: ${JSON.stringify(metrics.overlaps)}`);
        }
        if (route === '/' && metrics.walkingDeckCount > 2) {
          failures.push(`Homepage (${vp.name}) links to Walking Deck ${metrics.walkingDeckCount} times (max 2 allowed)`);
        }
      }
      await page.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
  assert.equal(failures.length, 0, `Visual layout failures across ${routes.length} routes:\n${failures.join('\n')}`);
});
