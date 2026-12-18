import { createServer } from 'node:http';
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import matter from 'gray-matter';
import astroConfig from '../../astro.config.mjs';

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const DIST_DIR = path.join(site, 'dist');
export const ARTIFACT_DIR = path.join(site, '.artifacts/visual-qa');
export const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'tablet', width: 960, height: 900 },
  { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
  { name: 'laptop', width: 1214, height: 770 },
];
export const STANDALONE_ROUTES = ['/404.html', '/visuals/m365-zta-map.html'];
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.mjs': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ico': 'image/x-icon' };

export function browserOptions(viewport, extras = {}) {
  const { name, width, height, ...context } = viewport;
  return { viewport: { width, height }, ...context, ...extras };
}

export async function startStaticServer(rootDir = DIST_DIR) {
  const server = createServer(async (req, res) => {
    try {
      const urlPath = new URL(req.url || '/', 'http://127.0.0.1').pathname;
      const safeRel = path.normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, '');
      let filePath = path.join(rootDir, safeRel);
      let info = await stat(filePath).catch(() => null);
      if (info?.isDirectory()) {
        filePath = path.join(filePath, 'index.html');
        info = await stat(filePath).catch(() => null);
      }
      if (!info?.isFile()) { res.writeHead(404); res.end('Not found'); return; }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      res.end(await readFile(filePath));
    } catch { res.writeHead(500); res.end('Server error'); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { server, baseUrl: `http://127.0.0.1:${server.address().port}` };
}

export async function launchBrowser() {
  // CI explicitly installs this exact bundled revision. A system Chrome is only a local fallback.
  try { return await chromium.launch({ headless: true }); }
  catch (error) {
    if (process.env.CI) throw error;
    return chromium.launch({ headless: true, channel: 'chrome' });
  }
}

export const closeServer = (server) => new Promise((resolve) => server.close(resolve));

function routeFor(file) {
  const rel = file.split(path.sep).join('/');
  return rel === 'index.html' ? '/' : rel.endsWith('/index.html') ? `/${rel.slice(0, -'index.html'.length)}` : `/${rel}`;
}

export async function discoverRoutes(rootDir = DIST_DIR) {
  const redirects = new Set(Object.keys(astroConfig.redirects ?? {}).map((route) => `/${route.replace(/^\/|\/$/g, '')}/`));
  async function walk(dir) {
    const out = [];
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...await walk(fullPath));
      else if (entry.name.endsWith('.html')) {
        const route = routeFor(path.relative(rootDir, fullPath));
        const html = await readFile(fullPath, 'utf8');
        if (redirects.has(route) || /<meta\b[^>]*\bhttp-equiv\s*=\s*["']?refresh\b/i.test(html)) continue;
        out.push(route);
      }
    }
    return out;
  }
  return (await walk(rootDir)).sort();
}

// Mirrors the accessibility manifest independently: all non-draft posts plus known static routes.
export async function expectedRoutes() {
  const postsDir = path.join(site, 'src/content/posts');
  const routes = ['/', '/404.html', '/about/', '/archive/', '/privacy/', '/resume/', '/career/walking-deck/present/', '/tech/first-pull-request/present/', '/tech/how-my-website-becomes-a-presentation/present/', '/visuals/m365-zta-map.html'];
  for (const file of await readdir(postsDir)) {
    if (!/\.mdx?$/.test(file)) continue;
    const { data } = matter(await readFile(path.join(postsDir, file), 'utf8'));
    if (data.draft) continue;
    if (!data.categories?.[0]) throw new Error(`Missing category for ${file}`);
    const slug = file.replace(/\.mdx?$/i, '').replace(/^\d{4}-\d{2}-\d{2}-/, '');
    routes.push(`/${data.categories[0]}/${slug}/`);
  }
  return [...new Set(routes)].sort();
}

export async function settle(page) {
  await page.evaluate(async () => {
    if (document.fonts?.ready) await document.fonts.ready;
    if (document.fonts?.load) await Promise.allSettled([
      document.fonts.load('400 16px Manrope'), document.fonts.load('400 16px Lora'), document.fonts.load('400 16px "JetBrains Mono"'),
    ]);
    const images = [...document.images].filter(image => {
      const rect = image.getBoundingClientRect();
      return rect.width && rect.height && rect.bottom > 0 && rect.top < innerHeight;
    });
    await Promise.allSettled(images.map(async image => {
      if (image.loading === 'lazy') image.loading = 'eager';
      if (!image.complete) await Promise.race([
        new Promise(resolve => { image.addEventListener('load', resolve, { once: true }); image.addEventListener('error', resolve, { once: true }); }),
        new Promise(resolve => setTimeout(resolve, 3000)),
      ]);
      if (image.complete && image.naturalWidth && image.decode) await image.decode().catch(() => undefined);
    }));
  });
  await page.waitForTimeout(120);
}

export async function visit(page, baseUrl, route) {
  let response;
  for (let attempt = 0; attempt < 6; attempt++) {
    response = await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
    if (response?.status() !== 404) break;
    // A parallel build may briefly replace a route file; persistent 404s still fail.
    await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
  }
  await page.waitForLoadState('domcontentloaded');
  if (new URL(page.url()).pathname !== route) throw new Error(`Expected route ${route}, reached ${page.url()}`);
  await settle(page);
  return response;
}

export async function evidence(page, label, { fullPage = false, details } = {}) {
  await mkdir(ARTIFACT_DIR, { recursive: true });
  const safe = label.replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '');
  const screenshot = path.join(ARTIFACT_DIR, `${safe}.png`);
  try { await page.screenshot({ path: screenshot, fullPage, animations: 'disabled', timeout: 10000 }); }
  catch (error) { if (details) details.screenshotError = error.message; }
  if (details) await writeFile(path.join(ARTIFACT_DIR, `${safe}.json`), `${JSON.stringify(details, null, 2)}\n`);
  return screenshot;
}

export async function renderedElement(page, selector) {
  return page.locator(selector).evaluate((el) => {
    const rect = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return { visible: rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none', text: el.textContent.trim(), focus: document.activeElement === el, outline: style.outlineStyle, rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height } };
  });
}

export async function layoutMetrics(page) {
  return page.evaluate(() => {
    const overflow = document.documentElement.scrollWidth - window.innerWidth;
    const visible = (el) => {
      if (el.closest('[hidden], [aria-hidden="true"], [inert]')) return false;
      if (el.closest('details:not([open])') && !el.closest('summary')) return false;
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0 || rect.width <= 2 || rect.height <= 2) return false;
      const slide = el.closest('.fpr-slide, .vw-slide, .wd-slide');
      if (slide && slide !== el && (getComputedStyle(slide).opacity === '0' || getComputedStyle(slide).visibility === 'hidden')) return false;
      // Scroll-reveal content is intentionally hidden below the fold until scrolled into view.
      if (el.closest('[data-reveal]:not(.is-visible)') && !el.closest('noscript')) return false;
      return true;
    };
    const text = (el) => (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 70);
    const clipping = [];
    const clipped = (el, ancestor, label) => {
      if (!visible(el) || !visible(ancestor)) return;
      const r = el.getBoundingClientRect(), b = ancestor.getBoundingClientRect();
      const style = getComputedStyle(ancestor);
      if (style.display === 'none' || style.visibility === 'hidden') return;
      if (r.left < b.left - 2 || r.right > b.right + 2 || r.top < b.top - 2 || r.bottom > b.bottom + 2) {
        clipping.push({ label, element: `${el.tagName.toLowerCase()}.${typeof el.className === 'string' ? el.className : ''}`, text: text(el), bounds: [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)], elementBounds: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] });
      }
    };
    for (const el of document.querySelectorAll('.button, .button-ghost, .showcase-cta, .track-tab, .archive-desk-button, .archive-topic-button, .archive-mobile-toggle, .read-link, [data-present-prev], [data-present-next], [data-present-exit]')) {
      const ancestor = el.closest('.button-row, .showcase-body, .track-tabs, .archive-index-rail, .archive-year-section, [data-present-hud]') || el.parentElement;
      if (ancestor) clipped(el, ancestor, 'control');
    }
    for (const el of document.querySelectorAll('.home-latest-card, .showcase-card, .home-post-card, .home-about-panel, .archive-record, .feature-panel, .panel, .wd-slide .wd-head, .fpr-slide .fpr-copy, .vw-slide .vw-copy')) {
      const ancestor = el.matches('.home-latest-card') ? el.closest('.home-stage') : el.closest('.home-rail, .showcase-grid, .home-post-grid, .home-about-inner, .archive-record-list, .wd-slide, .fpr-slide, .vw-slide') || el.parentElement;
      if (ancestor) clipped(el, ancestor, 'component');
    }
    for (const el of document.querySelectorAll('.showcase-card h3, .showcase-card p, .home-post-card h3, .home-post-card p, .archive-record h3, .archive-record p, .feature-panel h2, .feature-panel p')) {
      const ancestor = el.closest('.showcase-card, .home-post-card, .archive-record, .feature-panel');
      if (ancestor) clipped(el, ancestor, 'text');
    }
    const overlaps = [];
    const containers = [...document.querySelectorAll('.home-body, .showcase-band, .home-stage, .home-writing-section, .home-about-band, .prose table, main > section, article header, .aa-slide .aas')];
    for (const container of containers) {
      if (!visible(container)) continue;
      const isSlide = container.matches('.aa-slide .aas');
      const selector = isSlide ? 'h1, h2, h3, h4, p, span, a, button, strong, b, small, em, li' : 'h1, h2, h3, h4, p, span, a, button, th, td, li';
      const nodes = [...container.querySelectorAll(selector)].filter((el) => {
        if (!visible(el) || !text(el)) return false;
        const tags = isSlide ? ['H1','H2','H3','H4','P','DIV','SPAN','A','BUTTON','TABLE','STRONG','B','SMALL','EM','LI'] : ['H1','H2','H3','H4','P','DIV','SPAN','A','BUTTON','TABLE','LI'];
        return ![...el.children].some((child) => tags.includes(child.tagName) && text(child));
      });
      for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        if (a.contains(b) || b.contains(a)) continue;
        const rects = (el) => [...el.getClientRects()].filter((r) => r.width > 2 && r.height > 2);
        let area = 0;
        for (const ra of rects(a)) for (const rb of rects(b)) {
          const x = Math.max(0, Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left));
          const y = Math.max(0, Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top));
          if (x > 4 && y > 4) area = Math.max(area, x * y);
        }
        if (area > 24) overlaps.push({ a: text(a), b: text(b), area: Math.round(area) });
      }
    }
    const slideOverflows = [...document.querySelectorAll('.aa-slide .aas')].filter(visible).map((el) => ({ slide: el.getAttribute('data-deck-slide') || '?', overflow: Math.round(el.scrollWidth - el.clientWidth) })).filter((entry) => entry.overflow > 2);
    const ctas = [...document.querySelectorAll('.button, .button-ghost, .showcase-cta, .read-link')].filter(visible).map((el) => ({ text: text(el), href: el.closest('a')?.getAttribute('href'), box: el.getBoundingClientRect().width, height: el.getBoundingClientRect().height }));
    const walkingDeckCount = location.pathname === '/' ? [...document.querySelectorAll('a')].filter((a) => /\/career\/walking-deck(\/|$)/i.test(a.getAttribute('href') || '')).length : 0;
    return { overflow, clipping, overlaps: overlaps.slice(0, 10), slideOverflows, ctas, walkingDeckCount };
  });
}
