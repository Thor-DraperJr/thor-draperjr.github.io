import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const distDir = path.resolve('dist');
if (!fs.existsSync(distDir)) {
  console.error('dist/ not found. Run `npm run build` first.');
  process.exit(1);
}

const routes = [];
function findHtml(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) findHtml(full);
    else if (entry.name === 'index.html') {
      const rel = path.relative(distDir, dir);
      routes.push(rel ? `/${rel}/` : '/');
    }
  }
}
findHtml(distDir);
routes.sort();

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.JPG': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let filePath = path.join(distDir, urlPath);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }
  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  res.writeHead(200, { 'Content-Type': mime[path.extname(filePath)] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const baseUrl = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless: true });

const pageErrors = [];
const overflows = [];

const viewports = [
  { name: 'desktop', width: 1440, height: 900, reducedMotion: 'no-preference' },
  { name: 'phone', width: 390, height: 844, reducedMotion: 'reduce' },
];

for (const vp of viewports) {
  const ctx = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    reducedMotion: vp.reducedMotion,
  });
  const page = await ctx.newPage();
  page.on('pageerror', (err) => pageErrors.push(`${vp.name} ${page.url()}: ${err.message}`));

  for (const route of routes) {
    await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
    const hOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    if (hOverflow) overflows.push(`${vp.name} ${route}`);
  }
  await ctx.close();
}

await browser.close();
server.close();

if (pageErrors.length || overflows.length) {
  console.error('Smoke check failed:', JSON.stringify({ pageErrors, overflows }, null, 2));
  process.exit(1);
}

console.log(`Smoke check passed: ${routes.length} routes x ${viewports.length} viewports (0 page errors, 0 horizontal overflows).`);
