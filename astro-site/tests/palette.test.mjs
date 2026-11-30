import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const source = new URL('../src/', import.meta.url);
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const name = path.join(dir, entry.name);
  return entry.isDirectory() ? walk(name) : [name];
});
test('palette declarations do not invalidate inherited tokens through self-reference', () => {
  const cycles = walk(source.pathname).filter((file) => /\.(astro|css)$/.test(file)).flatMap((file) => {
    const text = fs.readFileSync(file, 'utf8');
    return [...text.matchAll(/(--[\w-]+)\s*:\s*var\(\s*\1\s*\)/g)].map(([declaration]) => ({ file, declaration }));
  });
  assert.deepEqual(cycles, [], 'inherit a global token or use a distinct local alias');
});

test('all site styles, components, resume, and favicon use only canonical Japanese Traditional palette hexes', () => {
  const canonical = new Set([
    '#0f2540', '#0b1b30', '#173554', '#2b5f75', '#1d4557',
    '#fcfaf2', '#f7f3e6', '#eae3d2', '#fffdf4', '#faf7ee', '#f4efe0', '#f1f6f7', '#eef6f7', '#d9eff2',
    '#1c1c1c', '#434343', '#006284', '#004b66', '#a5dee4', '#cc543a', '#91989f', '#5a626a',
    '#ffffff', '#000000', '#5b4b8a',
  ]);
  const favicon = new URL('../public/favicon.svg', import.meta.url).pathname;
  const targets = [
    ...walk(source.pathname).filter((file) => /\.(astro|css|ts)$/.test(file) || file.endsWith('/resume.md')),
    favicon,
  ];
  const hits = targets.flatMap((file) => {
    const text = fs.readFileSync(file, 'utf8');
    const stray = [...text.matchAll(/#[0-9a-fA-F]{6}\b/g)]
      .map(([hex]) => hex.toLowerCase())
      .filter((hex) => !canonical.has(hex));
    return stray.length ? [{ file: path.relative(new URL('..', import.meta.url).pathname, file), stray: [...new Set(stray)] }] : [];
  });
  assert.deepEqual(hits, [], 'every 6-digit hex in src/ and public/favicon.svg must belong to the canonical Japanese Traditional palette');
});
