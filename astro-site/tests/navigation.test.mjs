import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';

test('native multi-page transitions remain a progressive enhancement', async () => {
  const stylesDir = path.join(process.cwd(), 'src/styles');
  const [tokens, layoutCss, articleCss, pagesCss, layout] = await Promise.all([
    readFile(path.join(stylesDir, 'tokens.css'), 'utf8'),
    readFile(path.join(stylesDir, 'layout.css'), 'utf8'),
    readFile(path.join(stylesDir, 'article.css'), 'utf8'),
    readFile(path.join(stylesDir, 'pages.css'), 'utf8'),
    readFile(path.join(process.cwd(), 'src/layouts/Layout.astro'), 'utf8'),
  ]);
  const css = [tokens, layoutCss, articleCss, pagesCss].join('\n');

  assert.match(css, /@view-transition\s*{\s*navigation:\s*auto/);
  assert.match(css, /view-transition-name:\s*site-header/);
  assert.match(css, /view-transition-name:\s*site-footer/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.doesNotMatch(layout, /ClientRouter/);
});
